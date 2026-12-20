/**
 * MESH-WIRING (Dec 11 2026) — registry for the mesh-wave GLBs.
 *
 * Source: sand-and-steel/mesh-wave-2026-12-11 (56 GLBs, original work,
 * commercial-safe, no attribution required). Wired here: 23 rigged keeper
 * figures (Idle + Gesture clips, signature prop embedded as a second skinned
 * mesh — the 23 separate static *Prop.glb files are therefore NOT shipped,
 * they would duplicate the embedded props) and 5 arena props, all
 * meshopt-optimized with gltf-transform (decoder contract: useGameGLTF).
 *
 * NOT wired: the 5 horse tiers. Their baked coat textures are washed pale
 * (T5 near-white; pre-existing in every pack — mesh-wave horses/REPORT.md).
 * They stay out of public/ until the coat is re-baked or Walter accepts the
 * in-engine de-pale material override recorded in HORSE_TIERS below.
 * Shipping them raw would also add 8,779,076 bytes against the payload pins.
 */

export interface KeeperModel {
  /** Keeper registry id (data/keepers.ts), or a tavern-server slug. */
  keeperId: string;
  buildingId: string;
  path: string;
  /** Interior component that places this figure today, if any. */
  placedIn?: string;
}

const keeper = (
  keeperId: string,
  buildingId: string,
  file: string,
  placedIn?: string,
): KeeperModel => ({ keeperId, buildingId, path: `/models/keepers/${file}`, placedIn });

export const KEEPER_MODELS: KeeperModel[] = [
  keeper('sextus_ferratus', 'smithing_forge', 'KeeperFerratus.glb', 'ForgeInterior'),
  keeper('salvia_coriaria', 'armor_workshop', 'KeeperSalvia.glb'),
  keeper('pasion_of_alexandria', 'general_store', 'KeeperPasion.glb'),
  keeper('gaius_norbanus_sura', 'merchant_house', 'KeeperSura.glb'),
  keeper('antiochis_of_pergamon', 'arena_medical_house', 'KeeperAntiochis.glb'),
  keeper('barates_of_palmyra', 'caravanserai', 'KeeperBarates.glb'),
  keeper('hanno_of_carthage', 'stable', 'KeeperHanno.glb'),
  keeper('decimus_rotarius', 'chariot_workshop', 'KeeperRotarius.glb'),
  keeper('aulus_galerius_rufus', 'gladiator_academy', 'KeeperRufus.glb', 'GladiatorAcademyInterior'),
  keeper('aelia_prisca', 'tavern', 'KeeperAelia.glb', 'TavernInterior'),
  keeper('dionysios_of_athens', 'records_house', 'KeeperDionysios.glb'),
  keeper('scribonia', 'bounty_hall', 'KeeperScribonia.glb', 'BountyHallInterior'),
  keeper('cornelius_felix', 'bounty_hall', 'KeeperCornelius.glb', 'BountyHallInterior'),
  keeper('postumia', 'shrine_temple', 'KeeperPostumia.glb'),
  keeper('quintus_caecilius_niger', 'colosseum', 'KeeperQuintus.glb', 'ColosseumInterior'),
  keeper('gnaeus_octavius_mappa', 'east_circus_arena', 'KeeperMappa.glb'),
  keeper('straton_of_corinth', 'bathhouse', 'KeeperStraton.glb', 'BathhouseInterior'),
  keeper('gaius_pontius', 'veteran_gladiator_hall', 'KeeperPontius.glb'),
  keeper('belibni_of_babylon', 'town_gate', 'KeeperBelibni.glb'),
  keeper('titus_aufidius', 'gladiator_barracks', 'KeeperAufidius.glb'),
  // Golden Palm servers — figures exist, no KEEPERS registry entry (by design).
  keeper('chloe_server', 'tavern', 'KeeperChloe.glb', 'TavernInterior'),
  keeper('flavia_server', 'tavern', 'KeeperFlavia.glb', 'TavernInterior'),
  keeper('myrrha_server', 'tavern', 'KeeperMyrrha.glb', 'TavernInterior'),
];

export function keeperModelPath(keeperId: string): string | undefined {
  return KEEPER_MODELS.find((m) => m.keeperId === keeperId)?.path;
}

export interface ArenaPropModel {
  id: string;
  path: string;
  /** Looping clip baked into the GLB, if any. */
  clip?: string;
  placedIn: string;
}

