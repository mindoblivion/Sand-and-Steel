export type WebGLGuardStage = 'verifying' | 'ready' | 'error';
export type WebGLRecoveryStatus = 'healthy' | 'warning' | 'lost' | 'recovering' | 'failed' | null | undefined;

/**
 * A lost context is recoverable: keep the renderer and its restoration listener
 * mounted until WebGLHealthMonitor reports a terminal failure.
 */
export function shouldShowWebGLFallback(
  stage: WebGLGuardStage,
  healthStatus: WebGLRecoveryStatus
): boolean {
  return stage === 'error' || healthStatus === 'failed';
}
