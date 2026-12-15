// @ts-ignore — bun:test is available at runtime via bun test
import { afterEach, describe, expect, test } from 'bun:test';
import * as THREE from 'three';
import { inspectRendererContext } from './webglDebugger';

const globals = globalThis as unknown as { window?: Window; document?: Document };
const originalWindow = globals.window;
const originalDocument = globals.document;

afterEach(() => {
  if (originalWindow === undefined) delete globals.window;
  else globals.window = originalWindow;
  if (originalDocument === undefined) delete globals.document;
  else globals.document = originalDocument;
});

describe('active renderer diagnostics', () => {
  test('reads GPU details from the existing renderer without creating another context', () => {
    let probeCanvasCount = 0;
    globals.window = { devicePixelRatio: 2 } as Window;
    globals.document = {
      createElement: () => {
        probeCanvasCount += 1;
        throw new Error('diagnostics must not allocate a second canvas');
      },
    } as unknown as Document;

    const debugInfo = { UNMASKED_VENDOR_WEBGL: 101, UNMASKED_RENDERER_WEBGL: 102 };
    const gl = {
      VENDOR: 1,
      RENDERER: 2,
      MAX_TEXTURE_SIZE: 3,
      MAX_VERTEX_ATTRIBS: 4,
      MAX_VARYING_VECTORS: 5,
      MAX_VERTEX_UNIFORM_VECTORS: 6,
      MAX_FRAGMENT_UNIFORM_VECTORS: 7,
      getExtension: (name: string) => name === 'WEBGL_debug_renderer_info' ? debugInfo : null,
      getParameter: (key: number) => ({
        101: 'Test GPU Vendor',
        102: 'Test GPU Renderer',
        1: 'Masked Vendor',
        2: 'Masked Renderer',
        3: 8192,
        4: 16,
        5: 16,
        6: 256,
        7: 256,
      })[key] ?? 0,
    };
    const renderer = {
      getContext: () => gl,
      capabilities: { isWebGL2: true },
    } as unknown as THREE.WebGLRenderer;

    const report = inspectRendererContext(renderer);

    expect(report).toMatchObject({
      isSupported: true,
      version: 'WebGL 2.0',
      vendor: 'Test GPU Vendor',
      renderer: 'Test GPU Renderer',
      devicePixelRatio: 2,
      limits: { maxTextureSize: 8192, maxVertexAttribs: 16 },
    });
    expect(probeCanvasCount).toBe(0);
  });

  test('returns a safe diagnostic report if the active context cannot be inspected', () => {
    const renderer = {
      getContext: () => { throw new Error('context unavailable'); },
      capabilities: { isWebGL2: false },
    } as unknown as THREE.WebGLRenderer;

    const report = inspectRendererContext(renderer);
    expect(report.isSupported).toBe(true);
    expect(report.version).toBe('WebGL 1.0');
    expect(report.failureReason).toContain('context unavailable');
  });
});
