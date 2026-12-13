/**
 * titleScreenA11y.test.ts — the title screen's accessible name, its
 * decorative layers, and its portrait crop (Dec 13, 2026).
 *
 * The baked logo is a picture, so the page's single <h1> is screen-reader
 * only and must keep naming the game exactly as the document title does.
 * Everything painted for atmosphere (scrim, phase tint, warm light, flags,
 * dust) and every icon inside a labelled control is decorative and stays
 * aria-hidden, so a screen reader hears the heading and the actions only.
 *
 * Portrait: the 1672x941 landscape art under `background-size: cover`
 * shows only the central ~26% of its width on a 390x844 phone, cropping
 * the logo's outer letters. The shared `.title-backdrop` rule in
 * index.html therefore scales the same files to 170% of the viewport
 * width in portrait — the logo stays whole. No derivative image ships.
 *
 * The title painting also has a license-ledger row now; its provenance is
 * recorded as unverified (owner to vouch), never silently cleared.
 */

// @ts-ignore — bun:test is available in the project test environment.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(path, 'utf8');
const title = read('src/components/hub/TitleScreen.tsx');
const indexHtml = read('index.html');
const ledger = read('docs/license-ledger.md');

describe('title screen heading and decorative layers', () => {
  test('exactly one h1, screen-reader only, matching the document title', () => {
    expect(title.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(title).toContain(
      '<h1 className="sr-only">Sand &amp; Steel: 3D Gladiator Arena RPG</h1>',
    );
    expect(indexHtml).toContain('<title>Sand & Steel: 3D Gladiator Arena RPG</title>');
  });

  test('atmosphere overlays and in-control icons are aria-hidden', () => {
    for (const marker of [
      'bg-black/20" aria-hidden="true"',
      'background: phase.tint }} aria-hidden="true"',
      'background: phase.warmLightGradient }}\n          aria-hidden="true"',
      'pointer-events-none" aria-hidden="true">\n          <FlagBanner',
      'pointer-events-none overflow-hidden" aria-hidden="true"',
      '<SettingsIcon className="w-5 h-5" aria-hidden="true" />',
      'text-amber-400 shrink-0" aria-hidden="true" />',
      '<X className="w-4 h-4" aria-hidden="true" />',
    ]) {
      expect(title).toContain(marker);
    }
    // The flag banners themselves were already decorative.
    expect(title).toContain('aria-hidden="true"\n    preserveAspectRatio');
  });
});

describe('title backdrop portrait crop', () => {
  test('landscape keeps cover; portrait scales the same art to 170% width', () => {
    expect(indexHtml).toContain('background-size: cover;');
    const portrait = indexHtml.slice(indexHtml.indexOf('@media (orientation: portrait)'));
    expect(portrait).toContain('background-size: 100% 100%, 170% auto;');
    expect(portrait).toContain('background-position: center, center 12%;');
    // Same registered files, WebP primary with PNG fallback — no new asset.
    expect(portrait).toContain('url(/title_screen.webp) type("image/webp")');
    expect(portrait).toContain('url(/title_screen.png) type("image/png")');
  });
});

describe('title art license ledger', () => {
  test('the painting is ledgered, honestly unverified until vouched for', () => {
    expect(ledger).toContain('## TITLE ART');
    expect(ledger).toContain('title_screen.png');
    expect(ledger).toContain('title_screen.webp');
    expect(ledger).toContain('Unverified — owner to vouch');
  });
});
