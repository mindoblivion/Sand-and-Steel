import * as THREE from 'three';

export interface GPULimits {
  maxTextureSize: number;
  maxVertexAttribs: number;
  maxVaryingVectors: number;
  maxVertexUniformVectors: number;
  maxFragmentUniformVectors: number;
  supportsFloatTextures: boolean;
  supportsDrawBuffers: boolean;
  isSoftwareRenderer: boolean;
}

export interface WebGLDiagnosticReport {
  isSupported: boolean;
  version: 'WebGL 2.0' | 'WebGL 1.0' | 'None';
  vendor: string;
  renderer: string;
  unmaskedVendor: string;
  unmaskedRenderer: string;
  limits: GPULimits;
  devicePixelRatio: number;
  isSoftwareRasterizer: boolean;
  failureReason?: string;
}

/**
 * Pre-flight WebGL Diagnostic Checker
 * Proactively tests WebGL context creation and inspects hardware limits
 */
export function runWebGLDiagnostics(): WebGLDiagnosticReport {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      isSupported: true,
      version: 'WebGL 2.0',
      vendor: 'Server',
      renderer: 'Headless',
      unmaskedVendor: 'Server',
      unmaskedRenderer: 'Headless',
      limits: {
        maxTextureSize: 4096,
        maxVertexAttribs: 16,
        maxVaryingVectors: 16,
        maxVertexUniformVectors: 256,
        maxFragmentUniformVectors: 256,
        supportsFloatTextures: true,
        supportsDrawBuffers: true,
        isSoftwareRenderer: false,
      },
      devicePixelRatio: 1,
      isSoftwareRasterizer: false,
    };
  }

  let probeContext: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;

    const gl2 = canvas.getContext('webgl2', {
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    });
    const gl1 = !gl2
      ? (canvas.getContext('webgl', { powerPreference: 'high-performance' }) as WebGLRenderingContext | null) ||
        (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null)
      : null;
    const gl = gl2 || gl1;
    probeContext = gl;

    if (!gl) {
      return {
        isSupported: false,
        version: 'None',
        vendor: 'Unknown',
        renderer: 'Unknown',
        unmaskedVendor: 'Unknown',
        unmaskedRenderer: 'Unknown',
        limits: {
          maxTextureSize: 0,
          maxVertexAttribs: 0,
          maxVaryingVectors: 0,
          maxVertexUniformVectors: 0,
          maxFragmentUniformVectors: 0,
          supportsFloatTextures: false,
          supportsDrawBuffers: false,
          isSoftwareRenderer: true,
        },
        devicePixelRatio: window.devicePixelRatio || 1,
        isSoftwareRasterizer: true,
        failureReason: 'WebGL context creation returned null. Browser hardware acceleration may be disabled or blocked by OS/GPU driver.',
      };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const unmaskedVendor = String(gl.getParameter(debugInfo ? debugInfo.UNMASKED_VENDOR_WEBGL : gl.VENDOR));
    const unmaskedRenderer = String(gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    // Capture masked values before releasing the probe context. WebGL calls
    // after WEBGL_lose_context.loseContext() may return null or invalid data.
    const vendor = String(gl.getParameter(gl.VENDOR));
    const renderer = String(gl.getParameter(gl.RENDERER));

    const lowerRenderer = unmaskedRenderer.toLowerCase();
    const isSoftwareRasterizer =
      lowerRenderer.includes('swiftshader') ||
      lowerRenderer.includes('llvmpipe') ||
      lowerRenderer.includes('software rasterizer') ||
      lowerRenderer.includes('microsoft basic render') ||
      lowerRenderer.includes('angle (software') ||
      lowerRenderer.includes('mesa');

    const limits: GPULimits = {
      maxTextureSize: Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048,
      maxVertexAttribs: Number(gl.getParameter(gl.MAX_VERTEX_ATTRIBS)) || 8,
      maxVaryingVectors: Number(gl.getParameter(gl.MAX_VARYING_VECTORS)) || 8,
      maxVertexUniformVectors: Number(gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)) || 128,
      maxFragmentUniformVectors: Number(gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)) || 64,
      supportsFloatTextures: Boolean(gl.getExtension('OES_texture_float') || gl2),
      supportsDrawBuffers: Boolean(gl.getExtension('WEBGL_draw_buffers') || gl2),
      isSoftwareRenderer: isSoftwareRasterizer,
    };

    let failureReason: string | undefined;
    if (limits.maxTextureSize < 1024) {
      failureReason = `GPU max texture size (${limits.maxTextureSize}px) is below minimum requirement (1024px).`;
    } else if (isSoftwareRasterizer) {
      failureReason = `Software rasterizer detected (${unmaskedRenderer}). Performance may be degraded.`;
    }

    return {
      isSupported: true,
      version: gl2 ? 'WebGL 2.0' : 'WebGL 1.0',
      vendor,
      renderer,
      unmaskedVendor,
      unmaskedRenderer,
      limits,
      devicePixelRatio: window.devicePixelRatio || 1,
      isSoftwareRasterizer,
      failureReason,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      isSupported: false,
      version: 'None',
      vendor: 'Error',
      renderer: 'Error',
      unmaskedVendor: 'Error',
      unmaskedRenderer: 'Error',
      limits: {
        maxTextureSize: 0,
        maxVertexAttribs: 0,
        maxVaryingVectors: 0,
        maxVertexUniformVectors: 0,
        maxFragmentUniformVectors: 0,
        supportsFloatTextures: false,
        supportsDrawBuffers: false,
        isSoftwareRenderer: true,
      },
      devicePixelRatio: window.devicePixelRatio || 1,
      isSoftwareRasterizer: true,
      failureReason: `WebGL pre-flight error: ${errorMsg}`,
    };
  } finally {
    // Always release the temporary context, including when a GPU query throws.
    try {
      probeContext?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Diagnostic cleanup must never replace the primary result.
    }
  }
}

