import { afterEach, describe, expect, test } from 'bun:test';
import * as THREE from 'three';
import { WebGLHealthMonitor, type WebGLHealthEvent } from './webglDebugger';

function makeRenderer(onRestore?: () => void) {
  const canvas = new EventTarget();
  const gl = {
    VENDOR: 1,
    RENDERER: 2,
    MAX_TEXTURE_SIZE: 3,
    MAX_VERTEX_ATTRIBS: 4,
    MAX_VARYING_VECTORS: 5,
    MAX_VERTEX_UNIFORM_VECTORS: 6,
    MAX_FRAGMENT_UNIFORM_VECTORS: 7,
    getExtension: (name: string) => {
      if (name === 'WEBGL_lose_context') return { restoreContext: () => onRestore?.() };
      return null;
    },
    getParameter: (key: number) => ({
      1: 'Test vendor',
      2: 'Test renderer',
      3: 4096,
      4: 16,
      5: 16,
      6: 256,
      7: 256,
    })[key] ?? 0,
  };
  const renderer = {
    domElement: canvas,
    getContext: () => gl,
    capabilities: { isWebGL2: true },
  } as unknown as THREE.WebGLRenderer;
  return { canvas, renderer };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('WebGL automatic recovery timeout', () => {
  test('reports terminal failure when the browser never restores the context', async () => {
    const events: WebGLHealthEvent[] = [];
    const { renderer } = makeRenderer();
    const monitor = new WebGLHealthMonitor(renderer, 'test', (event) => events.push(event), {
      attemptDelayMs: 1,
      timeoutMs: 12,
    });

    monitor.attemptAutomaticRecovery();
    await wait(25);
    monitor.dispose();

    expect(events.map((event) => event.status)).toContain('recovering');
    expect(events.map((event) => event.status)).toContain('failed');
  });

  test('clears the timeout when the browser restores the context', async () => {
    let canvas: EventTarget;
    const events: WebGLHealthEvent[] = [];
    const { renderer, canvas: eventTarget } = makeRenderer(() => {
      canvas.dispatchEvent(new Event('webglcontextrestored'));
    });
    canvas = eventTarget;
    const monitor = new WebGLHealthMonitor(renderer, 'test', (event) => events.push(event), {
      attemptDelayMs: 1,
      timeoutMs: 25,
    });

    monitor.attemptAutomaticRecovery();
    await wait(8);
    monitor.dispose();

    expect(events.map((event) => event.status)).toContain('healthy');
    expect(events.map((event) => event.status)).not.toContain('failed');
  });

  test('dispose cancels a pending recovery timeout', async () => {
    const events: WebGLHealthEvent[] = [];
    const { renderer } = makeRenderer();
    const monitor = new WebGLHealthMonitor(renderer, 'test', (event) => events.push(event), {
      attemptDelayMs: 20,
      timeoutMs: 30,
    });

    monitor.attemptAutomaticRecovery();
    monitor.dispose();
    await wait(40);

    expect(events.map((event) => event.status)).not.toContain('failed');
  });
});
