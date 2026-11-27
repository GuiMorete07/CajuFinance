import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type PropsWithChildren,
} from 'react';

import { DomainError, localDate, utcTimestamp } from '@/domain';
import { invalidData } from '@/domain/errors/domain-error';
import { readRecord } from '@/domain/rules/input';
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
  | PublicationFailure;

type ExecuteFinancialCommand = (command: FinancialCommand) => Promise<FinancialCommandResult>;
type Request = {
  command: FinancialCommand;
  now: () => Date;
  settle: (result: FinancialCommandResult) => void;
};
type Publication = { token: symbol; action: FinancialAction };
type ProviderState = {
  financial: FinancialState;
  receipt?: { token: symbol; failure?: PublicationFailure };
};

const FinancialStateContext = createContext<FinancialState | undefined>(undefined);
const FinancialCommandsContext = createContext<ExecuteFinancialCommand | undefined>(undefined);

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
      return { financial, receipt: { token } };
    }
    return { financial: current.financial, receipt: { token, failure: { status: 'failed', reason: 'not-applied' } } };
  } catch (error) {
    return { financial: current.financial, receipt: { token, failure: { status: 'failed', reason: 'unexpected', error } } };
  }
}

function operationTime(instant: Date): FinancialOperationTime {
  const year = String(instant.getFullYear()).padStart(4, '0');
  const month = String(instant.getMonth() + 1).padStart(2, '0');
  const day = String(instant.getDate()).padStart(2, '0');
  return { today: localDate(`${year}-${month}-${day}`), timestamp: utcTimestamp(instant.toISOString(), 'timestamp') };
}

const systemNow = () => new Date();

export function FinancialProvider({ children, now = systemNow }: PropsWithChildren<{ now?: () => Date }>) {
  const [committed, dispatch] = useReducer(publish, { financial: initialFinancialState });
  // Guarda a referência do último commit React e os pedidos ainda sem resultado.
  const confirmed = useRef(initialFinancialState);
  const queue = useRef<Request[]>([]);
  const inFlight = useRef<{ token: symbol; request: Request } | undefined>(undefined);
  const lifecycle = useRef<'waiting' | 'active' | 'disposed'>('waiting');

  const processQueue = useCallback(() => {
    if (lifecycle.current !== 'active' || inFlight.current) return;

    for (let request = queue.current.shift(); request; request = queue.current.shift()) {
      try {
        const prepared = prepareFinancialOperation(confirmed.current, request.command, operationTime(request.now()));
        if (prepared.status === 'rejected') {
          request.settle(prepared);
          continue;
        }

        const token = Symbol();
        inFlight.current = { token, request };
        dispatch({ token, action: prepared.action });
        return;
      } catch (error) {
        inFlight.current = undefined;
        request.settle({ status: 'failed', reason: 'unexpected', error });
      }
    }
  }, []);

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
        const result = { status: 'failed', reason: 'unmounted' } as const;
        const pending = inFlight.current;
        inFlight.current = undefined;
        pending?.request.settle(result);
        for (const request of queue.current.splice(0)) request.settle(result);
      });
    };
  }, [processQueue]);

  useLayoutEffect(() => {
    confirmed.current = committed.financial;
    const pending = inFlight.current;
    if (!pending || committed.receipt?.token !== pending.token) return;

    inFlight.current = undefined;
    pending.request.settle(committed.receipt.failure ?? { status: 'applied', state: committed.financial });
    queueMicrotask(processQueue);
  }, [committed, processQueue]);

  const execute = useCallback<ExecuteFinancialCommand>((command) => new Promise((settle) => {
    if (lifecycle.current === 'disposed') {
      settle({ status: 'failed', reason: 'unmounted' });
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

  return (
    <FinancialStateContext.Provider value={committed.financial}>
      <FinancialCommandsContext.Provider value={execute}>{children}</FinancialCommandsContext.Provider>
    </FinancialStateContext.Provider>
  );
}

export function useFinancialState(): FinancialState {
  const state = useContext(FinancialStateContext);
  if (state === undefined) throw new Error('useFinancialState deve ser usado dentro de FinancialProvider.');
  return state;
}

export function useFinancialCommands(): ExecuteFinancialCommand {
  const execute = useContext(FinancialCommandsContext);
  if (execute === undefined) throw new Error('useFinancialCommands deve ser usado dentro de FinancialProvider.');
  return execute;
}