/**
 * Read diagnostics from the renderer's already-live context. Do not call
 * runWebGLDiagnostics() here: that helper creates a second temporary context,
 * which can exhaust mobile browsers' small WebGL context budget on every scene.
 */
export function inspectRendererContext(renderer: THREE.WebGLRenderer): WebGLDiagnosticReport {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = String(gl.getParameter(debugInfo ? debugInfo.UNMASKED_VENDOR_WEBGL : gl.VENDOR));
    const rendererName = String(gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    const lowerRenderer = rendererName.toLowerCase();
    const isSoftwareRasterizer =
      lowerRenderer.includes('swiftshader') ||
      lowerRenderer.includes('llvmpipe') ||
      lowerRenderer.includes('software rasterizer') ||
      lowerRenderer.includes('microsoft basic render') ||
      lowerRenderer.includes('angle (software') ||
      lowerRenderer.includes('mesa');
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const limits: GPULimits = {
      maxTextureSize: Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048,
      maxVertexAttribs: Number(gl.getParameter(gl.MAX_VERTEX_ATTRIBS)) || 8,
      maxVaryingVectors: Number(gl.getParameter(gl.MAX_VARYING_VECTORS)) || 8,
      maxVertexUniformVectors: Number(gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)) || 128,
      maxFragmentUniformVectors: Number(gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)) || 64,
      supportsFloatTextures: Boolean(gl.getExtension('OES_texture_float') || isWebGL2),
      supportsDrawBuffers: Boolean(gl.getExtension('WEBGL_draw_buffers') || isWebGL2),
      isSoftwareRenderer: isSoftwareRasterizer,
    };
    return {
      isSupported: true,
      version: isWebGL2 ? 'WebGL 2.0' : 'WebGL 1.0',
      vendor,
      renderer: rendererName,
      unmaskedVendor: vendor,
      unmaskedRenderer: rendererName,
      limits,
      devicePixelRatio: typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1,
      isSoftwareRasterizer,
      ...(limits.maxTextureSize < 1024
        ? { failureReason: `GPU max texture size (${limits.maxTextureSize}px) is below minimum requirement (1024px).` }
        : isSoftwareRasterizer
          ? { failureReason: `Software rasterizer detected (${rendererName}). Performance may be degraded.` }
          : {}),
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      isSupported: true,
      version: renderer.capabilities.isWebGL2 ? 'WebGL 2.0' : 'WebGL 1.0',
      vendor: 'Unknown',
      renderer: 'Unknown',
      unmaskedVendor: 'Unknown',
      unmaskedRenderer: 'Unknown',
      limits: {
        maxTextureSize: 0,
        maxVertexAttribs: 0,
        maxVaryingVectors: 0,
        maxVertexUniformVectors: 0,
        maxFragmentUniformVectors: 0,
        supportsFloatTextures: false,
        supportsDrawBuffers: false,
        isSoftwareRenderer: false,
      },
      devicePixelRatio: typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1,
      isSoftwareRasterizer: false,
      failureReason: `Could not inspect active renderer context: ${message}`,
    };
  }
}

export type WebGLHealthStatus = 'healthy' | 'warning' | 'lost' | 'recovering' | 'failed';

export interface WebGLHealthEvent {
  status: WebGLHealthStatus;
  message: string;
  report: WebGLDiagnosticReport;
  timestamp: number;
}

/**
 * Active WebGL Health Monitor for Three.js Canvas Instance
 * Monitors frame heartbeat, context loss, and attempts automatic recovery
 */
export class WebGLHealthMonitor {
  private renderer: THREE.WebGLRenderer;
  private sceneName: string;
  private onStatusChange: (event: WebGLHealthEvent) => void;
  private status: WebGLHealthStatus = 'healthy';
  private frameCount = 0;
  private lastFrameTime = performance.now();
  private heartbeatTimer: number | null = null;
  private report: WebGLDiagnosticReport;
  private cleanupListeners: (() => void) | null = null;
  private recoveryAttemptTimer: ReturnType<typeof setTimeout> | null = null;
  private recoveryTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly recoveryAttemptDelayMs: number;
  private readonly recoveryTimeoutMs: number;

