import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';

import { measureAuthStep } from '@/auth/auth-timing';
import { DomainError, civilDate, utcTimestamp, type DomainErrorCode, type LocalDate } from '@/domain';
import { invalidData } from '@/domain/errors/domain-error';
import { readRecord } from '@/domain/rules/input';
import { FinancialStorageInUseError, getFinancialSaveQueue, type FinancialSaveRead, type FinancialSaveStatus } from '@/persistence/financial-save-queue';
import { deserializeFinancialSnapshot, FinancialSnapshotError, validateRestoredFinancialState, type FinancialSnapshotErrorCode } from '@/persistence/financial-snapshot';
import { createFinancialStorage, type FinancialStorage } from '@/persistence/financial-storage';
import { prepareFinancialOperation, type FinancialCommand, type FinancialOperationTime } from './financial-actions';
import { financialReducer, type FinancialAction } from './financial-reducer';
import { initialFinancialState, type FinancialState } from './financial-state';

type PublicationFailure =
  | Readonly<{ status: 'failed'; reason: 'not-applied' }>
  | Readonly<{ status: 'failed'; reason: 'unexpected'; error: unknown }>;

export type FinancialCommandResult =
  | Readonly<{ status: 'applied'; state: FinancialState }>
  | Readonly<{ status: 'rejected'; error: DomainError }>
  | Readonly<{ status: 'failed'; reason: 'unmounted' }>
  | Readonly<{ status: 'unavailable'; reason: 'restoring' | 'restore-failed' | 'closing-session' }>
  | PublicationFailure;

type RestorationFailure =
  | Readonly<{ kind: 'storage'; code: 'READ_FAILED' | 'STORAGE_IN_USE' }>
  | Readonly<{ kind: 'snapshot'; code: FinancialSnapshotErrorCode; field: string }>
  | Readonly<{ kind: 'domain'; code: DomainErrorCode; field: string }>
  | Readonly<{ kind: 'unexpected'; code: 'RESTORE_FAILED' }>;

export type FinancialAvailability =
  | Readonly<{ status: 'restoring' }>
  | Readonly<{ status: 'ready' }>
  | Readonly<{ status: 'failed'; error: RestorationFailure }>;

export type FinancialPersistenceStatus =
  | Readonly<{ status: 'unavailable'; reason: 'restoring' | 'restore-failed' }>
  | FinancialSaveStatus;

type ExecuteFinancialCommand = (command: FinancialCommand) => Promise<FinancialCommandResult>;
type Request = {
  command: FinancialCommand;
  now: () => Date;
  settle: (result: FinancialCommandResult) => void;
};
type Publication = { token: symbol; action: FinancialAction };
type ProviderAction =
  | ({ type: 'publish' } & Publication)
  | { type: 'restore-started' }
  | { type: 'restored'; financial: FinancialState }
  | { type: 'restore-failed'; error: RestorationFailure };
type ProviderState = {
  financial: FinancialState;
  availability: FinancialAvailability;
  receipt?: { token: symbol; failure?: PublicationFailure };
};

const restoring = { status: 'restoring' } as const;
const initialProviderState: ProviderState = { financial: initialFinancialState, availability: restoring };
const FinancialStateContext = createContext<FinancialState | undefined>(undefined);
const FinancialClockContext = createContext<(() => Date) | undefined>(undefined);
const FinancialCommandsContext = createContext<ExecuteFinancialCommand | undefined>(undefined);
const FinancialRestorationContext = createContext<Readonly<{
  availability: FinancialAvailability;
  retry: () => boolean;
}> | undefined>(undefined);
const FinancialPersistenceContext = createContext<Readonly<{
  persistence: FinancialPersistenceStatus;
  retry: () => boolean;
  saveStatus: FinancialSaveStatus;
  closeSession: (logout: () => Promise<void>) => Promise<boolean>;
}> | undefined>(undefined);

