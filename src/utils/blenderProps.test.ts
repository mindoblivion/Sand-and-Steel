/**
 * BLENDER-REFINE (Dec 13 2026) + BLENDER-WAVE2 (Dec 18 2026) +
 * BLENDER-WAVE3 (Dec 19 2026) — registry vs shipped files.
 * Every original Blender hero prop GLB exists under public/, is
 * self-contained (Dec 13/18 flat materials; wave3 embeds procedural
 * WebP albedo textures), carries the
 * meshopt decoder contract, and the set stays inside its byte budget
 * (the assetPayload pins were raised deliberately for this set).
 * Run with: bun test src/utils/blenderProps.test.ts
 */
// @ts-ignore — bun:test is available at runtime via bun test
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLENDER_PROP_MODELS } from '../data/meshWaveAssets';

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));

function glbJson(path: string) {
  const buf = readFileSync(join(PUBLIC_DIR, path));
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLength = buf.readUInt32LE(12);
  return JSON.parse(buf.toString('utf8', 20, 20 + jsonLength));
}

describe('blender-refine prop wiring', () => {
  test('12 original hero props registered with sources and scales', () => {
    expect(BLENDER_PROP_MODELS).toHaveLength(12);
    for (const prop of BLENDER_PROP_MODELS) {
      expect(prop.source).toContain('Original Blender model');
      expect(prop.defaultScale).toBeGreaterThan(0);
      expect(prop.path.startsWith('/models/props/prp_blender_')).toBe(true);
    }
  });

  test('every prop GLB ships self-contained with meshopt; only wave3 textured', () => {
    let total = 0;
    for (const prop of BLENDER_PROP_MODELS) {
      expect(existsSync(join(PUBLIC_DIR, prop.path))).toBe(true);
      total += statSync(join(PUBLIC_DIR, prop.path)).size;
      const json = glbJson(prop.path);
      expect(json.extensionsUsed ?? []).toContain('EXT_meshopt_compression');
      const wave3 = ['blender_murmillo_figure', 'blender_palus_post',
        'blender_arena_gate', 'blender_lararium_shrine'].includes(prop.id);
      if (wave3) {
        // Procedural PIL albedo tiles embedded as WebP (Dec 19 2026).
        expect(json.extensionsUsed ?? []).toContain('EXT_texture_webp');
        expect((json.images ?? []).length).toBeGreaterThan(0);
        for (const img of json.images) expect(img.mimeType).toBe('image/webp');
      } else {
        expect(json.images ?? []).toHaveLength(0);
      }
      expect(json.animations ?? []).toHaveLength(0);
    }
    // Measured 53,348 (Dec 13) + 80,896 (wave2) + 235,112 (wave3
    // textured character/props) = 369,356 bytes; budget guards the
    // pin raises.
    expect(total).toBeLessThanOrEqual(380_000);
  });

  test('license ledger carries the BLENDER-REFINE rows and keeps prior sections', () => {
    const ledger = readFileSync(
      fileURLToPath(new URL('../../docs/license-ledger.md', import.meta.url)),
      'utf8',
    );
    expect(ledger).toContain('BLENDER-REFINE');
    expect(ledger).toContain('BLENDER-WAVE2');
    expect(ledger).toContain('BLENDER-WAVE3');
    expect(ledger).toContain('Original Blender model');
    expect(ledger).toContain('## TITLE ART');
    expect(ledger).toContain('## KENNEY-CC0');
    expect(ledger).toContain('## CC0-PACKS');
  });
});