export const ARENA_PROP_MODELS: ArenaPropModel[] = [
  { id: 'weapon_rack', path: '/models/props/prp_weapon_rack.glb', placedIn: 'ForgeInterior' },
  { id: 'training_dummy', path: '/models/props/prp_training_dummy.glb', clip: 'dummy_sway', placedIn: 'GladiatorAcademyInterior' },
  { id: 'laurel_wreath_stand', path: '/models/props/prp_laurel_wreath_stand.glb', placedIn: 'BountyHallInterior + ColosseumInterior' },
  { id: 'brazier_arena_lit', path: '/models/props/prp_brazier_arena_lit.glb', clip: 'brazier_flame_flicker', placedIn: 'GladiatorAcademyInterior + ColosseumInterior' },
  { id: 'chariot_wheel_spare', path: '/models/props/prp_chariot_wheel_spare.glb', placedIn: 'ColosseumInterior' },
];

/**
 * KENNEY-CC0 (Dec 13 2026) — 7 curated Kenney props (CC0, verified in each
 * pack's License.txt; ledger: docs/license-ledger.md). Meshopt-optimized
 * with the pack colormap embedded (111,020 bytes total, inside the
 * assetPayload pins — no pin raise). Kenney units are ~0.5-1 m, so each
 * entry carries the metre scale its placements use; banner_red is a wall
 * hanging (origin at its lower edge), the rest are ground-origin.
 */
export interface KenneyPropModel {
  id: string;
  path: string;
  /** Source pack + model, for the license ledger trail. */
  source: string;
  defaultScale: number;
  placedIn: string;
}

export const KENNEY_PROP_MODELS: KenneyPropModel[] = [
  { id: 'kenney_banner_red', path: '/models/kenney/prp_kenney_banner_red.glb', source: 'Mini Dungeon banner', defaultScale: 2.2, placedIn: 'ColosseumInterior + BountyHallInterior' },
  { id: 'kenney_lantern_post', path: '/models/kenney/prp_kenney_lantern_post.glb', source: 'Fantasy Town Kit lantern', defaultScale: 1.4, placedIn: 'TavernInterior + BathhouseInterior' },
  { id: 'kenney_urn_round', path: '/models/kenney/prp_kenney_urn_round.glb', source: 'Graveyard Kit urn-round', defaultScale: 3, placedIn: 'ColosseumInterior' },
  { id: 'kenney_chalice', path: '/models/kenney/prp_kenney_chalice.glb', source: 'Graveyard Kit detail-chalice', defaultScale: 2.5, placedIn: 'BountyHallInterior' },
  { id: 'kenney_altar_stone', path: '/models/kenney/prp_kenney_altar_stone.glb', source: 'Graveyard Kit altar-stone', defaultScale: 1.6, placedIn: 'BountyHallInterior' },
  { id: 'kenney_obelisk', path: '/models/kenney/prp_kenney_obelisk.glb', source: 'Nature Kit statue_obelisk', defaultScale: 2.4, placedIn: 'ColosseumInterior + BathhouseInterior' },
  { id: 'kenney_bush', path: '/models/kenney/prp_kenney_bush.glb', source: 'Nature Kit plant_bushDetailed', defaultScale: 2, placedIn: 'TavernInterior + BathhouseInterior' },
];

/**
 * CC0-PACKS (Dec 13 2026) — 4 curated KayKit Dungeon Remastered 1.0 props
 * (CC0, verified in the pack LICENSE.txt and README; ledger:
 * docs/license-ledger.md). Meshopt-optimized, gradient atlas embedded as
 * 128px WebP (EXT_texture_webp), 40,268 bytes total — inside the
 * assetPayload pins after KENNEY-CC0, no pin raise. KayKit units are
 * metres: column/keg are ground-origin, torch_lit origin sits 0.395 m
 * above its base (placements lift it), sword_shield is centre-origin
 * wall decor.
 */
export const CC0_PROP_MODELS: KenneyPropModel[] = [
  { id: 'kaykit_column', path: '/models/cc0/prp_kaykit_column.glb', source: 'KayKit Dungeon Remastered column', defaultScale: 1.2, placedIn: 'ColosseumInterior' },
  { id: 'kaykit_torch_lit', path: '/models/cc0/prp_kaykit_torch_lit.glb', source: 'KayKit Dungeon Remastered torch_lit', defaultScale: 1.4, placedIn: 'BountyHallInterior' },
  { id: 'kaykit_keg', path: '/models/cc0/prp_kaykit_keg.glb', source: 'KayKit Dungeon Remastered keg', defaultScale: 0.55, placedIn: 'TavernInterior' },
  { id: 'kaykit_sword_shield', path: '/models/cc0/prp_kaykit_sword_shield.glb', source: 'KayKit Dungeon Remastered sword_shield', defaultScale: 0.9, placedIn: 'BountyHallInterior' },
];

/**
 * BLENDER-REFINE (Dec 13 2026) — 4 original hero props modelled in
 * Blender 5.2.3 (procedural geometry, flat materials, no textures;
 * ledger: docs/license-ledger.md). Meshopt-optimized, 53,348 bytes
 * total; ground-origin, metres, front faces -Z at rotationY 0.
 * Payload pins raised deliberately for this set (assetPayload.test.ts).
 */