  constructor(
    renderer: THREE.WebGLRenderer,
    sceneName: string,
    onStatusChange: (event: WebGLHealthEvent) => void,
    recoveryTiming: { attemptDelayMs?: number; timeoutMs?: number } = {}
  ) {
    this.renderer = renderer;
    this.sceneName = sceneName;
    this.onStatusChange = onStatusChange;
    this.recoveryAttemptDelayMs = recoveryTiming.attemptDelayMs ?? 500;
    this.recoveryTimeoutMs = recoveryTiming.timeoutMs ?? 5000;
    this.report = inspectRendererContext(renderer);

    this.init();
  }

  private init() {
    const canvas = this.renderer.domElement;
    if (!canvas) return;

    const handleContextLost = (e: Event) => {
      e.preventDefault(); // Prevent browser from permanently killing context
      this.status = 'lost';
      console.warn(`[WebGLHealthMonitor - ${this.sceneName}] Context lost event captured. Attempting automatic recovery...`);

      this.notify('lost', 'WebGL Context Lost: GPU reset or driver crash detected. Attempting restoration...');

      // Attempt automatic recovery via extension if supported
      this.attemptAutomaticRecovery();
    };

    const handleContextRestored = () => {
      this.clearRecoveryTimers();
      this.status = 'healthy';
      console.info(`[WebGLHealthMonitor - ${this.sceneName}] Context restored successfully.`);
      this.notify('healthy', 'WebGL Context successfully restored.');
    };

    canvas.addEventListener('webglcontextlost', handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', handleContextRestored, false);

    this.cleanupListeners = () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };

    // Start heartbeat monitor
    this.startHeartbeat();
  }

  public recordFrame() {
    this.frameCount++;
    this.lastFrameTime = performance.now();
  }

  private startHeartbeat() {
    if (typeof window === 'undefined') return;

    this.heartbeatTimer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - this.lastFrameTime;

      // gl.getError() is a synchronous GPU query and can stall mobile frame
      // pacing. Keep this diagnostic in Vite development builds only; production
      // still monitors context-loss events and the frame heartbeat below.
      if (import.meta.env.DEV) {
        try {
          const glCtx = this.renderer.getContext();
          if (glCtx && !glCtx.isContextLost()) {
            const err = glCtx.getError();
            if (err !== glCtx.NO_ERROR) {
              console.warn(`[WebGLHealthMonitor - ${this.sceneName}] GL Error Flag Detected: 0x${err.toString(16)}`);
              this.notify('warning', `WebGL GL Error Flag: 0x${err.toString(16)}`);
            }
          }
        } catch {
          // Context read error
        }
      }

      // Detect GPU hang (if scene should be rendering but no frames recorded for > 3.5 seconds)
      if (elapsed > 3500 && this.status === 'healthy') {
        console.warn(`[WebGLHealthMonitor - ${this.sceneName}] GPU Stall / Frame Hang detected (>3.5s without frame)`);
        this.status = 'warning';
        this.notify('warning', 'GPU rendering stalled or frame loop interrupted.');
      }
    }, 2000);
  }

  private clearRecoveryTimers() {
    if (this.recoveryAttemptTimer !== null) {
      clearTimeout(this.recoveryAttemptTimer);
      this.recoveryAttemptTimer = null;
    }
    if (this.recoveryTimeoutTimer !== null) {
      clearTimeout(this.recoveryTimeoutTimer);
      this.recoveryTimeoutTimer = null;
    }
  }

  private failRecovery(message: string) {
    this.status = 'failed';
    this.clearRecoveryTimers();
    this.notify('failed', message);
  }

  public attemptAutomaticRecovery() {
    this.clearRecoveryTimers();
    this.status = 'recovering';
    this.notify('recovering', 'Attempting GPU context recovery...');

    // Do not leave a black canvas forever if the browser exposes the restore
    // extension but never dispatches webglcontextrestored.
    this.recoveryTimeoutTimer = setTimeout(() => {
      if (this.status === 'recovering') {
        this.failRecovery('WebGL context did not restore before the recovery timeout. Scene reload required.');
      }
    }, this.recoveryTimeoutMs);

    this.recoveryAttemptTimer = setTimeout(() => {
      if (this.status !== 'recovering') return;
      try {
        const glCtx = this.renderer.getContext();
        const loseContextExt = glCtx ? glCtx.getExtension('WEBGL_lose_context') : null;

        if (loseContextExt && typeof loseContextExt.restoreContext === 'function') {
          loseContextExt.restoreContext();
        } else {
          console.warn(`[WebGLHealthMonitor - ${this.sceneName}] WEBGL_lose_context.restoreContext not available. Signaling full scene re-mount.`);
          this.failRecovery('Automatic WebGL restoration unavailable. Scene reload required.');
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.failRecovery(`Context recovery failed: ${msg}`);
      }
    }, this.recoveryAttemptDelayMs);
  }

  private notify(status: WebGLHealthStatus, message: string) {
    this.onStatusChange({
      status,
      message,
      report: this.report,
      timestamp: Date.now(),
    });
  }

  public dispose() {
    this.clearRecoveryTimers();
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }
  }
}
