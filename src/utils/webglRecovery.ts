export type WebGLGuardStage = 'verifying' | 'ready' | 'error';
export type WebGLRecoveryStatus = 'healthy' | 'warning' | 'lost' | 'recovering' | 'failed' | null | undefined;

/** Keep the live renderer mounted during recoverable context loss. */
export function shouldShowWebGLFallback(
  stage: WebGLGuardStage,
  healthStatus: WebGLRecoveryStatus
): boolean {
  return stage === 'error' || healthStatus === 'failed';
}
