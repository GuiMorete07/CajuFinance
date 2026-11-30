export const reportAuthTiming = __DEV__ && process.env.EXPO_PUBLIC_AUTH_TIMING === '1'
  ? (stage: string, milliseconds?: number) => console.info(
    milliseconds === undefined ? `[auth] ${stage} início` : `[auth] ${stage} ${Math.round(milliseconds)} ms`,
  )
  : undefined;

export async function measureAuthStep<Result>(stage: string, operation: () => Promise<Result>): Promise<Result> {
  if (!reportAuthTiming) return operation();
  const started = performance.now();
  reportAuthTiming(stage);
  try {
    return await operation();
  } finally {
    reportAuthTiming(stage, performance.now() - started);
  }
}
