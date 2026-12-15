// @ts-ignore — bun:test is available at runtime via bun test
import { afterEach, describe, expect, test } from 'bun:test';
import { getWebGLDiagnosticReport } from './webglContext';

const globals = globalThis as unknown as { window?: Window; document?: Document };
const originalWindow = globals.window;
const originalDocument = globals.document;

afterEach(() => {
  if (originalWindow === undefined) delete globals.window;
  else globals.window = originalWindow;
  if (originalDocument === undefined) delete globals.document;
  else globals.document = originalDocument;
});

function installProbe(
  context: WebGLRenderingContext | WebGL2RenderingContext | null,
  options: { failParameterRead?: boolean; webgl2?: boolean } = {},
) {
  let released = 0;
  const debugInfo = {
    UNMASKED_VENDOR_WEBGL: 1,
    UNMASKED_RENDERER_WEBGL: 2,
  };
  const mockContext = context ?? null;
  const canvas = {
    getContext: (kind: string) => {
      if (kind === 'webgl2') return options.webgl2 === false ? null : mockContext;
      if (kind === 'webgl' || kind === 'experimental-webgl') return mockContext;
      return null;
    },
  } as unknown as HTMLCanvasElement;

  if (mockContext) {
    (mockContext as unknown as {
      MAX_TEXTURE_SIZE: number;
      getExtension: (name: string) => unknown;
      getParameter: (key: number) => unknown;
    }).MAX_TEXTURE_SIZE = 3;
    const target = mockContext as unknown as {
      getExtension: (name: string) => unknown;
      getParameter: (key: number) => unknown;
    };
    target.getExtension = (name: string) => {
      if (name === 'WEBGL_debug_renderer_info') return debugInfo;
      if (name === 'WEBGL_lose_context') return { loseContext: () => { released += 1; } };
      return null;
    };
    target.getParameter = (key: number) => {
      if (options.failParameterRead) throw new Error('mock GPU probe failure');
      if (key === 1) return 'Test Vendor';
      if (key === 2) return 'Test Renderer';
      if (key === 3) return 8192;
      return 0;
    };
  }

  globals.window = { devicePixelRatio: 2 } as Window;
  globals.document = { createElement: () => canvas } as unknown as Document;
  return () => released;
}

describe('WebGL diagnostic probe cleanup', () => {
  test('reports WebGL2 details and releases its temporary context', () => {
    const gl = {} as WebGL2RenderingContext;
    const released = installProbe(gl);
    const report = getWebGLDiagnosticReport();

    expect(report).toMatchObject({
      isSupported: true,
      version: 'WebGL 2.0',
      vendor: 'Test Vendor',
      renderer: 'Test Renderer',
      maxTextureSize: 8192,
      devicePixelRatio: 2,
    });
    expect(released()).toBe(1);
  });

  test('falls back to WebGL1 and releases that temporary context', () => {
    const gl = {} as WebGLRenderingContext;
    const released = installProbe(gl, { webgl2: false });
    const report = getWebGLDiagnosticReport();

    expect(report.isSupported).toBe(true);
    expect(report.version).toBe('WebGL 1.0');
    expect(released()).toBe(1);
  });

  test('reports unsupported when no context can be created', () => {
    const released = installProbe(null);
    const report = getWebGLDiagnosticReport();

    expect(report.isSupported).toBe(false);
    expect(report.version).toBe('None');
    expect(released()).toBe(0);
  });

  test('releases a created context even when reading GPU details throws', () => {
    const gl = {} as WebGL2RenderingContext;
    const released = installProbe(gl, { failParameterRead: true });
    const report = getWebGLDiagnosticReport();

    expect(report.isSupported).toBe(false);
    expect(report.vendor).toBe('Error');
    expect(released()).toBe(1);
  });
});