export const BLENDER_PROP_MODELS: KenneyPropModel[] = [
  { id: 'blender_trophy_cup', path: '/models/props/prp_blender_trophy_cup.glb', source: 'Original Blender model (trophy cup on marble pedestal)', defaultScale: 1, placedIn: 'BountyHallInterior + ColosseumInterior' },
  { id: 'blender_shield_display', path: '/models/props/prp_blender_shield_display.glb', source: 'Original Blender model (bronze shield + crossed gladii stand)', defaultScale: 1, placedIn: 'ForgeInterior + GladiatorAcademyInterior' },
  { id: 'blender_banner_stand', path: '/models/props/prp_blender_banner_stand.glb', source: 'Original Blender model (legion banner stand)', defaultScale: 1, placedIn: 'ColosseumInterior + GladiatorAcademyInterior' },
  { id: 'blender_amphora_cluster', path: '/models/props/prp_blender_amphora_cluster.glb', source: 'Original Blender model (terracotta amphora cluster)', defaultScale: 1, placedIn: 'TavernInterior + BathhouseInterior' },
  // BLENDER-WAVE2 (Dec 18 2026): 4 more original Blender hero props.
  { id: 'blender_aquila_standard', path: '/models/props/prp_blender_aquila_standard.glb', source: 'Original Blender model (legion aquila eagle standard)', defaultScale: 1, placedIn: 'GladiatorAcademyInterior + BountyHallInterior' },
  { id: 'blender_helmet_display', path: '/models/props/prp_blender_helmet_display.glb', source: 'Original Blender model (gladiator galea helmet display)', defaultScale: 1, placedIn: 'ForgeInterior + GladiatorAcademyInterior' },
  { id: 'blender_coin_chest', path: '/models/props/prp_blender_coin_chest.glb', source: 'Original Blender model (prize coin chest)', defaultScale: 1, placedIn: 'BountyHallInterior + TavernInterior' },
  { id: 'blender_oil_lamp_stand', path: '/models/props/prp_blender_oil_lamp_stand.glb', source: 'Original Blender model (tripod oil-lamp stand)', defaultScale: 1, placedIn: 'BathhouseInterior + TavernInterior' },
  // BLENDER-WAVE3 (Dec 19 2026): 4 more original Blender models, first
  // textured set (procedural PIL albedo tiles embedded as WebP,
  // EXT_texture_webp) incl. a murmillo gladiator character figure.
  { id: 'blender_murmillo_figure', path: '/models/props/prp_blender_murmillo_figure.glb', source: 'Original Blender model (murmillo gladiator figure, painted scutum)', defaultScale: 1, placedIn: 'GladiatorAcademyInterior + ColosseumInterior' },
  { id: 'blender_palus_post', path: '/models/props/prp_blender_palus_post.glb', source: 'Original Blender model (straw training palus post)', defaultScale: 1, placedIn: 'GladiatorAcademyInterior' },
  { id: 'blender_arena_gate', path: '/models/props/prp_blender_arena_gate.glb', source: 'Original Blender model (portcullis arena gate)', defaultScale: 1, placedIn: 'ColosseumInterior' },
  { id: 'blender_lararium_shrine', path: '/models/props/prp_blender_lararium_shrine.glb', source: 'Original Blender model (marble lararium shrine)', defaultScale: 1, placedIn: 'BathhouseInterior + TavernInterior' },
];

/**
 * Horse tiers — FLAGGED, NOT WIRED. `wired: false` is load-bearing: the
 * pale-coat defect must be fixed (re-bake from the procedural materials, or
 * the de-pale override below applied in-engine) and Walter must make the
 * appearance call before any of these files enter public/. De-pale colours
 * are the render-proven blender-wave2 recipe (linear RGB, mane
 * 0.05/0.035/0.025, coat roughness 0.5, unlink the Coat/Mane baked textures and
 * the white KHR sheen).
 */
export const HORSE_TIERS = [
  { tier: 1, file: 'Tier1_FrailNag.glb', wired: false, defect: 'pale-coat-bake', depaleCoatLinear: [0.32, 0.3, 0.28] },
  { tier: 2, file: 'Tier2_LeanPlow.glb', wired: false, defect: 'pale-coat-bake', depaleCoatLinear: [0.36, 0.22, 0.12] },
  { tier: 3, file: 'Tier3_SoundCharger.glb', wired: false, defect: 'pale-coat-bake', depaleCoatLinear: [0.42, 0.24, 0.11] },
  { tier: 4, file: 'Tier4_WarStallion.glb', wired: false, defect: 'pale-coat-bake', depaleCoatLinear: [0.16, 0.09, 0.05] },
  { tier: 5, file: 'Tier5_JackedGOAT.glb', wired: false, defect: 'pale-coat-bake', depaleCoatLinear: [0.75, 0.72, 0.68] },
] as const;
