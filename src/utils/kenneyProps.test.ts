/**
 * KENNEY-CC0 (Dec 13 2026) — registry vs shipped files.
 * Every curated Kenney prop GLB exists under public/, is self-contained
 * (colormap embedded, no external texture URI), carries the meshopt
 * decoder contract, and the set stays inside its byte budget so the
 * assetPayload pins hold without a raise.
 * Run with: bun test src/utils/kenneyProps.test.ts
 */
// @ts-ignore — bun:test is available at runtime via bun test
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KENNEY_PROP_MODELS } from '../data/meshWaveAssets';

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));

function glbJson(path: string) {
  const buf = readFileSync(join(PUBLIC_DIR, path));
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLength = buf.readUInt32LE(12);
  return JSON.parse(buf.toString('utf8', 20, 20 + jsonLength));
}

describe('kenney CC0 prop wiring', () => {
  test('7 curated props registered with sources and scales', () => {
    expect(KENNEY_PROP_MODELS).toHaveLength(7);
    for (const prop of KENNEY_PROP_MODELS) {
      expect(prop.source.length).toBeGreaterThan(0);
      expect(prop.defaultScale).toBeGreaterThan(0);
      expect(prop.path.startsWith('/models/kenney/prp_kenney_')).toBe(true);
    }
  });

  test('every prop GLB ships self-contained with meshopt', () => {
    let total = 0;
    for (const prop of KENNEY_PROP_MODELS) {
      expect(existsSync(join(PUBLIC_DIR, prop.path))).toBe(true);
      total += statSync(join(PUBLIC_DIR, prop.path)).size;
      const json = glbJson(prop.path);
      expect(json.extensionsUsed ?? []).toContain('EXT_meshopt_compression');
      // No external image URIs: the pack colormap is embedded, so a lone
      // GLB never 404s its texture (raw Kenney GLBs reference
      // Textures/colormap.png beside the model).
      for (const image of json.images ?? []) {
        expect(image.uri).toBeUndefined();
      }
    }
    // Measured 111,020 bytes at landing; budget keeps the set inside the
    // assetPayload headroom it was curated against.
    expect(total).toBeLessThanOrEqual(120_000);
  });
});
