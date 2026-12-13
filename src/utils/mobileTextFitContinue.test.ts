/**
 * Catalog-continue (Dec 13 2026) — mobile text-fit beyond Settings/combat.
 *
 * Run with: bun test src/utils/mobileTextFitContinue.test.ts
 *
 * Pins, following Walter's Dec 12 mandate (menu text fits its boxes, HUD
 * never hides the fighters; Settings/combat already fixed at 33a157a):
 *   §A DeviceChoosingPanel scrolls on short screens instead of clipping
 *      its 2x2 grid and "Not yet" button off-viewport;
 *   §B Fate draft cards cannot be pushed out of their 3-column row by a
 *      long word (min-w-0 + break-words on card and text spans);
 *   §C hub buttons meet the house 48dp touch floor — no min-h-[40px]
 *      remains in src/components/hub;
 *   §D PreFight/PreRace label/value rows keep a gap and right-align a
 *      wrapping value instead of colliding with the label;
 *   §E README no longer instructs a Gemini key no shipped code reads,
 *      and names Bun (the test/CI runner) instead of npm-only steps;
 *   §F play-readiness (Dec 13 2026): shipped panels cap in dvh (not vh,
 *      which overruns phone browser chrome), the city consumable button
 *      meets the 48dp floor with a wrapping label, and .env.example asks
 *      for no key no shipped code reads while local .env files stay
 *      git-ignored.
 */

// @ts-ignore — bun:test is available at runtime via bun test
import { describe, expect, test } from 'bun:test';
import { readFileSync, readdirSync } from 'node:fs';

const read = (path: string) => readFileSync(path, 'utf8');

describe('catalog-continue §A device choosing scrolls', () => {
  const s = read('src/components/hub/DeviceChoosingPanel.tsx');
  test('panel caps at 94dvh and scrolls; overlay scrolls too', () => {
    expect(s).toContain('max-h-[94dvh] overflow-y-auto overscroll-y-contain');
    expect(s).toContain('p-3 sm:p-4 backdrop-blur-sm overflow-y-auto');
  });
  test('device buttons and gloss can shrink and wrap', () => {
    expect(s).toContain('flex min-w-0 flex-col items-start');
    expect(s).toContain('min-w-0 break-words text-sm text-amber-100');
    expect(s).toContain('min-w-0 break-words text-[11px] leading-snug');
  });
});

describe('catalog-continue §B fate cards wrap long words', () => {
  const s = read('src/components/hub/FateDraftModal.tsx');
  test('card and every text span carry min-w-0 break-words', () => {
    expect(s).toContain('fate-draft-card min-w-0 min-h-[48px]');
    expect(s).toContain('min-w-0 break-words text-[10px]');
    expect(s).toContain('min-w-0 break-words font-serif text-sm');
    expect(s).toContain('fate-draft-tagline min-w-0 break-words');
    expect(s).toContain('min-w-0 break-words text-[11px] sm:text-xs text-neutral-200');
  });
});

describe('catalog-continue §C 48dp touch floor in the hub', () => {
  test('no hub component keeps a 40px-tall button', () => {
    const offenders = readdirSync('src/components/hub')
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => read(`src/components/hub/${f}`).includes('min-h-[40px]'));
    expect(offenders).toEqual([]);
  });
  test('the six raised buttons carry min-h-[48px]', () => {
    for (const f of [
      'DeleteAccountModal.tsx',
      'LibraryTab.tsx',
      'StatsTab.tsx',
      'TraineeManagementPanel.tsx',
    ]) {
      expect(read(`src/components/hub/${f}`)).toContain('min-h-[48px]');
    }
  });
});

describe('catalog-continue §D label/value rows do not collide', () => {
  test('PreFight rows gap and right-align wrapping values', () => {
    const s = read('src/components/hub/PreFightModal.tsx');
    expect(s).toContain('min-w-0 break-words text-right text-amber-300 uppercase');
    expect(s).toContain('min-w-0 break-words text-right text-purple-300');
    expect(s).toContain('min-w-0 break-words text-right text-yellow-400');
  });
  test('PreRace team/horses rows match the wheels/finish pattern', () => {
    const s = read('src/components/hub/PreRacePanel.tsx');
    expect(s).toContain('min-w-0 break-words text-right text-amber-300 uppercase');
    expect(s).toContain('min-w-0 break-words text-right text-amber-300" data-race-field="horses"');
  });
});

describe('catalog-continue §E README matches the shipped code', () => {
  const s = read('README.md');
  test('no AI Studio banner, no Gemini-key instruction', () => {
    expect(s).not.toContain('share-ais-');
    expect(s).not.toContain('GEMINI_API_KEY');
    expect(s).not.toContain('Run and deploy your AI Studio app');
  });
  test('Bun run/test/build steps and the state handoff stay', () => {
    expect(s).toContain('bun install');
    expect(s).toContain('bun run dev');
    expect(s).toContain('bun test');
    expect(s).toContain('docs/STATE_OF_THE_GAME.md');
  });
});

describe('play-readiness §F dvh caps, 48dp floor, env hygiene', () => {
  test('shipped panels cap height in dvh, never vh', () => {
    const panels: Array<[string, string]> = [
      ['src/components/3d/city/CityHubScene.tsx', 'max-h-[80dvh]'],
      ['src/components/3d/city/CityHubScene.tsx', 'max-h-[52dvh]'],
      ['src/components/hub/BountyBoardPanel.tsx', 'max-h-[54dvh]'],
      ['src/components/hub/GoogleDriveSyncModal.tsx', 'max-h-[90dvh]'],
      ['src/components/hub/HelpModal.tsx', 'max-h-[85dvh]'],
      ['src/components/hub/LegendStopPanel.tsx', 'max-h-[70dvh]'],
    ];
    for (const [file, cls] of panels) {
      const src = read(file);
      expect(src).toContain(cls);
      expect(src).not.toMatch(/max-h-\[\d+vh\]/);
    }
  });
  test('city consumable button meets the 48dp floor and wraps its label', () => {
    const src = read('src/components/3d/city/CityHubScene.tsx');
    expect(src).not.toContain('min-h-[42px]');
    expect(src).toContain('min-w-0 break-words text-center leading-tight');
  });
  test('.env.example asks for no unread key; local env files are ignored', () => {
    const example = read('.env.example');
    expect(example).not.toContain('GEMINI_API_KEY');
    expect(example).not.toContain('VITE_APP_TITLE');
    const ignore = read('.gitignore');
    expect(ignore).toContain('.env.*');
    expect(ignore).toContain('!.env.example');
  });
});