// Preserva o formato do comando tipado: todos os valores são escalares
// ou registros de dados próprios, copiados sem invocar acessores.
function captureCommand(command: FinancialCommand): FinancialCommand;
function captureCommand(command: unknown): object {
  const copies = new WeakMap<object, Record<string, unknown>>();

  function captureRecord(value: object, field: string): Record<string, unknown> {
    const existing = copies.get(value);
    if (existing) return existing;

    const copy = readRecord(value, field);
    copies.set(value, copy);
    for (const [key, entry] of Object.entries(copy)) {
      const path = field === 'command' || field === 'input' ? key : `${field}.${key}`;
      if (typeof entry === 'function') invalidData(path, 'Informe uma propriedade de dados.');
      if (typeof entry === 'object' && entry !== null) copy[key] = captureRecord(entry, path);
    }
    return Object.freeze(copy);
  }

  if (typeof command !== 'object' || command === null) {
    invalidData('command', 'Informe um objeto válido.');
  }
  return captureRecord(command, 'command');
}

function publish(current: ProviderState, { token, action }: Publication): ProviderState {
  try {
    const financial = financialReducer(current.financial, action);
    if (financial === action.next && financial !== current.financial) {
      return { ...current, financial, receipt: { token } };
    }
    return { ...current, receipt: { token, failure: { status: 'failed', reason: 'not-applied' } } };
  } catch (error) {
    return { ...current, receipt: { token, failure: { status: 'failed', reason: 'unexpected', error } } };
  }
}

function operationTime(instant: Date): FinancialOperationTime {
  return { today: civilDate(instant), timestamp: utcTimestamp(instant.toISOString(), 'timestamp') };
}

function reduceProvider(current: ProviderState, action: ProviderAction): ProviderState {
  switch (action.type) {
    case 'publish':
      return current.availability.status === 'ready' ? publish(current, action) : current;
    case 'restore-started':
      return current.availability.status === 'failed' ? { ...current, availability: restoring } : current;
    case 'restored':
      return current.availability.status === 'restoring'
        ? { financial: action.financial, availability: { status: 'ready' } }
        : current;
    case 'restore-failed':
      return current.availability.status === 'restoring'
        ? { ...current, availability: { status: 'failed', error: action.error } }
        : current;
  }
}

async function restoreFinancialState(read: () => Promise<FinancialSaveRead>, now: () => Date): Promise<ProviderAction> {
  let source: FinancialSaveRead;
  try {
    source = await read();
  } catch (error) {
    // A causa nativa pode conter dados locais. O estado público expõe apenas a classificação.
    const code = error instanceof FinancialStorageInUseError ? 'STORAGE_IN_USE' : 'READ_FAILED';
    return { type: 'restore-failed', error: { kind: 'storage', code } };
  }
  if (source.kind === 'missing') return { type: 'restored', financial: initialFinancialState };

  let today: LocalDate;
  try {
    today = civilDate(now());
  } catch {
    return { type: 'restore-failed', error: { kind: 'unexpected', code: 'RESTORE_FAILED' } };
  }
  try {
    const financial = source.kind === 'retained'
      ? validateRestoredFinancialState(source.state.collections, source.state.lastSequence, today)
      : deserializeFinancialSnapshot(source.content, today);
    return { type: 'restored', financial };
  } catch (error) {
    if (error instanceof FinancialSnapshotError) {
      return { type: 'restore-failed', error: { kind: 'snapshot', code: error.code, field: error.field } };
    }
    if (error instanceof DomainError) {
      return { type: 'restore-failed', error: { kind: 'domain', code: error.code, field: error.field } };
    }
    return { type: 'restore-failed', error: { kind: 'unexpected', code: 'RESTORE_FAILED' } };
  }
}

const systemNow = () => new Date();
const localStorage = createFinancialStorage();

