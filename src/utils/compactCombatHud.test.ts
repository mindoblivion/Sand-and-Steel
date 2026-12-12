// @ts-ignore — bun:test is available at runtime via bun test
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const hud = readFileSync('src/components/ui/CombatHUD.tsx', 'utf8');
const panel = readFileSync('src/components/ui/TurnActionPanel.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');

describe('compact combat HUD on short landscape phones', () => {
  test('hides secondary utility labels and timer without hiding combat-critical information', () => {
    expect(hud).toContain('combat-utility-label');
    expect(hud).toContain('combat-weapon-label');
    expect(hud).toContain('combat-match-timer');
    expect(hud).toContain('playerStaminaPct');
    expect(hud).toContain('opponentStaminaPct');
    expect(hud).toContain('CROWD HYPE');
    expect(css).toContain('.combat-hud .combat-match-timer');
    expect(css).toContain('display: none;');
  });

  test('compaction only applies to short landscape viewports and preserves touch targets', () => {
    expect(css).toContain('@media (orientation: landscape) and (max-height: 520px)');
    expect(hud).toContain('min-h-[48px] min-w-[48px]');
  });

  test('icon-only controls keep accessible names', () => {
    expect(hud).toContain('aria-label={`Camera view: ${cameraMode.replace');
    expect(hud).toContain('aria-label="Game Settings"');
    expect(hud).toContain('aria-label="Controls and instructions"');
    expect(hud).toContain('aria-label={isMuted ? \'Unmute sound\' : \'Mute sound\'}');
  });

  test('PHASE1-TOUCH — the main action cards carry the 48px floor by construction', () => {
    // The cards sit at ~46–50 px compacted by arithmetic alone; the floor
    // makes the house convention hold even if a card's content grows. Count
    // inside the action grid only — the secondary strip and the beast buttons
    // pin their own floors elsewhere.
    const gridStart = panel.indexOf('COMMAND ACTION BUTTONS GRID');
    const gridEnd = panel.indexOf('MOVEMENT & UTILITY SECONDARY STRIP', gridStart);
    const grid = panel.slice(gridStart, gridEnd);
    expect(grid.match(/min-h-\[48px\]/g)?.length).toBe(6);
  });
});

describe('portrait-phone combat HUD (models must stay visible)', () => {
  test('portrait compaction exists and drops blurbs, labels and old log lines', () => {
    expect(css).toContain('@media (orientation: portrait) and (max-width: 640px)');
    expect(css).toContain('.combat-hud .combat-log-items > *:not(:last-child)');
    expect(panel).toContain('combat-log-panel');
    expect(panel).toContain('tactic-dashboard');
    expect(panel).toContain('movement-strip');
  });

  test('chronicle collapses while a strike executes or the opponent acts', () => {
    expect(panel).toContain("data-panel-state={isExecuting || !isPlayerTurn ? 'watching' : 'choosing'}");
    expect(css).toContain('[data-panel-state="watching"] .combat-log-panel');
  });

  test('48px floors survive: utility, tactic cards and movement buttons', () => {
    expect(hud).toContain('min-h-[48px] min-w-[48px]');
    expect(panel.match(/tactic-card min-h-\[48px\]/g)?.length).toBe(6);
    expect(panel.match(/min-h-\[48px\] min-w-0 px-1\.5/g)?.length).toBe(4);
  });
});

describe('menu text fit (settings + combat, Dec 12 screenshot)', () => {
  const settings = readFileSync('src/components/hub/SettingsModal.tsx', 'utf8');
  const coach = readFileSync('src/components/ui/CoachCard.tsx', 'utf8');

  test('settings scroll column never shrinks cards below their content', () => {
    // Root cause of the overlap: flex-column children default to shrink,
    // so each card was squeezed and its segmented row spilled under the
    // next card. Children are pinned shrink-0 and the column scrolls.
    expect(settings).toContain('[&>*]:shrink-0');
    expect(settings).toContain('overflow-y-auto overscroll-contain');
    expect(settings).toContain('flex-1 min-h-0 min-w-0 overflow-y-auto');
  });

  test('settings tabs wrap inside the panel instead of overflowing right', () => {
    expect(settings).toContain('flex flex-wrap sm:flex-nowrap sm:flex-col');
    expect(settings).not.toContain('overflow-x-auto');
    expect(settings).not.toContain('whitespace-nowrap');
    expect(settings).toContain('basis-[30%] min-w-0');
  });

  test('segmented choice labels fit their boxes', () => {
    expect(settings).toContain('min-w-0 min-h-[48px] px-1 py-2');
    expect(settings).toContain('leading-tight break-words');
  });

  test('coach toast sits below modal dialogs', () => {
    expect(coach).toContain('fixed z-40');
    expect(coach).not.toContain('z-[60]');
    expect(settings).toContain('fixed inset-0 z-50');
  });

  test('combat text wraps inside its boxes, portrait and landscape', () => {
    expect(css).toContain('.combat-hud .tactic-title');
    expect(css).toContain('overflow-wrap: break-word;');
    expect(css).not.toContain('white-space: nowrap;\n  }\n}\n\n.scrollbar-none');
    expect(panel).toContain('tactic-head');
    expect(panel).toContain('tactic-foot flex flex-wrap');
    expect(panel).toContain('tactic-cost shrink-0 whitespace-nowrap');
  });
});
