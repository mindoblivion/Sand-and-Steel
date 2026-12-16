import { describe, expect, test } from 'bun:test';
import { shouldShowWebGLFallback } from './webglRecovery';

describe('WebGL recovery fallback routing', () => {
  test('keeps the live canvas mounted while context loss is being recovered', () => {
    expect(shouldShowWebGLFallback('ready', 'lost')).toBe(false);
    expect(shouldShowWebGLFallback('ready', 'recovering')).toBe(false);
  });

  test('keeps a restored or warning canvas mounted', () => {
    expect(shouldShowWebGLFallback('ready', 'healthy')).toBe(false);
    expect(shouldShowWebGLFallback('ready', 'warning')).toBe(false);
    expect(shouldShowWebGLFallback('ready', null)).toBe(false);
  });

  test('shows fallback after automatic recovery reports terminal failure', () => {
    expect(shouldShowWebGLFallback('ready', 'failed')).toBe(true);
  });

  test('shows fallback when preflight WebGL verification fails', () => {
    expect(shouldShowWebGLFallback('error', null)).toBe(true);
  });
});
