# Procedural Graphics Standard

## Direction
Procedural graphics are the default runtime world and effects system, while retaining the premium, grounded Roman visual direction: natural forms, believable materials, atmospheric lighting and strong silhouettes.

## Required runtime systems
- Generate terrain contours, paths, ground wear, foliage distribution, arena dressing, crowds, weather/atmosphere and city variation from deterministic seeds.
- Use reusable parametric architecture and prop kits for ordinary buildings, doors, columns, walls, stalls and interiors; authored landmark pieces may remain where they define the world.
- Generate combat feedback through procedural wounds/appearance states, dust, sand, sparks, blood effects where appropriate, impact particles, weapon trails and boss-only cinematic defeat effects.
- Character equipment, body evolution and damage appearance should be composed from modular meshes/material parameters wherever practical.
- Ensure visible procedural geometry agrees with navigation, hitboxes, interaction points and arena boundaries.

## Allowed authored assets
Signature gladiator/beast models, landmark architecture, title/key art, logos and audio may remain authored. Do not replace distinctive hero assets with generic primitives merely to satisfy this standard.

## Acceptance
Core city, Colosseum, duel and progression scenes must remain visually complete offline. Use deterministic seeds, mobile quality tiers, pooled effects, readable combat telegraphs and performance tests on low-end devices.

## Punchy sound and particle feedback

- Every core action needs an audible and visual response: attack/use, confirmed hit, heavy/critical hit, damage received, pickup/reward, interaction confirmation, objective completion and boss phase/defeat.
- Sound effects should be short, layered and game-specific: transient attack/click + tonal/body component + restrained tail. Reserve sub-bass, wide noise bursts and longer tails for genuinely heavy actions. Avoid clipping, repetitive ear fatigue and overlapping spam; use cooldowns/voice limits for repeated events.
- Generate effects procedurally or bundle original local effects. No runtime third-party sound downloads. Audio must respect mute, SFX volume, mobile audio-unlock rules and app background lifecycle.
- Use pooled, bounded particle emitters for hit sparks, dust, debris, elemental/growth effects, pickups and boss moments. Burst size/lifetime must scale with action intensity and device quality; avoid per-frame allocations.
- Reduced-motion / reduced-flash settings must suppress or simplify screen shake, flashes and dense particles without hiding gameplay information.
- Tie particles and sound to resolved gameplay events (confirmed hits, actual pickups, completed actions), not merely animation starts. No false hit confirmations.
- Acceptance: verify mute/volume, rapid-fire load, background/resume, low-quality mode, reduced motion, and no audio clipping or runaway particle allocation.
