/**
 * Release scope of record — Walter ratified the Colosseum-only slice on
 * Dec 20, 2026 (superseding the Oct 20 unified Colosseum + Circus campaign
 * for this release; SHIP.md §1). Circus/chariot racing is DEFERRED, not
 * deleted: the race scene, workshop, teams and every saved racing record
 * stay in the repo and in players' saves, but this release must not sell
 * racing progression or start races it does not ship. One flag, read by
 * every racing surface, so re-opening racing later is one deliberate flip
 * plus its own validation — never a scatter of half-gates.
 */
export const COLOSSEUM_ONLY_RELEASE = true;

/** Racing entry and racing purchases are closed in this release. */
export const RACING_DEFERRED = COLOSSEUM_ONLY_RELEASE;

export const RACING_DEFERRED_HEADLINE = 'Circus racing is deferred in this release';

export const RACING_DEFERRED_COPY =
  'This release is the Colosseum career. Chariot racing, team purchases and workshop orders are closed for now — anything you already own or have recorded stays saved for when the Circus opens.';
