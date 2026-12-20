/**
 * Colosseum-only release gate (Walter, Dec 20 2026): racing surfaces must
 * read the one flag and print the honest deferred copy, and App must refuse
 * the racing writes behind them — no fake door, no silent gold sink.
 * Run with: `bun test src/utils/releaseScope.test.ts`
 */
// @ts-ignore — bun:test is available at runtime via bun test
import { describe, test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { COLOSSEUM_ONLY_RELEASE, RACING_DEFERRED, RACING_DEFERRED_COPY } from './releaseScope';

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');

describe('releaseScope — Colosseum-only slice', () => {
  test('the ratified scope gates racing', () => {
    expect(COLOSSEUM_ONLY_RELEASE).toBe(true);
    expect(RACING_DEFERRED).toBe(true);
    expect(RACING_DEFERRED_COPY).toContain('Colosseum career');
    expect(RACING_DEFERRED_COPY).toContain('stays saved');
  });

  test('every racing surface reads the flag', () => {
    for (const rel of [
      '../components/hub/PreRacePanel.tsx',
      '../components/hub/GearTab.tsx',
      '../components/hub/ChariotWorkshopTab.tsx',
      '../components/hub/RacingConfigSection.tsx',
      '../App.tsx',
    ]) {
      expect(read(rel), rel).toContain('RACING_DEFERRED');
    }
  });

  test('pre-race panel visibly disables and blocks race entry while deferred', () => {
    const panel = read('../components/hub/PreRacePanel.tsx');
    expect(panel).toContain('if (!RACING_DEFERRED) onStartRace(selectedRung)');
    expect(panel).toContain('disabled={RACING_DEFERRED}');
    expect(panel).toContain('Racing deferred');
  });

  test('App refuses race entry and racing purchases while deferred', () => {
    const app = read('../App.tsx');
    for (const handler of ['handleStartRace', 'handleBuyChariotPart', 'handleBuyRacingConfig', 'handleBuyStableQuality', 'handleBuyStableConditioning']) {
      const at = app.indexOf(`const ${handler}`);
      expect(at, handler).toBeGreaterThan(-1);
      expect(app.slice(at, at + 400), handler).toContain('if (RACING_DEFERRED) return;');
    }
  });
});