export function FinancialProvider({ children, now = systemNow, storage = localStorage, storageIdentity }: PropsWithChildren<{
  now?: () => Date;
  storage?: FinancialStorage;
  /** Compartilhe esta identidade ao injetar adaptadores para o mesmo backend. */
  storageIdentity?: object;
}>) {
  const [committed, dispatch] = useReducer(reduceProvider, initialProviderState);
  const [saveQueue] = useState(() => getFinancialSaveQueue(storage, storageIdentity));
  const saveStatus = useSyncExternalStore(saveQueue.subscribe, saveQueue.getStatus, saveQueue.getStatus);
  const owner = useRef<object>({});
  // Guarda a referência do último commit React e os pedidos ainda sem resultado.
  const confirmed = useRef(initialProviderState);
  const attempt = useRef<symbol | undefined>(undefined);
  const queue = useRef<Request[]>([]);
  const inFlight = useRef<{ token: symbol; request: Request } | undefined>(undefined);
  const lifecycle = useRef<'waiting' | 'active' | 'disposed'>('waiting');
  const closingSession = useRef(false);

  const processQueue = useCallback(() => {
    if (lifecycle.current !== 'active' || confirmed.current.availability.status !== 'ready' || inFlight.current) return;

    for (let request = queue.current.shift(); request; request = queue.current.shift()) {
      try {
        const prepared = prepareFinancialOperation(confirmed.current.financial, request.command, operationTime(request.now()));
        if (prepared.status === 'rejected') {
          request.settle(prepared);
          continue;
        }

        const token = Symbol();
        inFlight.current = { token, request };
        dispatch({ type: 'publish', token, action: prepared.action });
        return;
      } catch (error) {
        inFlight.current = undefined;
        request.settle({ status: 'failed', reason: 'unexpected', error });
      }
    }
  }, []);

  const startRestoration = useCallback((retry: boolean) => {
    const expectedStatus = retry ? 'failed' : 'restoring';
    if (lifecycle.current !== 'active' || attempt.current || confirmed.current.availability.status !== expectedStatus) return false;
    const token = Symbol();
    attempt.current = token;
    if (retry) dispatch({ type: 'restore-started' });
    void measureAuthStep('financeiro:restauração', () =>
      restoreFinancialState(() => saveQueue.read(owner.current), now)).then((action) => {
      if (lifecycle.current === 'active' && attempt.current === token) dispatch(action);
    });
    return true;
  }, [saveQueue, now]);

  useEffect(() => {
    lifecycle.current = 'active';
    queueMicrotask(processQueue);
    return () => {
      lifecycle.current = 'waiting';
      // Suspense pode limpar os efeitos de layout sem desmontar a instância.
      // Strict Mode restaura este efeito antes da microtarefa. Uma desmontagem
      // definitiva encerra a tentativa em curso e todos os pedidos da fila.
      queueMicrotask(() => {
        if (lifecycle.current !== 'waiting') return;
        lifecycle.current = 'disposed';
        saveQueue.release(owner.current);
        attempt.current = undefined;
        const result = { status: 'failed', reason: 'unmounted' } as const;
        const pending = inFlight.current;
        inFlight.current = undefined;
        pending?.request.settle(result);
        for (const request of queue.current.splice(0)) request.settle(result);
      });
    };
  }, [processQueue, saveQueue]);

  useEffect(() => {
    // Deixa o cleanup de uma instância anterior liberar a chave primeiro.
    queueMicrotask(() => { startRestoration(false); });
  }, [startRestoration]);

  useLayoutEffect(() => {
    confirmed.current = committed;
    if (committed.availability.status !== 'restoring') attempt.current = undefined;
    const pending = inFlight.current;
    if (!pending || committed.receipt?.token !== pending.token) return;

    inFlight.current = undefined;
    if (!committed.receipt.failure) saveQueue.enqueue(owner.current, committed.financial);
    pending.request.settle(committed.receipt.failure ?? { status: 'applied', state: committed.financial });
    queueMicrotask(processQueue);
  }, [committed, processQueue, saveQueue]);

  const execute = useCallback<ExecuteFinancialCommand>((command) => new Promise((settle) => {
    if (lifecycle.current === 'disposed') {
      settle({ status: 'failed', reason: 'unmounted' });
      return;
    }
    if (closingSession.current) {
      settle({ status: 'unavailable', reason: 'closing-session' });
      return;
    }
    const status = confirmed.current.availability.status;
    if (status !== 'ready') {
      settle({ status: 'unavailable', reason: status === 'restoring' || attempt.current ? 'restoring' : 'restore-failed' });
      return;
    }
    try {
      // Os dados são capturados agora. O relógio só é lido no processamento.
      queue.current.push({ command: captureCommand(command), now, settle });
    } catch (error) {
      settle(error instanceof DomainError
        ? { status: 'rejected', error }
        : { status: 'failed', reason: 'unexpected', error });
      return;
    }
    queueMicrotask(processQueue);
  }), [now, processQueue]);

  const closeSession = useCallback(async (logout: () => Promise<void>) => {
    // Confere também comandos que ainda não chegaram à fila de gravação.
    if (lifecycle.current !== 'active' || closingSession.current || inFlight.current
      || queue.current.length || saveQueue.getStatus().status !== 'synced') return false;

    closingSession.current = true;
    try {
      await logout();
      // O provedor pertence à sessão encerrada e será desmontado.
      return true;
    } catch (error) {
      closingSession.current = false;
      throw error;
    }
  }, [saveQueue]);

  const retry = useCallback(() => startRestoration(true), [startRestoration]);
  const restoration = useMemo(() => ({ availability: committed.availability, retry }), [committed.availability, retry]);
  const retryWrite = useCallback(() => lifecycle.current === 'active'
    && confirmed.current.availability.status === 'ready'
    && saveQueue.retry(owner.current), [saveQueue]);
  const availabilityStatus = committed.availability.status;
  const persistence = useMemo<FinancialPersistenceStatus>(() => {
    if (availabilityStatus === 'ready') return saveStatus;
    return { status: 'unavailable', reason: availabilityStatus === 'restoring' ? 'restoring' : 'restore-failed' };
  }, [availabilityStatus, saveStatus]);
  const persistenceContext = useMemo(() => ({ persistence, retry: retryWrite, saveStatus, closeSession }),
    [persistence, retryWrite, saveStatus, closeSession]);

  return (
    <FinancialStateContext.Provider value={committed.financial}>
      <FinancialCommandsContext.Provider value={execute}>
        <FinancialRestorationContext.Provider value={restoration}>
          <FinancialPersistenceContext.Provider value={persistenceContext}>
            <FinancialClockContext.Provider value={now}>{children}</FinancialClockContext.Provider>
          </FinancialPersistenceContext.Provider>
        </FinancialRestorationContext.Provider>
      </FinancialCommandsContext.Provider>
    </FinancialStateContext.Provider>
  );
}

export function useFinancialPersistence() {
  const persistence = useContext(FinancialPersistenceContext);
  if (persistence === undefined) throw new Error('useFinancialPersistence deve ser usado dentro de FinancialProvider.');
  return persistence;
}

export function useFinancialRestoration() {
  const restoration = useContext(FinancialRestorationContext);
  if (restoration === undefined) throw new Error('useFinancialRestoration deve ser usado dentro de FinancialProvider.');
  return restoration;
}

/** Para apresentar os dados, o consumidor deve primeiro consultar a disponibilidade. */
export function useFinancialState(): FinancialState {
  const state = useContext(FinancialStateContext);
  if (state === undefined) throw new Error('useFinancialState deve ser usado dentro de FinancialProvider.');
  return state;
}

export function useFinancialClock() {
  const now = useContext(FinancialClockContext);
  if (now === undefined) throw new Error('useFinancialClock deve ser usado dentro de FinancialProvider.');
  return now;
}

export function useFinancialCommands(): ExecuteFinancialCommand {
  const execute = useContext(FinancialCommandsContext);
  if (execute === undefined) throw new Error('useFinancialCommands deve ser usado dentro de FinancialProvider.');
  return execute;
}
