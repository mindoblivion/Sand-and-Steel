/**
 * CC0-PACKS (Dec 13 2026) — registry vs shipped files.
 * Every curated KayKit Dungeon Remastered prop GLB exists under public/,
 * is self-contained (gradient atlas embedded as WebP, no external texture
 * URI), carries the meshopt decoder contract, and the set stays inside
 * its byte budget so the assetPayload pins hold without a raise.
 * Run with: bun test src/utils/cc0Props.test.ts
 */
// @ts-ignore — bun:test is available at runtime via bun test
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CC0_PROP_MODELS } from '../data/meshWaveAssets';

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));

function glbJson(path: string) {
  const buf = readFileSync(join(PUBLIC_DIR, path));
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLength = buf.readUInt32LE(12);
  return JSON.parse(buf.toString('utf8', 20, 20 + jsonLength));
}

describe('cc0-pack prop wiring', () => {
  test('4 curated KayKit props registered with sources and scales', () => {
    expect(CC0_PROP_MODELS).toHaveLength(4);
    for (const prop of CC0_PROP_MODELS) {
      expect(prop.source).toContain('KayKit Dungeon Remastered');
      expect(prop.defaultScale).toBeGreaterThan(0);
      expect(prop.path.startsWith('/models/cc0/prp_kaykit_')).toBe(true);
    }
  });

  test('every prop GLB ships self-contained with meshopt', () => {
    let total = 0;
    for (const prop of CC0_PROP_MODELS) {
      expect(existsSync(join(PUBLIC_DIR, prop.path))).toBe(true);
      total += statSync(join(PUBLIC_DIR, prop.path)).size;
      const json = glbJson(prop.path);
      expect(json.extensionsUsed ?? []).toContain('EXT_meshopt_compression');
      for (const image of json.images ?? []) {
        expect(image.uri).toBeUndefined();
      }
    }
    // Measured 40,268 bytes at landing; budget keeps the set inside the
    // assetPayload headroom left after KENNEY-CC0 (69,665 bytes public).
    expect(total).toBeLessThanOrEqual(48_000);
  });

  test('license ledger carries the CC0-PACKS KayKit rows', () => {
    const ledger = readFileSync(
      fileURLToPath(new URL('../../docs/license-ledger.md', import.meta.url)),
      'utf8',
    );
    expect(ledger).toContain('CC0-PACKS');
    expect(ledger).toContain('KayKit Dungeon Remastered');
  });
});
