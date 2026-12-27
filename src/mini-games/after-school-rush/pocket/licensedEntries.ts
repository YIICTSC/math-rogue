import type { Entry } from '../catalog';
import { loc } from '../originals/model';
import { SPIRE_ENTRY, SPIRE_KEY } from './spire/spireEntry';

export const BREAKOUT_KEY='gym/pocket-breakout-v' as const;
export const HOLLOW_KEY='lab/pocket-hollow-seeker' as const;
export const HOLLOW_TRIAL_SCORE=12;
export const FLAPPY_KEY='roof/pocket-flappy-ball' as const;
export const WATERLINE_KEY='lab/pocket-waterline' as const;
export const PAWN_KEY='yard/pocket-pawn-path' as const;
export const FLAPPY_TRIAL_SEED=3;
export const WATERLINE_TRIAL_SEED=31;
export const PAWN_TRIAL_SEED=3;
export const CLOUD_KEY='yard/pocket-cloudgarden' as const;
export const ROOFTOP_KEY='roof/pocket-rooftop-rescue' as const;
export const CLOUD_TRIAL_SEED=31;
export const ROOFTOP_TRIAL_SEED=3;
export const MAZE_KEY='yard/pocket-maze-rider' as const;
export const JOINERY_KEY='lab/pocket-joinery' as const;
export const GREENHOUSE_KEY='lab/pocket-light-greenhouse' as const;
export const STARCROSS_KEY='roof/pocket-starcross' as const;
export const RALLY_KEY='yard/pocket-research-rally' as const;
export const MONTANA_KEY='lab/pocket-montana' as const;
export const POCKETCHI_KEY='yard/pocket-pocketchi' as const;
export const SKIING_KEY='gym/pocket-ardu-skiing' as const;
export const LOGIX_KEY='lab/pocket-logix' as const;
export const KNIGHT_KEY='lab/pocket-knight-move' as const;
export const HOCKEY_KEY='gym/pocket-reverse-mermaid-hockey' as const;
export const RING_KEY='lab/pocket-ring-puzzle' as const;
export const PACKER_KEY='lab/pocket-santa-packer' as const;
export const FLOOR_FALL_KEY='lab/pocket-floor-fall' as const;
export const STELLAR_KEY='roof/pocket-stellar-impact' as const;
export const INCHER_KEY='yard/pocket-incher' as const;
export const GO_HOME_SPECIMEN_KEY='lab/pocket-go-home-specimen-lab' as const;
export const TILES_MOSAIC_KEY='lab/pocket-tiles-mosaic' as const;
export const STAR_PEG_KEY='lab/pocket-star-peg-solitaire' as const;
export const DAZZLE_GLASSWIND_KEY='yard/pocket-dazzle-glasswind' as const;
export const JUMP_BOY_2_KEY='roof/pocket-jump-boy-2' as const;
export const TACKLE_BOX_KEY='yard/pocket-tackle-box' as const;
export const UNDERTOW_BEACON_KEY='lab/pocket-undertow-beacon' as const;
export const LAGUNITA_LAKESHORE_KEY='yard/pocket-lagunita-lakeshore' as const;
export const OCTET_NIGHT_KEY='yard/pocket-octet-night' as const;
export const ARDUDEMON_STARVAULT_KEY='lab/pocket-ardudemon-starvault' as const;
export const JELLIBOI_LANTERN_TIDE_KEY='yard/pocket-jelliboi-lantern-tide' as const;
export const BUCK_CLOCKWORK_KEY='yard/pocket-buck-clockwork' as const;
export const PIXELPORTAL_TIDAL_ARCHES_KEY='lab/pocket-pixelportal-tidal-arches' as const;
export const DOWNDRAFT_SHAFT_KEY='yard/pocket-downdraft-shaft' as const;
export const TROLLY_FISH_CURRENT_KEY='yard/pocket-trolly-fish-lantern-current' as const;
export const BANANA_ROCKER_BALANCE_KEY='lab/pocket-banana-rocker' as const;
export const ARDUBUGGY_LUNAR_RELAY_KEY='yard/pocket-ardubuggy-lunar-relay' as const;
export const MICROTD_GARDEN_LAB_KEY='lab/pocket-microtd-garden-lab' as const;
export const FANTASY_RAMPAGE_FOUR_LIGHTS_KEY='lab/pocket-fantasy-rampage' as const;
export const SIRENE_TIDE_LANTERN_KEY='yard/pocket-sirene-tide-lantern' as const;
export const ESCAPER_DROID_MIRROR_ARCHIVE_KEY='lab/pocket-escaper-droid-mirror-archive' as const;
export const FAST_AURORA_CIRCUIT_KEY='yard/pocket-fast-aurora-circuit' as const;
export const GERMAN_WHIST_LANTERN_LIBRARY_KEY='lab/pocket-german-whist-lantern-library' as const;

export const CATACOMB_ARCHIVE_KEY='lab/pocket-catacomb-archive' as const;
export const RIFT_GLOWLANE_KEY='lab/pocket-rift-glowlane' as const;
export const MYSTIC_BALLOON_CANOPY_LAB_KEY='lab/pocket-mystic-balloon-canopy-lab' as const;

export const POOP_PANIC_PUDDLE_PARK_KEY='yard/pocket-poop-panic-puddle-park' as const;

export const FARKLE_KEY='lab/pocket-farkle-classroom-dice' as const;
export const HASHI_STAR_WATERWAY_KEY='lab/pocket-hashi-star-waterway' as const;
export const STARLAMP_BEAT_KEY='lab/pocket-starlamp-beat-lab' as const;

export const SHADOW_BREEZE_MAIL_KEY='yard/pocket-shadow-breeze-mail' as const;
export const SPARK_CHIME_KEY='lab/pocket-spark-chime-school' as const;
export const BANGI_STAR_SEEDS_KEY='lab/pocket-bangi-star-seeds' as const;

export const SATELLITE_RELAY_KEY='lab/pocket-satellite-relay' as const;

export const RAIN_GARDEN_RELAY_KEY='yard/pocket-rain-garden-relay' as const;
export const LITTLE_ROOK_STUDIO_KEY='lab/pocket-little-rook-studio' as const;

export const LETTERPRESS_PATHS_KEY='yard/pocket-letterpress-paths' as const;

export const CLOCKWORK_ARC_LAB_KEY='yard/pocket-clockwork-arc-lab' as const;
export const KLONDIKE_WORKSHOP_KEY='lab/pocket-klondike-workshop' as const;

export const SNOWLINE_REPAIR_CART_KEY='yard/pocket-snowline-repair-cart' as const;
export const LIBRARY_BOOK_RELAY_KEY='lab/pocket-library-book-relay' as const;

export const MOONLIGHT_MINI_PUTT_KEY='gym/pocket-moonlight-mini-putt' as const;

export const WINDWARD_RING_FLIGHT_KEY='yard/pocket-windward-ring-flight' as const;
export const SUNBEAM_SUMS_KEY='lab/pocket-sunbeam-sums' as const;

export const PHASE_RAIL_WORKSHOP_KEY='yard/pocket-phase-rail-workshop' as const;
export const STARLIGHT_MEMORY_POST_KEY='lab/pocket-starlight-memory-post' as const;
export const DAWN_GEAR_COURIER_KEY='yard/pocket-dawn-gear-courier' as const;

export const PRISM_SEAL_BENCH_KEY='lab/pocket-prism-seal-bench' as const;
export const LANTERN_CIRCUIT_COURIER_KEY='yard/pocket-lantern-circuit-courier' as const;
export const CANAL_COLORWORKS_KEY='lab/pocket-canal-colorworks' as const;
export const TAILWIND_HANDOFF_KEY='lab/pocket-tailwind-handoff-lab' as const;
export const ACORN_LOOP_KEY='yard/pocket-acorn-loop-catcher' as const;
export const ORBIT_LEDGER_KEY='lab/pocket-orbit-ledger' as const;
export const FROSTGLASS_TWIN_DOCK_KEY='lab/pocket-frostglass-twin-dock' as const;
export const OBSERVATORY_LENS_MATCH_KEY='roof/pocket-observatory-lens-match' as const;

export const SHADOW_PRESS_KEY='lab/pocket-komorebi-shadow-press' as const;
export const RIBBON_DUET_KEY='gym/pocket-ribbon-duet' as const;

export const STARLIT_PARCEL_KEY='yard/pocket-starlit-parcel-deck' as const;
export const QUIET_MOON_LANDING_KEY='yard/pocket-quiet-moon-landing' as const;
export const KITTEN_BALLOON_RELAY_KEY='gym/pocket-kitten-balloon-relay' as const;
export const STAR_NUMBER_GRID_KEY='lab/pocket-star-number-grid' as const;
export const FORKLINE_RALLY_KEY='yard/pocket-forkline-rally' as const;
export const PRISM_IMPRINT_HALL_KEY='yard/pocket-prism-imprint-hall' as const;
export const DUSK_AVIARY_GUIDE_KEY='yard/pocket-dusk-aviary-guide' as const;
export const TESSERAE_KEY='lab/pocket-sunset-tesserae-box' as const;
export const LIVEWIRE_LANTERN_KEY='yard/pocket-livewire-lantern' as const;
export const EBBTIDE_LOCK_SURVEY_KEY='yard/pocket-ebbtide-lock-survey' as const;
export const SPLIT_FOOTWORK_KEY='gym/pocket-split-footwork' as const;
export const AUTOMATON_POSTCARD_KEY='lab/pocket-automaton-postcard-slide' as const;
export const MIST_CANOPY_LAB_KEY='yard/pocket-mist-canopy-lab' as const;
export const FOLD_ATLAS_CIRCUIT_KEY='yard/pocket-fold-atlas-circuit' as const;
export const SUNPATCH_NAP_NOOK_KEY='yard/pocket-sunpatch-nap-nook' as const;
export const MARKET_TRIO_CONVEYOR_KEY='lab/pocket-market-trio-conveyor' as const;
export const WARP_SHUTTLE_SPRINT_KEY='yard/pocket-warp-shuttle-sprint' as const;
export const MOSSLIGHT_BREATH_SURVEY_KEY="yard/pocket-mosslight-breath-survey" as const;
export const SUNBEAM_CROSSING_GUIDE_KEY="yard/pocket-sunbeam-crossing-guide" as const;
export const KANA_TRAIL_TICKETS_KEY="lab/pocket-kana-trail-tickets" as const;
export const WINDOWLIGHT_PHOTO_RUN_KEY="yard/pocket-windowlight-photo-run" as const;
export const RIDGE_ROPE_PARTNERS_KEY="yard/pocket-ridge-rope-partners" as const;
export const ARCANE_PANEL_BOWL_KEY="gym/pocket-arcane-panel-bowl" as const;
export const ARROW_LIFT_COURIER_KEY="lab/pocket-arrow-lift-courier" as const;
export const POLARIS_COIL_FERRY_KEY="yard/pocket-polaris-coil-ferry" as const;
export const MOONSHADE_CLEARANCE_HALL_KEY="yard/pocket-moonshade-clearance-hall" as const;
export const STARHOUSE_LIFT_KEEPER_KEY="yard/pocket-starhouse-lift-keeper" as const;
export const GLAZE_STAMP_GUILD_KEY="lab/pocket-glaze-stamp-guild" as const;
export const ECHO_DIAL_RECEIVER_KEY="yard/pocket-echo-dial-receiver" as const;
export const SALTWIND_BARTER_PORTS_KEY="yard/pocket-saltwind-barter-ports" as const;
export const SPECIMEN_SCALE_BENCH_KEY="yard/pocket-specimen-scale-bench" as const;
export const SUNBEAM_MARBLE_WORKS_KEY="lab/pocket-sunbeam-marble-works" as const;
export const CHALK_DRIFT_RELAY_KEY="yard/pocket-chalk-drift-relay" as const;
export const COMPASS_TURN_OBSERVATORY_KEY="yard/pocket-compass-turn-observatory" as const;
export const STAR_LANTERN_ESCORT_KEY="yard/pocket-star-lantern-escort" as const;
export const THERMAL_SPECIMEN_TRAIL_KEY="lab/pocket-thermal-specimen-trail" as const;
export const PAPERWING_FORMATION_KEY="yard/pocket-paperwing-formation" as const;
export const ICICLE_TRAY_KEEPER_KEY="yard/pocket-icicle-tray-keeper" as const;
export const CAMPUS_CART_SURVEY_KEY="yard/pocket-campus-cart-survey" as const;
export const CONSTELLATION_JUNCTION_KEY="lab/pocket-constellation-junction" as const;
export const PULSE_RAIL_OBSERVATORY_KEY="yard/pocket-pulse-rail-observatory" as const;
export const TRAIT_SORTING_DESK_KEY="lab/pocket-trait-sorting-desk" as const;
export const BEATSTAMP_WORKSHOP_KEY="yard/pocket-beatstamp-workshop" as const;
export const SHADOW_WINDOW_SURVEY_KEY="lab/pocket-shadow-window-survey" as const;
export const WATER_STOP_HATCHES_KEY="yard/pocket-water-stop-hatches" as const;
export const WHITE_STAIR_MODEL_ROOM_KEY="yard/pocket-white-stair-model-room" as const;
export const REFLECTION_CLUB_RELAY_KEY="gym/pocket-reflection-club-relay" as const;
export const CLIMATE_TRAY_LAB_KEY="yard/pocket-climate-tray-lab" as const;
export const ART_SUPPLY_LOT_KEY="lab/pocket-art-supply-lot" as const;
export const WASHI_CREASE_COURIER_KEY="lab/pocket-washi-crease-courier" as const;
export const FAN_DOOR_CONSERVATORY_KEY="lab/pocket-fan-door-conservatory" as const;
export const CLOUD_HEIGHT_CONTROL_KEY="lab/pocket-cloud-height-control" as const;
export const GREENHOUSE_SWITCH_CARTS_KEY="yard/pocket-greenhouse-switch-carts" as const;
export const SKYBRIDGE_SORT_SPRINT_KEY="yard/pocket-skybridge-sort-sprint" as const;
export const WORD_SPECIMENS_KEY="lab/pocket-word-specimens" as const;
export const KOMOREBI_CLINIC_KEY="yard/pocket-komorebi-clinic" as const;
export const GEAR_RESCUE_KEY="yard/pocket-gear-rescue" as const;
export const WINDTUNNEL_WEATHER_COURIER_KEY="yard/pocket-windtunnel-weather-courier" as const;
export const WALL_GLOW_SKATING_KEY="gym/pocket-wall-glow-skating" as const;
export const DISPLAY_SHELF_KEY="lab/pocket-display-shelf" as const;
export const WATERLAB_PULSE_LINE_KEY="lab/pocket-waterlab-pulse-line" as const;
export const MICROCHECKERS_CROWN_PATH_KEY="lab/pocket-microcheckers-crown-path" as const;
export const SINGLE_ENNEAD_STARCARD_KEY="yard/pocket-single-ennead-starcard" as const;
export const LOVE_RUSH_HEART_COURIER_KEY="yard/pocket-love-rush-heart-courier" as const;
export const CYBER_SYMBOL_GRID_KEY="lab/pocket-cyber-symbol-grid" as const;
export const TRES_NUMBER_TILE_MERGE_KEY="lab/pocket-tres-number-tile-merge" as const;
export const OBS_PULSE_REVERSAL_KEY="yard/pocket-obs-pulse-reversal" as const;
export const BRIDGE_BUILDER_SKYWAY_KEY="yard/pocket-bridge-builder-skyway" as const;
export const KEYKAT_IT_UPTIME_DESK_KEY="yard/pocket-keykat-it-uptime-desk" as const;
export const LANTERN_BRACKET_KEY='lab/pocket-lantern-bracket-lab' as const;
export const WORD_WINDOW_KEY='lab/pocket-word-window-archive' as const;
export const CLOUD_NOTE_KEY='yard/pocket-cloud-notebook' as const;

export const LEWORD_VOCABULARY_KEY="lab/pocket-leword-vocabulary" as const;
export const TICTAC_CURLY_STAR_LINES_KEY="lab/pocket-tictaccurly-star-lines" as const;
export const BOUNCE_GRAVITY_OBSERVATORY_KEY="yard/pocket-bounce-gravity-observatory" as const;
export const CRATE_TERRACE_WORKSHOP_KEY="lab/pocket-crate-terrace-workshop" as const;
export const PIPES_STARLIGHT_CONDUIT_KEY="lab/pocket-pipes-starlight-conduit" as const;
export const LIFT_PULSE_RELAY_KEY="gym/pocket-lift-pulse-relay" as const;
export const NIGHTLIGHT_INSPECTION_KEY="lab/pocket-nightlight-inspection" as const;
export const CRYSTAL_DRIFT_KEY="lab/pocket-crystal-drift" as const;
export const PRISM_BALL_LAB_KEY="lab/pocket-prism-ball-lab" as const;
export const NEWBLOCKS_ATELIER_ROWS_KEY="lab/pocket-newblocks-atelier-rows" as const;
export const SEED_TRAIN_OBSERVATORY_KEY="yard/pocket-seed-train-observatory" as const;
export const KEYWAY_ARCHIVE_KEY="lab/pocket-keyway-archive" as const;
export const DEWDROP_COLONY_KEY="yard/pocket-dewdrop-colony" as const;
export const MICROCITY_CAMPUS_GRID_KEY="lab/pocket-microcity-campus-grid" as const;
export const LANTERN_SHELTER_KEY="yard/pocket-lantern-shelter" as const;
export const SEED_BOUNCE_RESCUE_KEY="lab/pocket-seed-bounce-rescue" as const;
export const JUMPING_JACK_WINDGATE_KEY="roof/pocket-jumping-jack-windgate" as const;
export const PRISM_CARGO_PATH_KEY="lab/pocket-prism-cargo-path" as const;
export const SKY_HARVEST_KEY="yard/pocket-sky-harvest" as const;
export const TRI_FORM_RELAY_KEY="yard/pocket-tri-form-relay" as const;
export const BANANA_REAPER_ORCHARD_BELL_KEY="yard/pocket-banana-reaper-orchard-bell" as const;
export const RADICAL_GEAR_WORKSHOP_KEY="yard/pocket-radical-gear-workshop" as const;
export const ALIGNMENT_TWINSTONE_KEY="lab/pocket-alignment-twinstone" as const;
export const SHAPE_ROTATION_ATELIER_KEY="lab/pocket-shape-rotation-atelier" as const;
export const STAR_SIGIL_ATELIER_KEY="lab/pocket-star-sigil-atelier" as const;
export const SIZE_MATTERS_AREA_STUDIO_KEY="lab/pocket-size-matters-area-studio" as const;
export const OBSERVATORY_BALLOON_KEY="roof/pocket-observatory-balloon" as const;
export const PANFISH_OBSERVATION_TANK_KEY="lab/pocket-panfish-observation-tank" as const;
export const ELASTIC_WHEEL_LAB_KEY="yard/pocket-elastic-wheel-lab" as const;
export const ROTARY_ANCHOR_ASCENT_KEY="roof/pocket-pin-climb-rotary-anchor" as const;
export const DOT_COUNT_MOSAIC_KEY="lab/pocket-dot-count-mosaic" as const;
export const SWING_CLOUD_RELAY_KEY="roof/pocket-swing-cloud-relay" as const;
export const KLEIN_CORRIDOR_TRAIL_KEY="yard/pocket-klein-corridor-trail" as const;
export const TIMED_SIGNAL_JUNCTION_KEY="lab/pocket-timed-signal-junction" as const;
export const KNIGHT_CARAVAN_CROSSING_KEY="lab/pocket-knight-caravan-crossing" as const;
export const SYMMETRY_RING_WORKSHOP_KEY="lab/pocket-symmetry-ring-workshop" as const;
export const DIVIDING_POND_LAB_KEY="lab/pocket-dividing-pond-lab" as const;
export const FIVE_PATH_BLOCKADE_KEY="yard/pocket-five-path-blockade" as const;
export const STAIR_CARRY_WORKSHOP_KEY="lab/pocket-stair-carry-workshop" as const;
export const WIND_SWAY_TOWER_LAB_KEY="yard/pocket-wind-sway-tower-lab" as const;
export const BIT_SIGNAL_SURVEY_KEY="yard/pocket-bit-signal-survey" as const;
export const DICE_STACK_ARCHIVE_KEY="lab/pocket-dice-stack-archive" as const;
export const SPECIMEN_HOIST_WORKSHOP_KEY="yard/pocket-specimen-hoist-workshop" as const;
export const STAR_ASSEMBLY_SURVEY_KEY="yard/pocket-star-assembly-survey" as const;
export const SOIL_LINK_SURVEY_KEY="lab/pocket-soil-link-survey" as const;
export const RESTORING_FLOOR_COURIER_KEY="yard/pocket-restoring-floor-courier" as const;
export const FOLIAGE_OBSERVATION_ALBUM_KEY="yard/pocket-foliage-observation-album" as const;
export const TROLLEY_BRAKE_TRIAL_KEY="yard/pocket-trolley-brake-trial" as const;
export const STACK_LEAP_RELAY_KEY="yard/pocket-stack-leap-relay" as const;
export const HIDDEN_GLIMMER_SURVEY_KEY="lab/pocket-hidden-glimmer-survey" as const;
export const QUICK_BUZZ_QUIZ_MEET_KEY="lab/pocket-quick-buzz-quiz-meet" as const;
export const FORKED_FIELD_NOTEBOOK_KEY="lab/pocket-forked-field-notebook" as const;
export const AIR_TAG_RELAY_KEY="gym/pocket-air-tag-relay" as const;
export const WALL_LATCH_SURVEY_KEY="yard/pocket-wall-latch-survey" as const;
export const TWO_STAGE_LAB_CONTEST_KEY="lab/pocket-two-stage-lab-contest" as const;
export const PERIMETER_ENVELOPE_ARCHIVE_KEY="lab/pocket-perimeter-envelope-archive" as const;
export const INSTRUCTION_SORTING_DESK_KEY="lab/pocket-instruction-sorting-desk" as const;
export const DRIFTING_FOOTBRIDGE_RELAY_KEY="yard/pocket-drifting-footbridge-relay" as const;
export const REOPENING_CORRIDOR_SURVEY_KEY="lab/pocket-reopening-corridor-survey" as const;
export const MISFILED_SPECIMEN_RECOVERY_KEY="yard/pocket-misfiled-specimen-recovery" as const;
export const THREE_LINE_MARKER_COURT_KEY="lab/pocket-three-line-marker-court" as const;
export const FALLING_TWIN_CLUSTER_LAB_KEY="lab/pocket-falling-twin-cluster-lab" as const;
export const LINKED_NOTCH_RECORD_RACE_KEY="lab/pocket-linked-notch-record-race" as const;
export const HIDDEN_SHAPE_MATCH_KEY="lab/pocket-hidden-shape-match" as const;
const WAVE_KEYS=[BREAKOUT_KEY,HOLLOW_KEY,FLAPPY_KEY,WATERLINE_KEY,PAWN_KEY,CLOUD_KEY,ROOFTOP_KEY,MAZE_KEY,JOINERY_KEY,GREENHOUSE_KEY,STARCROSS_KEY,RALLY_KEY,MONTANA_KEY,POCKETCHI_KEY,SKIING_KEY,LOGIX_KEY,KNIGHT_KEY,HOCKEY_KEY,RING_KEY,PACKER_KEY,FLOOR_FALL_KEY,STELLAR_KEY,INCHER_KEY,GO_HOME_SPECIMEN_KEY,TILES_MOSAIC_KEY,STAR_PEG_KEY,DAZZLE_GLASSWIND_KEY,JUMP_BOY_2_KEY,TACKLE_BOX_KEY,UNDERTOW_BEACON_KEY,LAGUNITA_LAKESHORE_KEY,OCTET_NIGHT_KEY,ARDUDEMON_STARVAULT_KEY,JELLIBOI_LANTERN_TIDE_KEY,BUCK_CLOCKWORK_KEY,PIXELPORTAL_TIDAL_ARCHES_KEY,DOWNDRAFT_SHAFT_KEY,TROLLY_FISH_CURRENT_KEY,BANANA_ROCKER_BALANCE_KEY,ARDUBUGGY_LUNAR_RELAY_KEY,MICROTD_GARDEN_LAB_KEY,FANTASY_RAMPAGE_FOUR_LIGHTS_KEY,ESCAPER_DROID_MIRROR_ARCHIVE_KEY,FAST_AURORA_CIRCUIT_KEY,SIRENE_TIDE_LANTERN_KEY,GERMAN_WHIST_LANTERN_LIBRARY_KEY,MYSTIC_BALLOON_CANOPY_LAB_KEY,RIFT_GLOWLANE_KEY,POOP_PANIC_PUDDLE_PARK_KEY,FARKLE_KEY,CATACOMB_ARCHIVE_KEY,HASHI_STAR_WATERWAY_KEY,STARLAMP_BEAT_KEY,SHADOW_BREEZE_MAIL_KEY,SPARK_CHIME_KEY,BANGI_STAR_SEEDS_KEY,SATELLITE_RELAY_KEY,RAIN_GARDEN_RELAY_KEY,LITTLE_ROOK_STUDIO_KEY,LETTERPRESS_PATHS_KEY,CLOCKWORK_ARC_LAB_KEY,KLONDIKE_WORKSHOP_KEY,SNOWLINE_REPAIR_CART_KEY,LIBRARY_BOOK_RELAY_KEY,MOONLIGHT_MINI_PUTT_KEY,WINDWARD_RING_FLIGHT_KEY,SUNBEAM_SUMS_KEY,PHASE_RAIL_WORKSHOP_KEY,STARLIGHT_MEMORY_POST_KEY,DAWN_GEAR_COURIER_KEY,PRISM_SEAL_BENCH_KEY,LANTERN_CIRCUIT_COURIER_KEY,CANAL_COLORWORKS_KEY,OBSERVATORY_LENS_MATCH_KEY,TAILWIND_HANDOFF_KEY,FROSTGLASS_TWIN_DOCK_KEY,ORBIT_LEDGER_KEY,ACORN_LOOP_KEY,RIBBON_DUET_KEY,SHADOW_PRESS_KEY,CLOUD_NOTE_KEY,WORD_WINDOW_KEY,LANTERN_BRACKET_KEY,STARLIT_PARCEL_KEY,QUIET_MOON_LANDING_KEY,KITTEN_BALLOON_RELAY_KEY,STAR_NUMBER_GRID_KEY,FORKLINE_RALLY_KEY,PRISM_IMPRINT_HALL_KEY,DUSK_AVIARY_GUIDE_KEY,TESSERAE_KEY,LIVEWIRE_LANTERN_KEY,EBBTIDE_LOCK_SURVEY_KEY,SPLIT_FOOTWORK_KEY,AUTOMATON_POSTCARD_KEY,MIST_CANOPY_LAB_KEY,FOLD_ATLAS_CIRCUIT_KEY,SUNPATCH_NAP_NOOK_KEY,MARKET_TRIO_CONVEYOR_KEY,WARP_SHUTTLE_SPRINT_KEY,MOSSLIGHT_BREATH_SURVEY_KEY,SUNBEAM_CROSSING_GUIDE_KEY,KANA_TRAIL_TICKETS_KEY,WINDOWLIGHT_PHOTO_RUN_KEY,RIDGE_ROPE_PARTNERS_KEY,ARCANE_PANEL_BOWL_KEY,ARROW_LIFT_COURIER_KEY,POLARIS_COIL_FERRY_KEY,MOONSHADE_CLEARANCE_HALL_KEY,STARHOUSE_LIFT_KEEPER_KEY,GLAZE_STAMP_GUILD_KEY,ECHO_DIAL_RECEIVER_KEY,SALTWIND_BARTER_PORTS_KEY,SPECIMEN_SCALE_BENCH_KEY,SUNBEAM_MARBLE_WORKS_KEY,CHALK_DRIFT_RELAY_KEY,COMPASS_TURN_OBSERVATORY_KEY,STAR_LANTERN_ESCORT_KEY,THERMAL_SPECIMEN_TRAIL_KEY,PAPERWING_FORMATION_KEY,ICICLE_TRAY_KEEPER_KEY,CAMPUS_CART_SURVEY_KEY,CONSTELLATION_JUNCTION_KEY,PULSE_RAIL_OBSERVATORY_KEY,TRAIT_SORTING_DESK_KEY,BEATSTAMP_WORKSHOP_KEY,SHADOW_WINDOW_SURVEY_KEY,WATER_STOP_HATCHES_KEY,WHITE_STAIR_MODEL_ROOM_KEY,REFLECTION_CLUB_RELAY_KEY,CLIMATE_TRAY_LAB_KEY,ART_SUPPLY_LOT_KEY,WASHI_CREASE_COURIER_KEY,FAN_DOOR_CONSERVATORY_KEY,CLOUD_HEIGHT_CONTROL_KEY,GREENHOUSE_SWITCH_CARTS_KEY,SKYBRIDGE_SORT_SPRINT_KEY,WORD_SPECIMENS_KEY,KOMOREBI_CLINIC_KEY,GEAR_RESCUE_KEY,WINDTUNNEL_WEATHER_COURIER_KEY,WALL_GLOW_SKATING_KEY,DISPLAY_SHELF_KEY,WATERLAB_PULSE_LINE_KEY,MICROCHECKERS_CROWN_PATH_KEY,SINGLE_ENNEAD_STARCARD_KEY,LOVE_RUSH_HEART_COURIER_KEY,CYBER_SYMBOL_GRID_KEY,TRES_NUMBER_TILE_MERGE_KEY,OBS_PULSE_REVERSAL_KEY,BRIDGE_BUILDER_SKYWAY_KEY,KEYKAT_IT_UPTIME_DESK_KEY,LEWORD_VOCABULARY_KEY,TICTAC_CURLY_STAR_LINES_KEY,BOUNCE_GRAVITY_OBSERVATORY_KEY,CRATE_TERRACE_WORKSHOP_KEY,PIPES_STARLIGHT_CONDUIT_KEY,LIFT_PULSE_RELAY_KEY,NIGHTLIGHT_INSPECTION_KEY,CRYSTAL_DRIFT_KEY,PRISM_BALL_LAB_KEY,NEWBLOCKS_ATELIER_ROWS_KEY,SEED_TRAIN_OBSERVATORY_KEY,KEYWAY_ARCHIVE_KEY,DEWDROP_COLONY_KEY,MICROCITY_CAMPUS_GRID_KEY,LANTERN_SHELTER_KEY,SEED_BOUNCE_RESCUE_KEY,JUMPING_JACK_WINDGATE_KEY,PRISM_CARGO_PATH_KEY,SKY_HARVEST_KEY,TRI_FORM_RELAY_KEY,BANANA_REAPER_ORCHARD_BELL_KEY,RADICAL_GEAR_WORKSHOP_KEY,ALIGNMENT_TWINSTONE_KEY,SHAPE_ROTATION_ATELIER_KEY,STAR_SIGIL_ATELIER_KEY,SIZE_MATTERS_AREA_STUDIO_KEY,OBSERVATORY_BALLOON_KEY,PANFISH_OBSERVATION_TANK_KEY,ELASTIC_WHEEL_LAB_KEY,ROTARY_ANCHOR_ASCENT_KEY,DOT_COUNT_MOSAIC_KEY,SWING_CLOUD_RELAY_KEY,KLEIN_CORRIDOR_TRAIL_KEY,TIMED_SIGNAL_JUNCTION_KEY,KNIGHT_CARAVAN_CROSSING_KEY,SYMMETRY_RING_WORKSHOP_KEY,DIVIDING_POND_LAB_KEY,FIVE_PATH_BLOCKADE_KEY,STAIR_CARRY_WORKSHOP_KEY,WIND_SWAY_TOWER_LAB_KEY,BIT_SIGNAL_SURVEY_KEY,DICE_STACK_ARCHIVE_KEY,SPECIMEN_HOIST_WORKSHOP_KEY,STAR_ASSEMBLY_SURVEY_KEY,SOIL_LINK_SURVEY_KEY,RESTORING_FLOOR_COURIER_KEY,FOLIAGE_OBSERVATION_ALBUM_KEY,TROLLEY_BRAKE_TRIAL_KEY,STACK_LEAP_RELAY_KEY,HIDDEN_GLIMMER_SURVEY_KEY,QUICK_BUZZ_QUIZ_MEET_KEY,FORKED_FIELD_NOTEBOOK_KEY,AIR_TAG_RELAY_KEY,WALL_LATCH_SURVEY_KEY,TWO_STAGE_LAB_CONTEST_KEY,PERIMETER_ENVELOPE_ARCHIVE_KEY,INSTRUCTION_SORTING_DESK_KEY,DRIFTING_FOOTBRIDGE_RELAY_KEY,REOPENING_CORRIDOR_SURVEY_KEY,MISFILED_SPECIMEN_RECOVERY_KEY,THREE_LINE_MARKER_COURT_KEY,FALLING_TWIN_CLUSTER_LAB_KEY,LINKED_NOTCH_RECORD_RACE_KEY,HIDDEN_SHAPE_MATCH_KEY] as const;
export type WavePocketKey=typeof WAVE_KEYS[number];
export type LicensedPocketKey=typeof SPIRE_KEY|WavePocketKey;
export const LICENSED_POCKET_ENTRIES:readonly Entry[]=[
 SPIRE_ENTRY,
 {key:BREAKOUT_KEY,chapter:6,game:{id:'pocket-breakout-v',
  title:loc('魔法科のクリスタルラリー','Crystal Rally','まほうかの クリスタルラリー'),
  cue:loc('上下でラケットを動かし、ブロックを1個こわそう！','Move the racket up and down. Break one block!','うえ・したで うごかし、ブロックを1こ こわそう！'),
  genre:'motion',icon:'crystal',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:HOLLOW_KEY,chapter:5,game:{id:'pocket-hollow-seeker',
  title:loc('放課後の標本回廊','After-school Specimen Hollow','ほうかごの ひょうほんかいろう'),
  cue:loc('12点を取り、くぼみで最初の閉鎖をしのげ！','Reach 12 points and shelter through the first collapse!','12てんを とり、くぼみで さいしょの とじこみを しのごう！'),
  genre:'motion',icon:'books',seconds:32,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FLAPPY_KEY,chapter:8,game:{id:'pocket-flappy-ball',
  title:loc('魔法科の風渡り','Spellwing Courier','まほうかの かぜわたり'),
  cue:loc('A・B・上下で羽ばたき、門を1つくぐろう！','Flap with A, B, Up or Down and clear one gate!','A・B・うえ・したで はばたき、もんを1つ くぐろう！'),
  genre:'motion',icon:'wind',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WATERLINE_KEY,chapter:5,game:{id:'pocket-waterline',
  title:loc('学ロ水路','Waterline','がくロ すいろ'),
  cue:loc('Aを離すと管が回る。水路を全部つなごう！','Release A to turn a pipe. Link every pipe!','Aを はなすと くだが まわる。すいろを ぜんぶ つなごう！'),
  genre:'logic',icon:'wind',seconds:34,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PAWN_KEY,chapter:3,game:{id:'pocket-pawn-path',
  title:loc('学園・灯旗の小径','Academy Lantern Paths','がくえん・とうきの こみち'),
  cue:loc('Aで出発。崩れる床を見極め、旗を3つ灯そう！','Press A to start. Mind the fragile floor and light all three flags!','Aで しゅっぱつ。くずれる ゆかに きをつけ、はたを3つ ともそう！'),
  genre:'logic',icon:'target',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CLOUD_KEY,chapter:3,game:{id:'pocket-cloudgarden',
  title:loc('学ロ雨雲庭園','Cloud Garden','がくロ あまぐも ていえん'),
  cue:loc('十字キーで移動。Bで雨を降らせて、芽を1つ出そう！','Move with the D-pad. Make rain with B, then grow one seedling!','じゅうじキーで いどう。Bで あめを ふらせて、めを1つ だそう！'),
  genre:'logic',icon:'wind',seconds:28,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ROOFTOP_KEY,chapter:8,game:{id:'pocket-rooftop-rescue',
  title:loc('魔法科・屋上救助隊','Magic Academy Rooftop Rescue','まほうか・おくじょう きゅうじょたい'),
  cue:loc('Aで出発。下でロープ、上で引き上げ。1人を右端まで運ぼう！','Press A to start. Lower and raise the rope, then deliver one resident to the rightmost roof!','Aで しゅっぱつ。したで ロープ、うえで ひきあげ。ひとりを みぎはしまで はこぼう！'),
  genre:'motion',icon:'target',seconds:34,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MAZE_KEY,chapter:3,game:{id:'pocket-maze-rider',
  title:loc('学園・一輪車の迷路','Academy Unicycle Maze','がくえん・いちりんしゃの めいろ'),
  cue:loc('Aで出発。階段と片道の門を使って、部品を5つ集めよう！','Press A to start. Use the stairs and one-way gates to collect all five parts!','Aで しゅっぱつ。かいだんと かたみちの もんで、ぶひんを5つ あつめよう！'),
  genre:'logic',icon:'target',seconds:38,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:JOINERY_KEY,chapter:5,game:{id:'pocket-joinery',
  title:loc('学ロ組木ラボ','Academy Joinery Lab','がくロ くみき ラボ'),
  cue:loc('Bでつまむ・置く。Aを押しながら右で回転し、木片を枠にはめよう！','Use B to pick up and place. Hold A and press Right to rotate the pieces into the frame!','Bで つまむ・おく。Aを おしながら みぎで まわし、きの かけらを わくに はめよう！'),
  genre:'logic',icon:'books',seconds:46,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:GREENHOUSE_KEY,chapter:5,game:{id:'pocket-light-greenhouse',
  title:loc('学園・光の温室','Academy Light Greenhouse','がくえん・ひかりの おんしつ'),
  cue:loc('Aで開始・鏡を回す。Bで光を出し、芽をすべて照らそう！','Press A to begin and turn mirrors. Press B to light every seedling!','Aで はじめて かがみを まわす。Bで ひかりを だし、めを ぜんぶ てらそう！'),
  genre:'logic',icon:'crystal',seconds:46,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STARCROSS_KEY,chapter:8,game:{id:'pocket-starcross',
  title:loc('学ロ星読みパズル','Academy Starcross','がくロ ほしよみ パズル'),
  cue:loc('数字を読み、Aで星を灯す。Bで×をつけ、星座を完成させよう！','Read the clues. A lights a tile, B marks X. Complete the constellation!','すうじを よみ、Aで ほしを ともす。Bで ×を つけ、せいざを つくろう！'),
  genre:'logic',icon:'gem',seconds:56,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RALLY_KEY,chapter:3,game:{id:'pocket-research-rally',
  title:loc('学園・試験車ラリー','Academy Research Rally','がくえん・しけんしゃ ラリー'),
  cue:loc('Aで発進・加速、左右で操舵、Bでブレーキ。ゲートを2つ通ろう！','A starts and accelerates, Left/Right steer, B brakes. Pass two gates!','Aで はっしん・かそく、ひだり・みぎで まがる。Bは ブレーキ。ゲートを2つ とおろう！'),
  genre:'motion',icon:'target',seconds:28,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}}, 
 {key:MONTANA_KEY,chapter:5,game:{id:'pocket-montana',
  title:loc('学園のカード文庫','Academy Card Library','がくえんの カードぶんこ'),
  cue:loc('Aで開始。入る場所を考えて、2・3・4のカードを戻そう！','Press A to start. Find the legal gaps and return the 2, 3 and 4!','Aで はじめよう。はいる ばしょを かんがえて、2・3・4の カードを もどそう！'),
  genre:'logic',icon:'books',seconds:40,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:POCKETCHI_KEY,chapter:3,game:{id:'pocket-pocketchi',
  title:loc('学ロ育成版','Learning Rogue Care Edition','がくロ いくせいばん'),
  cue:loc('Bで対戦。針が光るひし形に重なったら、AかBを押そう！','Press B to duel. When the pointer hits a bright diamond, press A or B!','Bで たいせん。ひかる ひしがたに あわせて、Aか Bを おそう！'),
  genre:'motion',icon:'gem',seconds:32,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SKIING_KEY,chapter:6,game:{id:'pocket-ardu-skiing',
  title:loc('雪原スラローム','Snowfield Slalom','せつげん スラローム'),
  cue:loc('Aで出発。左右に曲がり、3つの旗門のうち2つを通ろう！','Press A to start. Steer left or right to pass at least two of the three gates!','Aで しゅっぱつ。さゆうに まがって、3つの もんの うち2つを とおろう！'),
  genre:'motion',icon:'wind',seconds:30,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LOGIX_KEY,chapter:5,game:{id:'pocket-logix',
  title:loc('学ロ回路教室','Learning Rogue Circuit Lab','がくロ かいろきょうしつ'),
  cue:loc('Aを押しながら方向キーで配線。右端のメニューからテストしよう！','Hold A and a direction to wire, then use Test in the right-hand menu!','Aと じゅうじキーで せんを つなぐ。みぎはしの メニューで テストしよう！'),
  genre:'logic',icon:'crystal',seconds:46,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KNIGHT_KEY,chapter:5,game:{id:'pocket-knight-move',
  title:loc('学ロとび石道場','Learning Rogue Stepping-Stone Dojo','がくロ とびいし どうじょう'),
  cue:loc('左右でL字ジャンプの向きを変え、Bで早く着地。ひし形を2つ集めよう！','Steer the L-jump with Left or Right. Press B to land early and collect two diamonds!','さゆうで Lじジャンプの むきを かえ、Bで はやく おりる。ひしがたを2つ あつめよう！'),
  genre:'logic',icon:'gem',seconds:34,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:HOCKEY_KEY,chapter:6,game:{id:'pocket-reverse-mermaid-hockey',
  title:loc('学ロ・四隅リンク','Learning Rogue Four-Corner Rink','がくロ・よすみ リンク'),
  cue:loc('Bでサーブ。十字キーで移動し、パックを右の角に入れよう！','B serves. Move with the D-pad and send the puck into a right corner!','Bで サーブ。じゅうじキーで うごき、パックを みぎの かどへ！'),
  genre:'motion',icon:'target',seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RING_KEY,chapter:5,game:{id:'pocket-ring-puzzle',
  title:loc('学ロ 星明かりの窓','Learning Rogue Starlit Windows','がくロ ほしあかりの まど'),
  cue:loc('十字で列や行を選ぶ。Aを押しながら十字で回し、Bで完成図を見よう！','Choose a row or column. Hold A and press a direction to turn it; hold B to see the target.','じゅうじで れつ・ぎょうを えらぶ。Aを おしながら まわし、Bで みほんを みよう！'),
  genre:'logic',icon:'gem',seconds:35,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PACKER_KEY,chapter:5,game:{id:'pocket-santa-packer',
  title:loc('学ロ・星の配達便','Learning Rogue Starlight Cargo','がくロ・ほしの はいたつびん'),
  cue:loc('Aで荷物を選び、十字キーで移動してAで置く。そりをすき間なく埋めよう！','A picks up or packs a parcel; the D-pad moves it. Fill the whole sleigh!','Aで にもつを えらぶ。じゅうじキーで うごかし、Aで おいて そりを うめよう！'),
  genre:'logic',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FLOOR_FALL_KEY,chapter:5,game:{id:'pocket-floor-fall',
  title:loc('学ロ 灯りの地下水路','Learning Rogue Lamplit Cistern','がくロ あかりの ちかすいろ'),
  cue:loc('十字キーで一歩ずつ。崩れる床に気をつけ、灯りを2つともつけよう！','Tap the D-pad for each step. Mind the crumbling floor and light both lamps!','じゅうじキーで いっぽずつ。くずれる ゆかに きをつけ、あかりを 2つとも つけよう！'),
  genre:'logic',icon:'gem',seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STELLAR_KEY,chapter:8,game:{id:'pocket-stellar-impact',
  title:loc('学ロ・星時計の救命航路','Learning Rogue Starlight Rescue','がくロ・ほしどけいの きゅうめい こうろ'),
  cue:loc('十字キーで移動。Bのパルスで星を2つ救出し、Aの時間停止も使おう！','Steer with the D-pad. Rescue two stars with B pulses and use A to stop time!','じゅうじキーで いどう。Bで ほしを2つ たすけて、Aで じかんを とめよう！'),
  genre:'motion',icon:'wind',seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:INCHER_KEY,chapter:3,game:{id:'pocket-incher',
  title:loc('学ロ・ひとマス温室','Learning Rogue The Greenhouse','がくロ・ひとマス おんしつ'),
  cue:loc('十字キーで一歩ずつ。トゲと見回りをよけ、鍵を取って出口に行こう！','Step with the D-pad. Avoid thorns and patrols, collect the key, and reach the gate!','じゅうじキーで いっぽずつ。トゲと みまわりを よけ、かぎを とって でぐちへ！'),
  genre:'logic',icon:'gem',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:GO_HOME_SPECIMEN_KEY,chapter:5,game:{id:'pocket-go-home-specimen-lab',
  title:loc('学ロ 標本搬送ラボ','Learning Rogue Specimen Lab','がくロ ひょうほん はんそうラボ'),
  cue:loc('十字キーで3台をすべらせ、標本を全部届けよう！ Aで一手戻る、Bでやり直す。','Slide all three couriers into their docks. A undoes the last slide; B restarts.','じゅうじで 3だいを すべらせて、ひょうほんを ぜんぶ とどけよう！ Aで もどす、Bで やりなおす。'),
  genre:'logic',icon:'books',seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TILES_MOSAIC_KEY,chapter:5,game:{id:'pocket-tiles-mosaic',
  title:loc('学ロ・色ガラス工房','Learning Rogue Glass Workshop','がくロ・いろガラス こうぼう'),
  cue:loc('棚でA、十字キーで運んでもう一度A。縦と横の列をそろえよう！','A picks up glass, the D-pad moves it, and A stamps. Complete a row and a column!','たなで A。じゅうじキーで うごかし、Aで おく。たてと よこの れつを そろえよう！'),
  genre:'logic',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STAR_PEG_KEY,chapter:5,game:{id:'pocket-star-peg-solitaire',
  title:loc('学ロ 星灯の盤','Learning Rogue Star Lanterns','がくロ ほしのばん'),
  cue:loc('十字キーで移動。Aで星を選び、隣の星を飛び越えて中央に一つ残そう。Bで一手戻る。','Move with the D-pad, and use A to select and jump. Leave one star in the center. B undoes.','じゅうじで いどう。Aで ほしを えらんで とぶ。まんなかに ひとつ のこそう。Bで もどす。'),
  genre:'logic',icon:'gem',seconds:29,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DAZZLE_GLASSWIND_KEY,chapter:3,game:{id:'pocket-dazzle-glasswind',
  title:loc('学ロ 風渡り回廊','Learning Rogue Glasswind','がくロ かぜわたり かいろう'),
  cue:loc('左右で走り、A長押しで谷を跳び越えよう。鍵を集めて、地面から出口へ！','Run left or right and hold A to leap across the gap. Find the key and reach the exit on the ground!','ひだり・みぎで はしる。Aを ながく おして たにを とびこえ、かぎを とって でぐちへ！'),
  genre:'motion',icon:'wind',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:JUMP_BOY_2_KEY,chapter:8,game:{id:'pocket-jump-boy-2',
  title:loc('学ロ・月ばね回廊','Learning Rogue Moon-Spring Hall','がくロ・つきばね かいろう'),
  cue:loc('左右で移動し、AかBで発射。かけらを3つ拾って、月の鍵を取ろう！','Move left and right, fire with A or B, collect three shards and touch the moon key!','ひだり・みぎで いどう、Aか Bで はっしゃ。かけらを 3つ あつめ、つきの かぎを とろう！'),
  genre:'motion',icon:'wind',seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TACKLE_BOX_KEY,chapter:7,game:{id:'pocket-tackle-box',
  title:loc('学ロ 月灯りの桟橋','Learning Rogue Moonwake Pier','がくロ つきあかりの さんばし'),
  cue:loc('Aを離して投げる。浮きが沈んだらAを何度も押して、魚を釣ろう！','Release A to cast. Once the float dips, repeatedly tap A to reel in a fish!','Aを はなして なげる。うきが しずんだら Aを なんども おして、さかなを つろう！'),
  genre:'logic',icon:'wind',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:UNDERTOW_BEACON_KEY,chapter:5,game:{id:'pocket-undertow-beacon',
  title:loc('学ロ・水路灯の見回り隊','Learning Rogue Canal Beacon Watch','がくロ・すいろとうの みまわりたい'),
  cue:loc('味方にA。光るマスへAで移動し、3ターン以内に灯台で火をつけよう！','A selects an ally and moves to a highlighted tile. Light the beacon within 3 turns!','みかたに A。ひかる マスへ Aで うごき、3ターンで とうだいに ひを つけよう！'),
  genre:'logic',icon:'gem',seconds:32,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LAGUNITA_LAKESHORE_KEY,chapter:7,game:{id:'pocket-lagunita-lakeshore',
  title:loc('学ロ 湖畔のまち','Learning Rogue Lakeshore','がくロ みずうみの まち'),
  cue:loc('左右で土地、上下で建物を選び、Aで建てる。6人と図書室で完成！ Bは町のようす。','Left/Right pick a plot and Up/Down a building. A builds. Grow to six and finish the reading hall! B shows the town.','ひだり・みぎで ばしょ、うえ・したで たてもの。Aで たてて 6にんと としょしつ。Bで まちの ようす。'),
  genre:'logic',icon:'books',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:OCTET_NIGHT_KEY,chapter:7,game:{id:'pocket-octet-night',
  title:loc('学ロ 宵風菜園','Learning Rogue Evening Wind Gardens','がくロ よいかぜ さいえん'),
  cue:loc('Bで種をまいて収穫。昼と夜の野菜を育て、箱に届けよう！','Use B to sow and harvest. Grow a sun crop and a moon crop and deliver them to the crate!','Bで たねを まいて しゅうかく。ひると よるの やさいを そだて、はこへ とどけよう！'),
  genre:'logic',icon:'wind',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ARDUDEMON_STARVAULT_KEY,chapter:8,game:{id:'pocket-ardudemon-starvault',
  title:loc('学ロ・星環迷宮','Learning Rogue Starvault Watch','がくロ・ほしの めいきゅう'),
  cue:loc('十字キーで移動。Aで見張りを倒して星を拾い、光る出口へ！ Bでダッシュ。','D-pad to move, A to defeat the keeper. Pick up the star and enter the glowing gate! B dashes.','じゅうじキーで いどう。Aで みはりを たおし、ほしを ひろって ひかる でぐちへ！ Bで ダッシュ。'),
  genre:'logic',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:JELLIBOI_LANTERN_TIDE_KEY,chapter:8,game:{id:'pocket-jelliboi-lantern-tide',
  title:loc('学ロ 光クラゲの潮路','Learning Rogue Lantern Tide','がくロ ひかりクラゲの しおじ'),
  cue:loc('十字で向きを決め、Bで泳ぐ。クラゲになったらAで潜り、真珠を取って右の門へ！','Face a direction and pulse with B. Once a jelly, hold A to dive, get a pearl and reach the right gate!','じゅうじで むきを きめ、Bで およぐ。クラゲなら Aで もぐる。しんじゅを とり、みぎの もんへ！'),
  genre:'motion',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BUCK_CLOCKWORK_KEY,chapter:8,game:{id:'pocket-buck-clockwork',
  title:loc('学ロ からくりロデオ','Learning Rogue Clockwork Rodeo','がくロ からくりロデオ'),
  cue:loc('合図が出たら同じボタンを1回。8回成功でクリア。3回ミスで終了！','Press the matching button once after the cue appears. Get eight right to clear; three misses end the ride.','あいずが でたら おなじ ボタンを 1かい。8かい せいこうで クリア。3かい ミスで おしまい！'),
  genre:'motion',icon:'target',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PIXELPORTAL_TIDAL_ARCHES_KEY,chapter:8,game:{id:'pocket-pixelportal-tidal-arches',
  title:loc('学ロ 潮かえし研究室','Learning Rogue Tidal Arches Lab','がくロ しおかえし けんきゅうしつ'),
  cue:loc('左右で移動、Aでジャンプ。門で上下の勢いを反転させ、光を拾って出口へ！','Move left/right and jump with A. Reverse vertical momentum at the arch, get the light and reach the exit!','さゆうで いどう、Aで ジャンプ。もんで いきおいを はんてんさせ、ひかりを とり、でぐちへ！'),
  genre:'logic',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DOWNDRAFT_SHAFT_KEY,chapter:8,game:{id:'pocket-downdraft-shaft',
  title:loc('学ロ たて穴レスキュー','Learning Rogue Lantern Shaft','がくロ たてあなレスキュー'),
  cue:loc('左右で移動、Aでジャンプ、B長押しで急降下。点線の足場を2つ割り、矢印の出口へ！','Steer, tap A to hop, or hold B to plunge. Smash two dotted ledges and land at the marked exit!','ひだり・みぎで いどう、Aで ジャンプ。Bを おしたまま てんせんを 2つ こわして、やじるしへ！'),
  genre:'motion',icon:'gem',seconds:28,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TROLLY_FISH_CURRENT_KEY,chapter:8,game:{id:'pocket-trolly-fish-lantern-current',
  title:loc('学ロ 灯りの風便','Learning Rogue Lantern Current','がくロ あかりの かぜびん'),
  cue:loc('上下で飛んで、光の箱を4つ続けて取ろう！ Aで能力切替、Bで使用。','Fly up and down and catch four light parcels in a row! A changes ability, B uses it.','うえ・したに とんで、あかりの はこを 4つ れんぞくで とろう！ Aで のうりょくを かえ、Bで つかう。'),
  genre:'motion',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BANANA_ROCKER_BALANCE_KEY,chapter:5,game:{id:'pocket-banana-rocker',
  title:loc('学ロ・バランス工房','Learning Rogue Balance Workshop','がくロ・バランス こうぼう'),
  cue:loc('揺れの矢印と同じ側を押そう。左右かA・Bで傾け、上下でブレーキ！','Lean with the swing using Left/Right or A/B; Up/Down brakes.','やじるしと おなじ ほうへ。ひだり・みぎか A・B。うえ・したで ブレーキ！'),
  genre:'logic',icon:'wind',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ARDUBUGGY_LUNAR_RELAY_KEY,chapter:8,game:{id:'pocket-ardubuggy-lunar-relay',
  title:loc('学ロ 月の探査リレー','Learning Rogue Lunar Relay','がくロ つきの たんさリレー'),
  cue:loc('Bで溝を飛び越えて、Aで目印を3つ測定しよう。右で加速、左で減速！','Hop trenches with B and scan three markers with A. Right accelerates, Left brakes!','Bで みぞを とび、Aで めじるしを 3つ しらべよう。みぎで はやく、ひだりで おそく！'),
  genre:'motion',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MICROTD_GARDEN_LAB_KEY,chapter:5,game:{id:'pocket-microtd-garden-lab',
  title:loc('学ロ 星の庭園','Learning Rogue Garden Lab','がくロ ほしの にわ'),
  cue:loc('空き地でAを2回押して札を置こう。A→左→Aで波をはじめ、2回守ろう！','Press A twice on grass to place a sigil. A → Left → A releases a wave. Protect the garden twice!','あきちで Aを2かい おして ふだを おく。A→ひだり→Aで なみを はじめ、2かい まもろう！'),
  genre:'logic',icon:'gem',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FANTASY_RAMPAGE_FOUR_LIGHTS_KEY,chapter:5,game:{id:'pocket-fantasy-rampage',
  title:loc('学ロ・四精のリレー','Learning Rogue Four Lights Relay','がくロ・しせいの リレー'),
  cue:loc('左右で札、Aで提出。場と同じ印は+1、同点は前に取った側。4回中3回取ろう！','Left/Right selects a card. A submits. Same field rune gets +1; ties go to the previous winner. Win 3 of 4!','ひだり・みぎで えらび Aで だす。おなじ しるしは +1。どうてんは まえに とった がわ。4かいのうち 3かい とろう！'),
  genre:'logic',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ESCAPER_DROID_MIRROR_ARCHIVE_KEY,chapter:8,game:{id:'pocket-escaper-droid-mirror-archive',
  title:loc('学ロ 鏡の書庫','Learning Rogue Mirror Archive','がくロ かがみの しょこ'),
  cue:loc('丸い鍵はふつうの扉、ひし形の鍵は出口の扉。両方開けて脱出しよう！','Round keys open ordinary doors; diamond keys open exit doors. Open both to escape!','まるい かぎは ふつうの とびら。ひしの かぎは でぐちの とびら。ふたつとも あけて すすもう！'),
  genre:'logic',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FAST_AURORA_CIRCUIT_KEY,chapter:8,game:{id:'pocket-fast-aurora-circuit',
  title:loc('学ロ オーロラリング','Learning Rogue Aurora Circuit','がくロ オーロラ リング'),
  cue:loc('左右で操舵して3つのゲートとチャージ帯を通ろう。Aで減速、チャージ後にBで加速！','Steer with Left/Right through three gates and charge once. A brakes; B spends a charge to boost.','ひだり・みぎで 3つの ゲートと チャージの わを くぐる。Aで ゆっくり、ためたら Bで かそく！'),
  genre:'motion',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SIRENE_TIDE_LANTERN_KEY,chapter:8,game:{id:'pocket-sirene-tide-lantern',
  title:loc('学ロ・潮灯の海','Learning Rogue Tide Lantern','がくロ・しおびの うみ'),
  cue:loc('灯の高さでBを線の数だけためて、はなす。2つの灯を開け、鐘まで泳ごう！','Line up with each lamp. Hold B to match its bar count, then release. Open both and swim to the bell!','ひの たかさで Bを せんの かずまで ためて はなす。ふたつ とも ひらき、かねまで およごう！'),
  genre:'motion',icon:'wind',seconds:18,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:GERMAN_WHIST_LANTERN_LIBRARY_KEY,chapter:8,game:{id:'pocket-german-whist-lantern-library',
  title:loc('学ロ・灯りの書庫','Learning Rogue: Lantern Library','がくロ・あかりの しょこ'),
  cue:loc('左右で札を選び、Aで出す・進む。札を2回集めたら、得点戦で3回中2回取ろう！','Choose a card with Left/Right. A plays or advances. Draft twice, then win two of three scored tricks!','ひだり・みぎで ふだを えらぶ。Aで だす・すすむ。2かい あつめて、てんとりで 3かいのうち 2かい とろう！'),
  genre:'logic',icon:'books',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MYSTIC_BALLOON_CANOPY_LAB_KEY,chapter:8,game:{id:'pocket-mystic-balloon-canopy-lab',
  title:loc('学ロ 風船の庭園','Learning Rogue Canopy Lab','がくロ ふうせんの ていえん'),
  cue:loc('端でAジャンプ。落ち始めたらBを長押しして、風船で空のしるしを通って出口へ！','Jump from an edge with A. Hold B while falling to glide through the seed marker, then reach the exit!','はしで Aジャンプ。おちはじめたら Bを ながおし。ふうせんで そらの しるしを とおって でぐちへ！'),
  genre:'motion',icon:'wind',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RIFT_GLOWLANE_KEY,chapter:8,game:{id:'pocket-rift-glowlane',
  title:loc('学ロ・光脈迷宮','Learning Rogue Glowlane','がくロ・ひかりの めいろ'),
  cue:loc('上下で前後、左右で旋回。Bを押しながら横へ。光に向けてA、2つ読んだら出口へ！','Up/Down move, Left/Right turn. Hold B to sidestep. Face a relay and press A. Scan both and find the exit!','うえ・したで まえとうしろ。ひだり・みぎで まがる。Bを おして よこへ。ひかりに A、ふたつ よんで でぐちへ！'),
  genre:'motion',icon:'gem',seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:POOP_PANIC_PUDDLE_PARK_KEY,chapter:8,game:{id:'pocket-poop-panic-puddle-park',
  title:loc('学ロ・どうぶつ広場のおそうじ当番','Learning Rogue: Puddle Park Crew','がくロ・どうぶつひろばの おそうじとうばん'),
  cue:loc('十字キーで紙や羽に近づくと自動でおそうじ。9秒で7つ片づけ、広場を守ろう！','Use the D-pad to approach paper or feathers and pick them up. Clean seven in nine seconds without crowding the park!','じゅうじキーで かみや はねの そばへ。9びょうで 7つ かたづけて、ひろばを まもろう！'),
  genre:'motion',icon:'wind',seconds:10,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FARKLE_KEY,chapter:8,game:{id:'pocket-farkle-classroom-dice',
  title:loc('学ロ・放課後のサイコロノート','Learning Rogue: Classroom Dice Notebook','がくロ・ほうかごの サイコロノート'),
  cue:loc('十字キーとAで目を選び、「きろく」で点をノートへ。2回の合計で450点！','Use the D-pad and A to choose dice; select Note to record the points. Reach 450 total in two turns!','じゅうじキーと Aで めを えらぶ。「きろく」で てんを のこして、2かい あわせて 450てん！'),
  genre:'logic',icon:'books',seconds:18,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CATACOMB_ARCHIVE_KEY,chapter:8,game:{id:'pocket-catacomb-archive',
  title:loc('学ロ・化石書庫','Learning Rogue: Archive Trace','がくロ・ほねの しょこ'),
  cue:loc('十字キーで枝道へ。化石の上でA、Bで地図。2つ発掘したら出口へ！','Use the D-pad. Dig with A on each fossil; B opens your map. Find both fossils, then reach the exit!','じゅうじキーで えだみちへ。かせきの うえで A、Bで ちず。ふたつ ほったら でぐちへ！'),
  genre:'motion',icon:'gem',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:HASHI_STAR_WATERWAY_KEY,chapter:8,game:{id:'pocket-hashi-star-waterway',
  title:loc('学ロ 星結び水路','Learning Rogue Star Waterway','がくロ ほしむすび すいろ'),
  cue:loc('左右で橋を選び、Aで足す、Bで外す。数字に合わせ、交差せずにすべての島をつなごう！','Choose a span with Left/Right. A adds a bridge, B removes one. Match every remaining number and link all islands without crossings!','ひだり・みぎで はしを えらぶ。Aで たす、Bで はずす。すうじに あわせて、しまを ぜんぶ つなごう！'),
  genre:'logic',icon:'wind',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STARLAMP_BEAT_KEY,chapter:8,game:{id:'pocket-starlamp-beat-lab',
  title:loc('スターランプ・ビート','Starlamp Beat','スターランプ・ビート'),
  cue:loc('リズム：星灯が線に来たら、同じ形のボタンを押そう。8つのうち6つ！','Rhythm: press the matching button as a star lamp crosses the line. Hit six of eight!','リズム：ほしあかりが せんに きたら、おなじ かたちの ボタン。8つの うち 6つ！'),
  genre:'motion',icon:'gem',seconds:9,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SHADOW_BREEZE_MAIL_KEY,chapter:8,game:{id:'pocket-shadow-breeze-mail',
  title:loc('学ロ・風の配達便','Learning Rogue: Breeze Mail','がくロ・かぜの はいたつ'),
  cue:loc('Bで荷箱をジャンプ、Aで旗をくぐる。3つよけて手紙を届けよう！','Jump over boxes with B and duck under banners with A. Dodge three to deliver the mail!','Bで はこを とびこえ、Aで はたを くぐる。3つ よけて おてがみを とどけよう！'),
  genre:'motion',icon:'wind',seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SPARK_CHIME_KEY,chapter:8,game:{id:'pocket-spark-chime-school',
  title:loc('ひらめきチャイム','Spark Chime','ひらめきチャイム'),
  cue:loc('早押しクイズ。チャイムが鳴ったら左で早押し、上・左・下で答えよう。3問中2問正解！','Buzzer quiz: press Left at the chime, then answer with Up, Left, or Down. Get two of three!','はやおしクイズ。チャイムで ひだり、うえ・ひだり・したで こたえよう。3もんちゅう 2もん！'),
  genre:'logic',icon:'gem',seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BANGI_STAR_SEEDS_KEY,chapter:8,game:{id:'pocket-bangi-star-seeds',
  title:loc('ふたご星たね工房','Bangi: Twin Star Seeds','ふたごぼしの たねこうぼう'),
  cue:loc('上下で段、左右で位置。Bで丸とひし形を入れ替え、Aで星たねを送ろう。2段をそろえる！','Pick a row and socket. B swaps round and pointed seeds; A sends both. Match both rows!','うえ・したで だん、ひだり・みぎで ばしょ。Bで いれかえ、Aで とばす。2だんを そろえよう！'),
  genre:'logic',icon:'gem',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SATELLITE_RELAY_KEY,chapter:8,game:{id:'pocket-satellite-relay',
  title:loc('星つなぎの整備便','Satellite Relay Workshop','ほしつなぎの せいびびん'),
  cue:loc('十字で移動。Bで衛星の並びを変え、枠にそろったらA。中継局を2つつなごう！','Steer with the D-pad. B changes the satellite pattern. Once both docks align, use A. Link two relays!','じゅうじで いどう。Bで ならびを かえ、わくに そろったら A。2つの ちゅうけいきょくを つなごう！'),
  genre:'logic',icon:'gem',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RAIN_GARDEN_RELAY_KEY,chapter:8,game:{id:'pocket-rain-garden-relay',
  title:loc('雨粒温室便','Rain Garden Relay','あまつぶ おんしつびん'),
  cue:loc('左右で雨粒を受け、端の苗床に▼が出たらA。左右の苗に水を届けよう！','Catch rain with Left/Right. Press A at an end bed showing ▼. Water both beds!','さゆうで あまつぶを うける。はしの なえどこに ▼ がでたら A。ひだりと みぎへ みずを とどけよう！'),
  genre:'logic',icon:'wind',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LITTLE_ROOK_STUDIO_KEY,chapter:8,game:{id:'pocket-little-rook-studio',
  title:loc('ひと手の工房','Little Rook Chess: One-Move Studio','ひとての こうぼう'),
  cue:loc('十字で盤面を移動。Aで駒と行き先を選び、Bで解除。指定駒を取る一手と、詰めの一手を見つけよう。','D-pad moves the cursor. A selects a piece or destination; B cancels. Find the capture, then mate in one!','じゅうじで いどう。Aで こまと いきさきを えらぶ。Bで とりけし。とる ひとてと つめの ひとてを みつけよう。'),
  genre:'logic',icon:'gem',seconds:30,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LETTERPRESS_PATHS_KEY,chapter:8,game:{id:'pocket-letterpress-paths',
  title:loc('活字のこみち','Letterpress Paths','かつじの こみち'),
  cue:loc('Aで左上の活字を取り、足場とはしごを渡って右下でA。活字を2つ刷ろう。Bで飛べるのは空荷のときだけ！','Pick up type with A at upper left. Time the trays, take a ladder, and print with A at lower right. Print twice! B vaults only when empty.','Aで ひだりうえの かつじを とる。あしばと はしごを わたり、みぎしたで A。2つ すろう。Bで とべるのは からの ときだけ！'),
  genre:'motion',icon:'wind',seconds:29,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CLOCKWORK_ARC_LAB_KEY,chapter:8,game:{id:'pocket-clockwork-arc-lab',
  title:loc('ふりこの理科室','Clockwork Arc Lab','ふりこの りかしつ'),
  cue:loc('左右で移動、Aでジャンプ、Bで早く降りる。振り子をよけて、光るかけらを空中で2つ取ろう！','Move left/right; jump with A, descend early with B. Dodge the pendulum and gather two bright samples in the air!','さゆうで いどう、Aで ジャンプ、Bで はやく おりる。ふりこを よけて、ひかる かけらを くうちゅうで 2つ とろう！'),
  genre:'motion',icon:'gem',seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KLONDIKE_WORKSHOP_KEY,chapter:8,game:{id:'pocket-klondike-workshop',
  title:loc('放課後カード工房','Solitaire: Card Workshop','ほうかごカードこうぼう'),
  cue:loc('逆色のKにQを重ねてJをめくろう。Aでつかむ・置く、Bで台札へ。残り6枚の台札を完成させよう！','Stack a queen on the opposite-color king to reveal a jack. A picks and places; B sends a card home. File the last six cards!','ちがう いろの Kに Qを かさねて Jを めくる。Aで つかむ・おく、Bで だいふだへ。のこり6まいを そろえよう！'),
  genre:'logic',icon:'gem',seconds:30,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SNOWLINE_REPAIR_CART_KEY,chapter:8,game:{id:'pocket-snowline-repair-cart',
  title:loc('ゆきの修理便','Snowline Repair Cart','ゆきの しゅうりびん'),
  cue:loc('十字で部品を拾い、氷の上はBでブレーキ。修理台でAを押し、合う部品をつけて工房を2か所直そう！','Collect parts with the D-pad. Hold B to brake on ice. Press A at a bench and fit the right part to fix both workshops!','じゅうじで ぶひんを ひろい、こおりでは Bで ブレーキ。しゅうりだいで A、おなじ かたちの ぶひんで こうぼうを 2かしょ なおそう！'),
  genre:'motion',icon:'gem',seconds:27,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LIBRARY_BOOK_RELAY_KEY,chapter:8,game:{id:'pocket-library-book-relay',
  title:loc('図書室の返却便','After-School Library Relay','としょしつの へんきゃくびん'),
  cue:loc('十字で移動。本をAで取り、同じ形の返却台でA。歩数を節約し、2冊を届けよう！','Move with the D-pad. Take each book with A, and press A at the same-shaped desk. Save steps and deliver both books!','じゅうじで いどう。ほんは Aで とる。おなじ かたちの だいで A。あるく かずを へらして 2さつ とどけよう！'),
  genre:'logic',icon:'books',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MOONLIGHT_MINI_PUTT_KEY,chapter:8,game:{id:'pocket-moonlight-mini-putt',
  title:loc('月あかりミニパット','Moonlight Mini-Putt','つきあかり ミニパット'),
  cue:loc('左右で狙い、上下で強さ。Aを離して打ち、2つのカップに入れよう！','Aim left/right, set strength up/down, then release A to putt. Sink both cups!','さゆうで ねらい、じょうげで つよさ。Aを はなして うち、2つの カップに いれよう！'),
  genre:'motion',icon:'gem',seconds:29,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WINDWARD_RING_FLIGHT_KEY,chapter:8,game:{id:'pocket-windward-ring-flight',
  title:loc('かざみの輪くぐり','Windward Ring Flight','かざみの わくぐり'),
  cue:loc('左右で機首、上下で高度。Aで左に90度、Bで加速。矢印と向きを合わせ、輪を2つ通ろう！','Turn the nose with Left/Right and trim height with Up/Down. A queues a quarter turn; B boosts. Match the arrows and fly through two rings!','さゆうで きしゅ、じょうげで たかさ。Aで ひだりに 90ど、Bで かそく。やじるしに あわせて わを2つ とおろう！'),
  genre:'motion',icon:'wind',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SUNBEAM_SUMS_KEY,chapter:8,game:{id:'pocket-sunbeam-sums',
  title:loc('ひだまり計算室','Sunbeam Sums','ひだまり けいさんしつ'),
  cue:loc('左右で選びAで決定。正解で時間が少し戻るよ。3問正解しよう！','Choose with Left/Right, then A. Correct answers add time. Get three right!','さゆうで えらび、Aで きめる。せいかいで じかんが もどるよ。3もん せいかいしよう！'),
  genre:'logic',icon:'hourglass',seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PHASE_RAIL_WORKSHOP_KEY,chapter:8,game:{id:'pocket-phase-rail-workshop',
  title:loc('放課後きりかえ橋','Phase Rail Workshop','ほうかご きりかえばし'),
  cue:loc('左右で移動、Aでジャンプ。スイッチのそばでBを押し、出した橋を2つ歩いて渡ろう！','Move left or right, jump with A, and press B near each switch. Walk across both bridges!','さゆうで いどう。Aで ジャンプ。スイッチの そばで B。だした はしを ふたつ あるいて わたろう！'),
  genre:'motion',icon:'wind',seconds:25,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STARLIGHT_MEMORY_POST_KEY,chapter:8,game:{id:'pocket-starlight-memory-post',
  title:loc('星あかりの目印便','Starlight Memory Post','ほしあかりの めじるしびん'),
  cue:loc('光る道を覚え、十字キーでたどって手紙を2通届けよう。','Remember the glowing route. Trace it with the D-pad to deliver two letters.','ひかる みちを おぼえ、じゅうじキーで たどって てがみを 2つ とどけよう。'),
  genre:'logic',icon:'hourglass',seconds:28,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DAWN_GEAR_COURIER_KEY,chapter:8,game:{id:'pocket-dawn-gear-courier',
  title:loc('夜明けのギア便','Dawn Gear Courier','よあけの ギアびん'),
  cue:loc('左右で車線、上下でギア。Aで加速、Bでブレーキ。車線とギアを合わせて2か所に届けよう！','Left/Right changes lanes, Up/Down shifts. Hold A to drive and B to brake. Match lanes and gears at both deliveries!','さゆうで しゃせん、じょうげで ギア。Aで すすみ、Bで ブレーキ。しゃせんと ギアを あわせて 2かしょに とどけよう！'),
  genre:'motion',icon:'wind',seconds:25,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PRISM_SEAL_BENCH_KEY,chapter:8,game:{id:'pocket-prism-seal-bench',
  title:loc('星のサイコロ印版工房','Prism Seal Bench','ほしの サイコロ いんばん こうぼう'),
  cue:loc('十字キーで転がし、光る枠で上と北の目を合わせてA。印を2つ押そう！','Roll with the D-pad, match the top and north faces at the lit pad, then press A. Stamp two seals!','じゅうじキーで ころがそう。ひかる わくで うえと きたの めを あわせて A。いんを 2つ おそう！'),
  genre:'logic',icon:'crystal',seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LANTERN_CIRCUIT_COURIER_KEY,chapter:8,game:{id:'pocket-lantern-circuit-courier',
  title:loc('灯台めぐり便','Lantern Circuit Courier','とうだいめぐりびん'),
  cue:loc('十字キーで行き先を選び、Aで移動。灯台でBを押して2か所に光を届けよう！','Choose a route with the D-pad, sail with A, then use B at both beacons to deliver light!','じゅうじキーで いきさきを えらび、Aで すすむ。とうだいで Bを おして 2かしょに ひかりを とどけよう！'),
  genre:'logic',icon:'crystal',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CANAL_COLORWORKS_KEY,chapter:8,game:{id:'pocket-canal-colorworks',
  title:loc('にじいろ水路工房','Canal Colorworks','にじいろ すいろ こうぼう'),
  cue:loc('十字キーで模様を選んでA。水を星の取水口へ届け、水路全体を満たそう！','Choose a pattern on the pad and press A. Get water to the star intake and fill the whole canal!','じゅうじキーで もようを えらんで A。ほしに みずを とどけ、すいろを みたそう！'),
  genre:'logic',icon:'crystal',seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:OBSERVATORY_LENS_MATCH_KEY,chapter:8,game:{id:'pocket-observatory-lens-match',
  title:loc('天文台レンズ合わせ','Observatory Lens Match','てんもんだい レンズあわせ'),
  cue:loc('十字キーの上下で高さ、左右で速さ。A長押しで伸ばし、枠に合ったら離して星を2つ観測しよう！','Up/Down changes elevation; Left/Right changes speed. Hold A to extend and release inside the bracket to observe two stars!','じょうげで たかさ、さゆうで はやさ。Aを おしつづけ、わくに あわせて はなし、ほしを 2つ みよう！'),
  genre:'motion',icon:'crystal',seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TAILWIND_HANDOFF_KEY,chapter:8,game:{id:'pocket-tailwind-handoff-lab',
  title:loc('追い風バトン工房','Tailwind Handoff Lab','おいかぜ バトン こうぼう'),
  cue:loc('風と速さを見て、差が目安の範囲に入ったらA。バトンを3回つなごう！','Read the wind and choose a pace. Press A when the gap fits, then make three handoffs!','かぜと はやさを みて、さが めやすに はいったら A。バトンを 3かい つなごう！'),
  genre:'logic',icon:'wind',seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FROSTGLASS_TWIN_DOCK_KEY,chapter:8,game:{id:'pocket-frostglass-twin-dock',
  title:loc('こおりの標本ドック','Frostglass Twin Dock','こおりの ひょうほんドック'),
  cue:loc('十字キーで滑り、Bで標本を切り替え。形の合う台に2つとも止めよう！','Slide with the D-pad and switch specimens with B. Come to a stop on both matching docks!','じゅうじキーで すべり、Bで きりかえ。かたちの あう だいに 2つ とめよう！'),
  genre:'logic',icon:'crystal',seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ORBIT_LEDGER_KEY,chapter:8,game:{id:'pocket-orbit-ledger',
  title:loc('銀河の数札仕分け','Orbit Ledger 15/31','ぎんがの かずふだ しわけ'),
  cue:loc('上下で箱、左右で札を選びA。枠の数に注意して、15と31ぴったりに分けよう！','Use Up/Down to choose a ledger, Left/Right to pick a tile, and A to place. Make 15 and 31 within the slot limits!','じょうげで はこ、さゆうで ふだ、Aで いれる。わくの かずに きをつけて、15と31 ぴったりに わけよう！'),
  genre:'logic',icon:'crystal',seconds:21,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ACORN_LOOP_KEY,chapter:8,game:{id:'pocket-acorn-loop-catcher',
  title:loc('くるり木の実キャッチ','Acorn Loop Catcher','くるり きのみキャッチ'),
  cue:loc('左右で移動、Bでかごの形を切り替え。落ちる場所に合わせ、Aを長押しして木の実を3つ受け止めよう！','Move Left/Right and use B to match the basket shape. Hold A as the seed lands. Catch three!','さゆうで いどう、Bで かごの かたち。おちる ばしょに あわせ、Aを おしたまま きのみを 3つ うけよう！'),
  genre:'motion',icon:'wind',seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RIBBON_DUET_KEY,chapter:8,game:{id:'pocket-ribbon-duet',
  title:loc('放課後リボンデュエット','After-School Ribbon Duet','ほうかご リボン デュエット'),
  cue:loc('「いま！」で同じボタンを1回押し、リボンを3回のうち2回合わせよう。かげの合図は見送ってね。','When the LCD says GO!, tap the matching control once. Sync two of three ribbons, and ignore shadow cues.','「いま！」で おなじ ボタンを 1かい。3かいの うち 2かい あわせよう。かげの あいずは スルー。'),
  genre:'motion',icon:'wind',seconds:9,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SHADOW_PRESS_KEY,chapter:8,game:{id:'pocket-komorebi-shadow-press',
  title:loc('こもれび かげえ工房','Komorebi Shadow Press','こもれび かげえこうぼう'),
  cue:loc('Bで十字か斜めの型を選び、Aで色を反転。右のお手本と同じ影絵を作ろう！','B switches between cross and diagonal stencils; A inverts the cells. Match the picture on the right!','Bで じゅうじか ななめの かたに かえ、Aで する。みぎの おてほんと おなじ かげえを つくろう！'),
  genre:'logic',icon:'crystal',seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CLOUD_NOTE_KEY,chapter:8,game:{id:'pocket-cloud-notebook',
  title:loc('雲の観測ノート','Cloudbank Sketch Expedition','くもの かんそく ノート'),
  cue:loc('十字で移動。雲をAで写し、基地に戻ってAで2枚を提出。Bで避難すると未提出の絵はなくなるよ。','Move with the D-pad. A sketches; return to base and press A to file two. B retreats and drops an unfiled sketch.','じゅうじで いどう。くもで A、きちに もどって Aで 2まい。Bで ひなんすると てもちの えが なくなるよ。'),
  genre:'logic',icon:'wind',seconds:21,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WORD_WINDOW_KEY,chapter:8,game:{id:'pocket-word-window-archive',
  title:loc('ことばの標本窓','Word Window Archive','ことばの ひょうほんまど'),
  cue:loc('意味のヒントから言葉を考え、十字キーでひらがな、Aで決定。Bはインク1つで追加ヒント！','Read the clue and choose kana with the pad and A. B spends one ink ticket on a second clue.','いみを よんで、じゅうじと Aで ひらがなを えらぼう。Bは インク1つで つぎの ヒント！'),
  genre:'logic',icon:'crystal',seconds:25,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LANTERN_BRACKET_KEY,chapter:8,game:{id:'pocket-lantern-bracket-lab',
  title:loc('放課後 ひかりのはさみ盤','Lantern Bracket Lab','ほうかご ひかりの はさみばん'),
  cue:loc('十字で移動、Aでランプを置き、印のガラスを全部灯そう。Bは一手戻す！','Move with the pad and place with A. Bracket and light all the marked panes. B undoes a move.','じゅうじで うごき、Aで ランプを おく。しるしを ぜんぶ ひからせよう。Bで ひとて もどす！'),
  genre:'logic',icon:'crystal',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STARLIT_PARCEL_KEY,chapter:8,game:{id:'pocket-starlit-parcel-deck',
  title:loc('放課後 星便デッキ','Starlit Parcel Deck','ほうかご ほしびん デッキ'),
  cue:loc('十字で運搬車をよけ、荷物を2つ拾って右の受取口へ。Aで加速、Bでブレーキ！','Dodge crossing carts with the pad and deliver both parcels. A dashes, B brakes.','じゅうじで くるまを よけ、にもつを ふたつ ひろって みぎへ。Aで ダッシュ、Bで とまる！'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:QUIET_MOON_LANDING_KEY,chapter:8,game:{id:'pocket-quiet-moon-landing',
  title:loc('月面着陸教室','Quiet Moon Landing Lab','げつめん ちゃくりく きょうしつ'),
  cue:loc('十字の左右で移動。Aで落下を抑え、Bで傾きを整えて、着陸台にそっと降りよう！','Steer with left or right, use A to soften descent and B to steady the capsule. Land gently on the pad!','さゆうで いどう。Aで おちかたを おさえ、Bで かたむきを ととのえて、ちゃくりくだいに そっと おりよう！'),
  genre:'motion',icon:'target',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KITTEN_BALLOON_RELAY_KEY,chapter:8,game:{id:'pocket-kitten-balloon-relay',
  title:loc('こねこの風船リレー','Kitten Balloon Relay','こねこの ふうせんリレー'),
  cue:loc('十字の左右で位置を合わせ、Aで高く、Bで低くはね返し、風船を輪2つに通そう！','Line up with left or right. Bounce high with A or low with B to send the balloon through both hoops!','さゆうで いちを あわせ、Aで たかく、Bで ひくく はねかえして、ふうせんを わ ふたつに とおそう！'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STAR_NUMBER_GRID_KEY,chapter:8,game:{id:'pocket-star-number-grid',
  title:loc('ほしのすうじばん','Star Number Grid','ほしの すうじばん'),
  cue:loc('十字でマスを選び、Aで数字、Bで記入。たて・よこ・四角に同じ数字が入らないように！','Move with the pad, choose a number with A and write with B. Keep each row, column and square free of duplicates!','じゅうじで マス、Aで すうじ、Bで かく。たて・よこ・しかくに おなじ すうじを いれない！'),
  genre:'logic',icon:'crystal',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FORKLINE_RALLY_KEY,chapter:8,game:{id:'pocket-forkline-rally',
  title:loc('放課後 分かれ道ラリー','Forkline Rally','ほうかご わかれみちラリー'),
  cue:loc('上下で距離と路面を見比べて道を選ぶ。Aで進み、Bで減速、2つの分かれ道を抜けよう！','Choose a road with up or down, comparing distance and surface. Hold A to drive, brake with B, and finish both forks!','うえ・したで みちの ながさと ろめんを くらべる。Aで すすみ、Bで へらす。ふたつの わかれみちを ぬけよう！'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:PRISM_IMPRINT_HALL_KEY,chapter:8,game:{id:'pocket-prism-imprint-hall',
  title:loc('光の印回廊','Prism Imprint Hall','ひかりの しるし ろうか'),
  cue:loc('Bでしるしを変え、同じしるしの光を取り込み、台でA。印をそろえて出口へ！','Switch your sign with B, touch a matching ray, then stamp it at the stand with A. Collect all stamps and reach the exit!','Bで しるしを かえ、おなじ ひかりに ふれたら だいで A。そろえて でぐちへ！'),
  genre:'motion',icon:'target',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DUSK_AVIARY_GUIDE_KEY,chapter:8,game:{id:'pocket-dusk-aviary-guide',
  title:loc('夕暮れ ことりのおやすみ係','Dusk Aviary Guide','ゆうぐれ ことりの おやすみがかり'),
  cue:loc('左右と上下で止まり木を選び、鳥が近づいたらAで案内。Bで到着を待ってもらえるよ！','Choose a perch with the pad and guide each bird with A. B can delay its approach while you prepare.','じゅうじで とまりぎを えらび、とりが きたら A。Bで すこし まってもらえるよ！'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TESSERAE_KEY,chapter:8,game:{id:'pocket-sunset-tesserae-box',
  title:loc('ゆうやけ色の標本ばこ','Sunset Tesserae Box','ゆうやけいろの ひょうほんばこ'),
  cue:loc('十字で選び、Aを離してつながった同じ模様を取り出す。Bで一手戻せるよ！','Choose with the pad. Release A to lift the connected matching tiles. B undoes a move.','じゅうじで えらび、Aを はなして おなじ もようを とる。Bで ひとて もどせるよ！'),
  genre:'logic',icon:'crystal',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LIVEWIRE_LANTERN_KEY,chapter:8,game:{id:'pocket-livewire-lantern',
  title:loc('放課後 ひかりのまがり角','Livewire Lantern','ほうかご ひかりの まがりかど'),
  cue:loc('十字を押しながらAで光を出し、飛んでいる光の向きを変えて、灯りを順にともそう！','Launch the light with A and a direction. Steer the same moving light through both lamps in order.','じゅうじを おして Aで ひかりを だす。とんでいる ひかりを まげ、じゅんに ともそう！'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:EBBTIDE_LOCK_SURVEY_KEY,chapter:8,game:{id:'pocket-ebbtide-lock-survey',
  title:loc('干潮の片道水門','Ebbtide Lock Survey','ひきしおの かたみち すいもん'),
  cue:loc('Aで観測・出口。水門は矢印の向きだけ通れ、渡ると閉まる。閉まる前に観測しよう。Bで地図！','Use A at the posts and exit. A gate closes behind you, so survey each bank first. B: Chart.','Aで かんそく・でぐち。やじるしの むきに わたると しまる。さきに しらべよう！Bで ちず。'),
  genre:'motion',icon:'target',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SPLIT_FOOTWORK_KEY,chapter:8,game:{id:'pocket-split-footwork',
  title:loc('放課後 スプリット・フットワーク','After-School Split Footwork','ほうかご スプリット フットワーク'),
  cue:loc('Aは小さく、Bは大きくステップ。上下でレーンを合わせ、左右で微調整しながら交互の足でマットへ！','A: Short step. B: Long step. Match the lane with up/down, trim with left/right, and alternate feet at the mats.','Aは ちいさく、Bは おおきく。うえ・したで レーン、ひだり・みぎで いちを あわせよう！'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:AUTOMATON_POSTCARD_KEY,chapter:8,game:{id:'pocket-automaton-postcard-slide',
  title:loc('からくり絵はがき','Automaton Postcard Slide','からくり えはがき'),
  cue:loc('十字で空きマスを動かし、絵をそろえよう。Bで見本、Aで一手戻せる。','Slide adjacent tiles via the empty square. B previews the picture; A undoes a move.','じゅうじで あきマスを うごかして、えを そろえる。Bで みほん、Aで もどす。'),
  genre:'logic',icon:'crystal',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MIST_CANOPY_LAB_KEY,chapter:8,game:{id:'pocket-mist-canopy-lab',
  title:loc('放課後 きりよけ工房','Mist Canopy Lab','ほうかご きりよけこうぼう'),
  cue:loc('観測は覆いを開けてA。霧が来るときはBを押し、覆いを使おう！','Scan both stands with A while exposed. Hold B to shelter from real mist.','おおいを あけて Aで かんそく。きりが きたら Bで まもるよ。'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:FOLD_ATLAS_CIRCUIT_KEY,chapter:8,game:{id:'pocket-fold-atlas-circuit',
  title:loc('つなぎ地図の見回り','Fold Atlas Circuit','つなぎちずの みまわり'),
  cue:loc('十字で境を一度ずつ渡り、出発点に戻ってA。Bで残りの境を確認。','Use the D-pad to cross each marked border once. Return home and press A. B displays unused border counts.','じゅうじで いちどずつ わたり、もとの ばしょで A。Bで のこりの へんを みる。'),
  genre:'motion',icon:'target',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SUNPATCH_NAP_NOOK_KEY,chapter:8,game:{id:'pocket-sunpatch-nap-nook',
  title:loc('こもれび おひるね相談室','Sunpatch Nap Nook','こもれび おひるね そうだんしつ'),
  cue:loc('席でBを押してお願いを聞き、合う設備へ行ってA。','Listen to the request at the seat with B, then use A at the matching station.','いすで Bを おして おねがいを きく。あった ばしょで A。'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MARKET_TRIO_CONVEYOR_KEY,chapter:8,game:{id:'pocket-market-trio-conveyor',
  title:loc('あさ市の三つ組便','Market Trio Conveyor','あさいちの みつぐみびん'),
  cue:loc('上下で出荷先を選び、Aで箱の順番を回す。左で加速、Bで一度だけ速度を落とせる。','Choose a lane with Up/Down and rotate the crates with A. Left speeds up; B can slow a cart once.','うえ・したで レーン、Aで はこの じゅんを かえる。ひだりで すすみ、Bで いちど おくらせる。'),
  genre:'logic',icon:'crystal',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WARP_SHUTTLE_SPRINT_KEY,chapter:8,game:{id:'pocket-warp-shuttle-sprint',
  title:loc('放課後 はたおり急行','Warp Shuttle Sprint','ほうかご はたおりきゅうこう'),
  cue:loc('左右でかぎを動かし、Bで幅を合わせ、Aを長押しして通過の瞬間をとらえる。','Move the hooks with left/right, set the width with B, and hold A through the actual arrival.','ひだり・みぎで かぎを うごかし、Bで はばを きめる。とおる ときに Aを おしつづける。'),
  genre:'motion',icon:'wind',seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:MOSSLIGHT_BREATH_SURVEY_KEY,chapter:8,game:{id:"pocket-mosslight-breath-survey",
  title:loc("ひかり苔の息つぎ","Mosslight Breath Survey","ひかりごけの いきつぎ"),
  cue:loc("十字で移動。苔でBを押すと移動中も空気が増える。印と出口ではA。","Move with the D-pad, tap moss with B, then use A at marks and the exit.","じゅうじで うごく。こけで B。しるしと でぐちで A。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SUNBEAM_CROSSING_GUIDE_KEY,chapter:8,game:{id:"pocket-sunbeam-crossing-guide",
  title:loc("ひだまり横断サポート","Sunbeam Crossing Guide","ひだまり おうだん サポート"),
  cue:loc("上下で友だち、左右で目印。Aで送り出し、Bで一時停止の合図。","Choose a friend up/down, set a mark left/right, send with A. B signals traffic to briefly stop.","うえ・したで ともだち、ひだり・みぎで めじるし。Aで おくる。Bで とまれ。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KANA_TRAIL_TICKETS_KEY,chapter:8,game:{id:"pocket-kana-trail-tickets",
  title:loc("ことばの探検きっぷ","Kana Trail Tickets","ことばの たんけん きっぷ"),
  cue:loc("十字でことばを探し、Bで向きを変え、Aで切符に押す。","Find the word using the D-pad, use B to turn the strip and A for a real stamp.","じゅうじで ことばを さがす。Bで むき、Aで きっぷに おす。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WINDOWLIGHT_PHOTO_RUN_KEY,chapter:8,game:{id:"pocket-windowlight-photo-run",
  title:loc("放課後 車窓カメラ","Windowlight Photo Run","ほうかご しゃそうカメラ"),
  cue:loc("十字でカメラを動かし、Bで近景・遠景。被写体が合ったらA。","Move the view with the D-pad, change depth with B and take the actual picture with A.","じゅうじで カメラを うごかす。Bで ちかく・とおく。あったら A。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:RIDGE_ROPE_PARTNERS_KEY,chapter:8,game:{id:"pocket-ridge-rope-partners",
  title:loc("峠のふたりロープ","Ridge Rope Partners","とうげの ふたりロープ"),
  cue:loc("十字で足場を下見、Aで歩く、Bで交代。ロープが張ったら相棒を近づける。","Preview with the D-pad, step with A, switch with B. Bring your partner closer if the rope is taut.","じゅうじで したみ、Aで あるく、Bで こうたい。ロープが はったら あいぼうを ちかづける。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ARCANE_PANEL_BOWL_KEY,chapter:8,game:{id:"pocket-arcane-panel-bowl",
  title:loc("魔法科 パネルボウル","Arcane Panel Bowl","まほうか パネル ボウル"),
  cue:loc("十字でレーンと曲がりを調整し、Bで球を切り替えてAで投げる。","Aim lane and curl with the D-pad, switch the ball with B, and shoot with A.","じゅうじで レーンと まがり、Bで たまを えらぶ。Aで なげる。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ARROW_LIFT_COURIER_KEY,chapter:8,game:{id:"pocket-arrow-lift-courier",
  title:loc("矢印リフトの灯り便","Arrow Lift Courier","やじるしリフトの あかりびん"),
  cue:loc("十字で足場を歩き、Bで乗った矢印リフトを動かす。Aで地図を確認。","Walk with the D-pad, use B to move the lift you're riding, and A to inspect the route.","じゅうじで あるく。のった リフトは Bで うごく。Aで ちず。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:POLARIS_COIL_FERRY_KEY,chapter:8,game:{id:"pocket-polaris-coil-ferry",
  title:loc("放課後 磁石の星ふね","Polaris Coil Ferry","ほうかご じしゃくの ほしぶね"),
  cue:loc("十字で磁石を動かし、Aを押して引き寄せ・反発を起こす。Bで極を反転。","Move the coil with the D-pad, hold A for force, and flip its polarity with B.","じゅうじで じしゃくを うごかす。Aを おして ひきよせ、Bで きょくを かえる。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:MOONSHADE_CLEARANCE_HALL_KEY,chapter:8,game:{id:"pocket-moonshade-clearance-hall",
  title:loc("月かげのくぐり回廊","Moonshade Clearance Hall","つきかげの くぐりろうか"),
  cue:loc("十字で歩き、Bでかがむ・立つ。標本台で立ち、Aで印を押す。","Walk with the D-pad, duck or stand with B, stamp upright with A.","じゅうじで あるく。Bで かがむ・たつ。たって Aで しるし。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STARHOUSE_LIFT_KEEPER_KEY,chapter:8,game:{id:"pocket-starhouse-lift-keeper",
  title:loc("星の温室 リフト係","Starhouse Lift Keeper","ほしの おんしつ リフトがかり"),
  cue:loc("十字で光の位置、Aで持ち上げ、Bを押しながら横へ運ぶ。","Align the beam with the D-pad, hold A to lift, and hold B while shifting sideways.","じゅうじで ひかり、Aで うかし、Bを おして よこへ。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:GLAZE_STAMP_GUILD_KEY,chapter:8,game:{id:"pocket-glaze-stamp-guild",
  title:loc("いろつやの三連工房","Glaze Stamp Guild","いろつやの さんれんこうぼう"),
  cue:loc("十字で釉薬タイルを選び、Bと方向で入れ替える。Aで見本。","Choose a tile with the D-pad, arm with B then swap toward a neighbour. A shows the stencil.","じゅうじで えらび、Bと ほうこうで いれかえ。Aで みほん。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ECHO_DIAL_RECEIVER_KEY,chapter:8,game:{id:"pocket-echo-dial-receiver",
  title:loc("放課後 こだま受信局","Echo Dial Receiver","ほうかご こだまじゅしんきょく"),
  cue:loc("左右で周波数、上下で波のズレ。Aで微調整、Bを押して受信。","Tune frequency left/right and phase up/down, hold A for fine control and B to receive.","さゆうで しゅうはすう、じょうげで なみ。Aで こまかく、Bで じゅしん。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:SALTWIND_BARTER_PORTS_KEY,chapter:8,game:{id:"pocket-saltwind-barter-ports",
  title:loc("しおかぜの交換港","Saltwind Barter Ports","しおかぜの こうかんみなと"),
  cue:loc("十字で小舟、Bで荷物、Aで港の交換や灯台へのお届け。","Sail with the D-pad, choose cargo with B, trade or deliver with A.","じゅうじで こぶね。Bで にもつ。Aで こうかん・おとどけ。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SPECIMEN_SCALE_BENCH_KEY,chapter:8,game:{id:"pocket-specimen-scale-bench",
  title:loc("標本てんびん工房","Specimen Scale Bench","ひょうほん てんびん こうぼう"),
  cue:loc("十字とAでおもりを置く。釣り合いを見てBを押し測る。","Choose and hang weights with the D-pad and A. Hold B to verify a settled balance.","じゅうじと Aで おもり。つりあったら Bを おして はかる。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SUNBEAM_MARBLE_WORKS_KEY,chapter:8,game:{id:"pocket-sunbeam-marble-works",
  title:loc("木もれ日のビー玉工房","Sunbeam Marble Works","こもれびの びーだまこうぼう"),
  cue:loc("十字で向きとレーン、Bでばねを設定しAで落とす。","Choose the lane and adjust the spring with the D-pad and B, then drop with A.","じゅうじで レーン。Bで ばね、Aで おとす。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CHALK_DRIFT_RELAY_KEY,chapter:8,game:{id:"pocket-chalk-drift-relay",
  title:loc("放課後 チョークドリフト","Chalk Drift Relay","ほうかご チョークドリフト"),
  cue:loc("十字で向き、Aで加速。Bを押してチョークを引きながらゲートを通る。","Steer with the D-pad, accelerate with A and hold B to leave chalk through a gate.","じゅうじで むき、Aで かそく。Bを おして チョークを ひく。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},

 {key:COMPASS_TURN_OBSERVATORY_KEY,chapter:8,game:{id:"pocket-compass-turn-observatory",
  title:loc("方位のねじれ観測所","Compass Turn Observatory","ほういの ねじれ かんそくじょ"),
  cue:loc("回転盤に入ると十字の向きが変わる。Aで観測、Bで確認。","Step onto a turntable to rotate the controls. A surveys; B previews.","かいてんばんで むきが かわる。Aで かんそく。Bで かくにん。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STAR_LANTERN_ESCORT_KEY,chapter:8,game:{id:"pocket-star-lantern-escort",
  title:loc("星あかりの引率ノート","Star Lantern Escort Roll","ほしあかりの いんそつノート"),
  cue:loc("触れて仲間に。Aで早足、Bを押して待つ。","Touch to recruit a friend. Hold A to dash or B to wait.","ふれて なかまに。Aで はやあし、Bで まつ。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:THERMAL_SPECIMEN_TRAIL_KEY,chapter:8,game:{id:"pocket-thermal-specimen-trail",
  title:loc("湯けむりの標本道","Thermal Specimen Trail","ゆけむりの ひょうほんみち"),
  cue:loc("Bで旗、Aで調査。白い数字を手がかりに。","Mark with B, survey with A. Use the white heat clues.","Bで はた、Aで しらべる。すうじが ヒント。"),
  genre:"logic",icon:"crystal",seconds:28,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PAPERWING_FORMATION_KEY,chapter:8,game:{id:"pocket-paperwing-formation",
  title:loc("紙羽の編隊ひろば","Paperwing Formation Lab","かみばねの へんたい ひろば"),
  cue:loc("A・Bで紙の鳥を先導、十字で飛ぶ。","Guide the birds with A and B. Fly with the D-pad.","AとBで かみの とり、じゅうじで とぶ。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ICICLE_TRAY_KEEPER_KEY,chapter:8,game:{id:"pocket-icicle-tray-keeper",
  title:loc("つらら棚の受け皿係","Icicle Tray Keeper","つららだなの うけざらがかり"),
  cue:loc("十字で支えを選び、Aで外す。Bと左右で受け皿を動かす。","D-pad selects supports; A unclips. Hold B + left/right to move the tray.","じゅうじで ささえ、Aで はずす。Bと さゆうで うけざらを うごかす。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CAMPUS_CART_SURVEY_KEY,chapter:8,game:{id:"pocket-campus-cart-survey",
  title:loc("校庭カートの観測路","Campus Cart Survey Trail","こうていカートの かんそくろ"),
  cue:loc("十字で移動、Aで乗り降り、Bで順番に記録。","D-pad moves, A boards or parks, B logs the current stop.","じゅうじで いどう、Aで のりおり、Bで きろく。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CONSTELLATION_JUNCTION_KEY,chapter:8,game:{id:"pocket-constellation-junction",
  title:loc("星座の分岐工房","Constellation Junction Lab","せいざの ぶんき こうぼう"),
  cue:loc("左右で継ぎ口、上下で札。Aでつなぎ、Bで反転。","Left/right picks a port; up/down a tile. A attaches, B flips.","さゆうで つぎぐち、じょうげで ふだ。Aで つなぎ、Bで はんてん。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PULSE_RAIL_OBSERVATORY_KEY,chapter:8,game:{id:"pocket-pulse-rail-observatory",
  title:loc("光のレール観測所","Pulse Rail Observatory","ひかりの レール かんそくじょ"),
  cue:loc("Aで反転、Bで線路切替。上の充電台を通ると光る。","A reverses; B changes tracks. Cross the upper charger for a pulse.","Aで はんてん、Bで レールを かえる。うえで じゅうでん。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TRAIT_SORTING_DESK_KEY,chapter:8,game:{id:"pocket-trait-sorting-desk",
  title:loc("三つのしるし分け","Three-Trait Sorting Desk","みっつの しるしわけ"),
  cue:loc("上下で行、左右で札。Aで置き、Bで特徴や検査。","Up/down selects a row, left/right a card. A places; B changes traits or inspects.","じょうげで ぎょう、さゆうで ふだ。Aで おく。Bで しるしや けんさ。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BEATSTAMP_WORKSHOP_KEY,chapter:8,game:{id:"pocket-beatstamp-workshop",
  title:loc("譜面の予約スタンプ","Beatstamp Workshop","ふめんの よやく スタンプ"),
  cue:loc("十字で譜面を予約。光った拍でA、Bで取り消し。","Queue with the D-pad. A seals on the glow; B cancels.","じゅうじで よやく。ひかる はくで A、Bで とりけし。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SHADOW_WINDOW_SURVEY_KEY,chapter:8,game:{id:"pocket-shadow-window-survey",
  title:loc("影窓の二方向測量","Shadow Window Survey","かげまどの にほうこう そくりょう"),
  cue:loc("十字で移動。てこでB、明るい窓でA。","Move with the D-pad. B works the lever; A records a clear view.","じゅうじで いどう。てこで B、あかるい まどで A。"),
  genre:"logic",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WATER_STOP_HATCHES_KEY,chapter:8,game:{id:"pocket-water-stop-hatches",
  title:loc("給水便の停車ハッチ","Water Stop Hatches","きゅうすいびんの ていしゃハッチ"),
  cue:loc("十字で移動。Aで停車、Bで給水。満タンまで待つ。","Drive with the D-pad. A parks, B pumps. Wait for both bars.","じゅうじで いどう。Aで とめる、Bで きゅうすい。いっぱいまで まとう。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WHITE_STAIR_MODEL_ROOM_KEY,chapter:8,game:{id:"pocket-white-stair-model-room",
  title:loc("白い階段の模型室","White Stair Model Room","しろい かいだんの もけいしつ"),
  cue:loc("左右で歩く。上下でクレーン、Aで落とす。目印の高さでB。","Left/right walks, up/down moves the crane, A drops. B records at the marked height.","さゆうで あるく。じょうげで クレーン、Aで おとす。めじるしの たかさで B。"),
  genre:"logic",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:REFLECTION_CLUB_RELAY_KEY,chapter:8,game:{id:"pocket-reflection-club-relay",
  title:loc("反射クラブ・往復パス","Reflection Club Relay","はんしゃ クラブ・おうふく パス"),
  cue:loc("左右で返球台を選び、上下で動かす。返球は左A、右B。","Left/right selects a paddle, up/down moves it. Return with A on the left and B on the right.","さゆうで だいを えらび、じょうげで うごかす。ひだり A、みぎ Bで かえす。"),
  genre:"motion",icon:"target",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CLIMATE_TRAY_LAB_KEY,chapter:8,game:{id:"pocket-climate-tray-lab",
  title:loc("温湿トレーの保護実習","Climate Tray Lab","おんしつ トレーの ほごじっしゅう"),
  cue:loc("十字で移動。交換台でAで保護シートを付け替え、温室でB。","Move with the D-pad. A reassigns the covers at a bench; B delivers at the greenhouse.","じゅうじで いどう。だいで A、シートを つけかえ、おんしつで B。"),
  genre:"logic",icon:"crystal",seconds:45,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ART_SUPPLY_LOT_KEY,chapter:8,game:{id:"pocket-art-supply-lot",
  title:loc("図工便の予算ロット","Art Supply Lot","ずこうびんの よさんロット"),
  cue:loc("上下で材料、左右で束。Aで入れ、Bで戻し、確定でA。","Up/down selects a material and left/right a pack. A adds, B returns; submit at Seal with A.","じょうげで ざいりょう、さゆうで たば。Aで いれ、Bで もどす。けっていで A。"),
  genre:"logic",icon:"crystal",seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WASHI_CREASE_COURIER_KEY,chapter:8,game:{id:"pocket-washi-crease-courier",
  title:loc("和紙の折り筋便","Washi Crease Courier","わしの おりすじびん"),
  cue:loc("十字で進む。折り筋でA、しるしの順番を見て出口へ。","Move with the D-pad. Fold with A and follow the stamp order.","じゅうじで すすむ。おりすじで A、しるしの じゅんに でぐちへ。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FAN_DOOR_CONSERVATORY_KEY,chapter:8,game:{id:"pocket-fan-door-conservatory",
  title:loc("温室の扇戸回廊","Fan Door Conservatory","おんしつの おうぎどかいろう"),
  cue:loc("十字で移動。A/Bで扉を回す。扉の外ではBで苗を持つ・届ける。","D-pad moves. A/B turn a gate; away from the pad, B carries or delivers.","じゅうじで いどう。A/Bで とびらを まわす。とびらの そとで B、なえを はこぶ。"),
  genre:"logic",icon:"crystal",seconds:38,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CLOUD_HEIGHT_CONTROL_KEY,chapter:8,game:{id:"pocket-cloud-height-control",
  title:loc("くもの高さ管制","Cloud Height Control","くもの たかさかんせい"),
  cue:loc("上下で開口へ。雲と同じか上ならA、下ならB。右で通過。","Align up/down. A if level with or above the cloud, B if below; fly right through.","じょうげで あなへ。くもと おなじか うえなら A、したなら B。みぎで とおる。"),
  genre:"motion",icon:"target",seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:GREENHOUSE_SWITCH_CARTS_KEY,chapter:8,game:{id:"pocket-greenhouse-switch-carts",
  title:loc("温室の席替え台車","Greenhouse Switch Carts","おんしつの せきがえだいしゃ"),
  cue:loc("十字で移動。Aで押す。矢印の場所でBを押すと台車が入れ替わる。","Move with the D-pad. A pushes. B swaps carts when the arrows line up.","じゅうじで いどう。Aで おす。やじるしの ばしょで B、だいしゃが かわる。"),
  genre:"logic",icon:"crystal",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SKYBRIDGE_SORT_SPRINT_KEY,chapter:8,game:{id:"pocket-skybridge-sort-sprint",
  title:loc("空橋の仕分け便","Skybridge Sort Sprint","そらばしの しわけびん"),
  cue:loc("上下で段、左右で位置。A/Bで加減速。荷札の速度表示に合わせよう。","Up/down changes deck; left/right shifts. A/B sets pace. Match each tag gate's speed band.","じょうげで だん、さゆうで ばしょ。AとBで はやさを かえよう。"),
  genre:"motion",icon:"wind",seconds:15,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WORD_SPECIMENS_KEY,chapter:8,game:{id:"pocket-word-specimens",
  title:loc("ことば標本室・ならべ札","Word Specimen Room","ことば ひょうほんしつ・ならべふだ"),
  cue:loc("左右で札を選ぶ。上で取り、下で戻す。Aで提出、Bで全戻し。","Left/right: choose a tile. Up takes it, down returns it. A submits; B clears.","さゆうで ふだを えらぶ。うえで とる。したで もどす。Aで おくる。Bで ぜんぶ もどす。"),
  genre:"logic",icon:"crystal",seconds:18,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KOMOREBI_CLINIC_KEY,chapter:8,game:{id:"pocket-komorebi-clinic",
  title:loc("こもれび保健室","Komorebi Clinic","こもれび ほけんしつ"),
  cue:loc("左右で歩き、上下で道具を選ぶ。A長押しで手当て、左棚でB補充。","Walk left/right. Up/down selects. Hold A to care; B refills at the left shelf.","さゆうで あるく。じょうげで どうぐ。Aを ながおし。ひだりの たなで Bで ほきゅう。"),
  genre:"logic",icon:"crystal",seconds:23,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:GEAR_RESCUE_KEY,chapter:8,game:{id:"pocket-gear-rescue",
  title:loc("テクノ工房のギア救助","Gear Rescue Workshop","テクノこうぼうの ギアきゅうじょ"),
  cue:loc("左右で移動、Bでジャンプ。光る修復口に向いてA。","Move left/right, jump with B. Aim at the glowing receiver and press A.","さゆうで いどう。Bで ジャンプ。ひかる くちへ むいて A。"),
  genre:"motion",icon:"target",seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WINDTUNNEL_WEATHER_COURIER_KEY,chapter:8,game:{id:"pocket-windtunnel-weather-courier",
  title:loc("風洞の測風便","Wind-Tunnel Weather Courier","ふうどうの そくふうびん"),
  cue:loc("Bを長押しで上昇、離すと下降。Aで減速。リングの中央を通ろう。","Hold B to climb, release to sink. Hold A to brake. Fly through the ring centres.","Bを おすと のぼる。はなすと おりる。Aで げんそく。まんなかを とおろう。"),
  genre:"motion",icon:"wind",seconds:15,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WALL_GLOW_SKATING_KEY,chapter:8,game:{id:"pocket-wall-glow-skating",
  title:loc("ひかるかべスケート","Wall-Glow Skating","ひかるかべ スケート"),
  cue:loc("十字で進む。Aで強く蹴り、光る印へ向けて壁に当たる。全部点灯したら、中央マットでBを押し続けて止まろう。","Steer with the D-pad, kick with A and rebound at the marked wall. Once all marks light up, hold B to stop on the center mat.","じゅうじで すすむ。Aで つよく けり、ひかる しるしの かべに あたる。ぜんぶ ひかったら、まんなかで Bを おして とまろう。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DISPLAY_SHELF_KEY,chapter:8,game:{id:"pocket-display-shelf",
  title:loc("図工室・かざり棚","Display Shelf Studio","ずこうしつ・かざりだな"),
  cue:loc("左右で場所、上下で飾り。Aで検品、Bで見直す。","Left/right picks a slot; up/down changes its mark. A checks; B reviews.","さゆうで ばしょ、じょうげで かざり。Aで けんぴん、Bで みなおす。"),
  genre:"logic",icon:"crystal",seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WATERLAB_PULSE_LINE_KEY,chapter:8,game:{id:"pocket-waterlab-pulse-line",
  title:loc("水質実験のパルス水路","Water Lab Pulse Line","すいしつ じっけんの パルスすいろ"),
  cue:loc("十字で移動、Aで次の管を置く、Bで水を1マス送る。ろ過槽と弁を通そう。","D-pad: move. A: lay the next pipe. B: pump one cell. Use the filter and valve.","じゅうじで いどう。Aで つぎの くだを おく。Bで みずを 1マス おくる。"),
  genre:"logic",icon:"crystal",seconds:27,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MICROCHECKERS_CROWN_PATH_KEY,chapter:8,game:{id:"pocket-microcheckers-crown-path",
  title:loc("マイクロチェッカー・王冠の小径","MicroCheckers: Crown Path","マイクロチェッカー・おうかんの こみち"),
  cue:loc("十字でカーソル。Bで駒と行き先、Aで解除。飛び越せる相手がいるときは必ず取ろう。","D-pad: move cursor. B selects piece and destination; A cancels. Captures are mandatory.","じゅうじで えらぶ。Bで こまと いきさき、Aで とりけし。とれる こまは かならず とろう。"),
  genre:"logic",icon:"crystal",seconds:35,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SINGLE_ENNEAD_STARCARD_KEY,chapter:8,game:{id:"pocket-single-ennead-starcard",
  title:loc("シングル・エネアド 星札の盤","Single Ennead: Starcard Court","シングル・エネアド ほしふだの ばん"),
  cue:loc("札を十字キーで選び、Aで決定。空きマスへ移動してA。向かい合う辺の数が強ければ札を獲得。手札込みの多数で勝利。Bで札選択へ。","Choose a card using the D-pad, press A, then move and place it in an empty space. Compare touching edges to capture cards. Most cards, including hand, wins. B backs up.","ふだを えらびA、あきマスに うごかして A。むかいあう へんの かずが つよいと ふだを とる。てふだも ふくめ おおいほうの かち。Bで もどる。"),
  genre:"logic",icon:"crystal",seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LOVE_RUSH_HEART_COURIER_KEY,chapter:8,game:{id:"pocket-love-rush-heart-courier",
  title:loc("ラブラッシュ・ハート便","LoveRush: Heart Courier","ラブラッシュ・ハートびん"),
  cue:loc("十字で飛行。Aで光パルス、Bで停止・再開。ハートに光を当てないで。","D-pad: fly. A: light pulse. B: pause or resume. Do not hit hearts.","じゅうじで とぶ。Aで ひかり、Bで とまる。ハートには あてないで。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CYBER_SYMBOL_GRID_KEY,chapter:8,game:{id:"pocket-cyber-symbol-grid",
  title:loc("サイバーコード・放課後の符号盤","CyberHack: Symbol Grid Workshop","サイバーコード・ほうかごの ふごうばん"),
  cue:loc("横→縦→横の順に符号を選ぶ。Aで記録、Bで目標確認。使ったマスは再利用できない。","Alternate row and column. A adds a symbol, B reviews goals. A used cell cannot be picked again.","よこ、たて、よこの じゅんに えらぶ。Aで きろく、Bで もくひょう。つかった マスは つかえない。"),
  genre:"logic",icon:"crystal",seconds:26,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TRES_NUMBER_TILE_MERGE_KEY,chapter:8,game:{id:"pocket-tres-number-tile-merge",
  title:loc("トレス・数札の合体工房","Tres: Number Tile Merge","トレス・すうふだの がったいこうぼう"),
  cue:loc("十字で全札を1マス移動。1と2、または同じ3以上が合体。動いた列の端に次の札。Aでルール、Bで閉じる。","D-pad: slide one square. Merge 1+2 or equal 3+. Next tile enters a moved lane. A: rules; B: close.","じゅうじで ふだを 1マス ずらす。1と2、3いじょうの おなじ かずを あわせる。うごいた れつに つぎの ふだ。Aで ルール、Bで とじる。"),
  genre:"logic",icon:"crystal",seconds:18,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:OBS_PULSE_REVERSAL_KEY,chapter:8,game:{id:"pocket-obs-pulse-reversal",
  title:loc("OBS・反転光便","OBS: Pulse Reversal Courier","OBS・はんてん ひかりびん"),
  cue:loc("自動で上下に動く。Aで反転と送光が同時。光の空きがないときは待とう。","The sensor moves vertically. A reverses and sends light together. Wait when both pulse slots are busy.","じどうで じょうげ。Aで はんてんと ひかり。ふたつ とちゅうなら まとう。"),
  genre:"motion",icon:"wind",seconds:14,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BRIDGE_BUILDER_SKYWAY_KEY,chapter:8,game:{id:"pocket-bridge-builder-skyway",
  title:loc("ブリッジビルダー 放課後の連絡橋","Bridge Builder: After-school Skyway","ブリッジビルダー ほうかごの れんらくきょう"),
  cue:loc("Aを長押しして橋を伸ばし、離して架ける。先端を対岸に合わせて自動で渡ろう。2回連続で渡ればクリア。","Hold A to extend, release to lay the bridge. Land its tip on the next ledge to cross automatically. Cross twice in a row.","Aを ながおしして はしを のばし、はなして かける。さきを むこうに あわせよう。2かい つづけて わたれば クリア。"),
  genre:"motion",icon:"wind",seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KEYKAT_IT_UPTIME_DESK_KEY,chapter:8,game:{id:"pocket-keykat-it-uptime-desk",
  title:loc("まなび端末の稼働デスク","KeyKat IT: Uptime Desk","まなびたんまつの かどうデスク"),
  cue:loc("十字で端末を選ぶ。故障したらAで電源オフ、Bでオン。稼働率25%以上を保とう。","D-pad: select a terminal. A powers off a fault; B boots an off terminal. Keep at least 25% working.","じゅうじで たんまつを えらぶ。こしょうしたら Aで オフ、Bで オン。25% いじょうを まもろう。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LEWORD_VOCABULARY_KEY,chapter:8,game:{id:"pocket-leword-vocabulary",
  title:loc("ルワード・ことばの観測室","LeWord: Vocabulary Lab","ルワード・ことばの かんそくしつ"),
  cue:loc("十字で文字を選びAで追加。5文字になったらAで提出。Bで消去、空欄でBは候補一覧。","D-pad selects letters; A adds or submits five. B erases; B on empty shows the bank.","じゅうじで もじを えらびAで いれる。5もじでA。Bで けす、からでBは こうほ。"),
  genre:"logic",icon:"crystal",seconds:40,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TICTAC_CURLY_STAR_LINES_KEY,chapter:8,game:{id:"pocket-tictaccurly-star-lines",
  title:loc("チックタックカーリー 放課後の星ならべ","TicTacCurly: After-school Star Lines","チックタックカーリー ほうかごの ほしならべ"),
  cue:loc("十字で場所を選び、Aで星を置く。月より先に縦・横・ななめに3つをそろえよう。","D-pad selects; A places a star. Make three in a row, column or diagonal before the moons.","じゅうじで ばしょを えらび、Aで ほしを おく。つきより さきに たて・よこ・ななめに 3つ。"),
  genre:"logic",icon:"crystal",seconds:18,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BOUNCE_GRAVITY_OBSERVATORY_KEY,chapter:8,game:{id:"pocket-bounce-gravity-observatory",
  title:loc("バウンス反重力観測室","Bounce Gravity Observatory","バウンス はんじゅうりょく かんそくしつ"),
  cue:loc("左右で加速、Bで制動。壁・床に当たった後Aでジャンプ。床・天井の印を2つ踏んで出口へ。","Left/right accelerate, B brakes; A jumps after rebounds. Land on two alternating seals and the exit!","さゆうで かそく、Bで ブレーキ。はねたら Aで ジャンプ。しるし 2つ と でぐちへ！"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CRATE_TERRACE_WORKSHOP_KEY,chapter:8,game:{id:"pocket-crate-terrace-workshop",
  title:loc("立体工房の箱運び","Terrace Crate Workshop","りったいこうぼうの はこはこび"),
  cue:loc("十字：移動、A：視点回転、B＋十字：箱を押す（同じ高さか一段下）。","D-pad: move; A: rotate; hold B + D-pad to push level/down one step.","じゅうじ：いどう、A：むきを かえる、B＋じゅうじ：はこを おす（おなじ たかさか ひとつ した）。"),
  genre:"logic",icon:"crystal",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PIPES_STARLIGHT_CONDUIT_KEY,chapter:8,game:{id:"pocket-pipes-starlight-conduit",
  title:loc("パイプス 星あかり水路","Pipes: Starlight Conduit","パイプス ほしあかり すいろ"),
  cue:loc("Aで端点を選び、十字で同じ印へ線を引く。Bで消去。交差・違う印にぶつかるとミス。3回で失敗。","A selects an endpoint; draw to the same mark. B erases. A crossing or wrong mark is a fault; three faults end the trial.","Aで しるしを えらび、じゅうじで おなじ しるしへ。Bで けす。せんや ちがう しるしに ぶつかると ミス。3かいで おわり。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LIFT_PULSE_RELAY_KEY,chapter:8,game:{id:"pocket-lift-pulse-relay",
  title:loc("浮力パルス往復リレー","Lift Pulse Relay","ふりょくパルス おうふくリレー"),
  cue:loc("Aだけで浮上。左右に動く受け台に4回連続で当てよう。","Use only A to lift. Hit the automatically moving left/right rails four times.","Aだけで うかぶ。うごく ひだり・みぎの だいに 4かい あてよう！"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:NIGHTLIGHT_INSPECTION_KEY,chapter:8,game:{id:"pocket-nightlight-inspection",
  title:loc("夜間照明点検","Nightlight Inspection","やかん しょうめい てんけん"),
  cue:loc("十字：移動、A：中心と上下左右を反転、B：反転位置の確認。手数内に全消灯。","D-pad: move; A: flip center and orthogonal neighbors; B: preview. All lights off within budget.","じゅうじ：いどう、A：まんなかと となりを かえる、B：かえる ばしょを みる。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:CRYSTAL_DRIFT_KEY,chapter:8,game:{id:"pocket-crystal-drift",
  title:loc("結晶洞の探査便","Crystal Drift Survey","けっしょうどうの たんさびん"),
  cue:loc("十字で土を掘り進む。落ちてくる石・結晶、巡回する生物に注意。横へ石を押せる。","D-pad: dig. Avoid falling stones and gems, and roaming cave creatures. Push stones sideways.","じゅうじで つちを ほる。おちる いし・けっしょうと、うごく むしに ちゅうい。"),
  genre:"motion",icon:"gem",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PRISM_BALL_LAB_KEY,chapter:8,game:{id:"pocket-prism-ball-lab",
  title:loc("ダイヤモンズ 虹球実験室","Diamonds: Prism Ball Lab","ダイヤモンズ にじたま じっけんしつ"),
  cue:loc("左右で跳ねる球を操る。枠の模様で球を変え、同じ模様の結晶を消す。全部消したら封印へ。危険マスに注意。","Left/right steer the bouncing ball. Touch outlined marks to change its pattern, clear matching crystals, then touch the final seal. Avoid hazards.","ひだりみぎで たまを うごかす。わくの もように ふれて、たまを かえる。おなじ もようを けし、さいごに でぐちへ。"),
  genre:"logic",icon:"crystal",seconds:25,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:NEWBLOCKS_ATELIER_ROWS_KEY,chapter:8,game:{id:"pocket-newblocks-atelier-rows",
  title:loc("ニューブロックス 工房の一列","New Blocks: Atelier Rows","ニューブロックス こうぼうの いちれつ"),
  cue:loc("左右で1マスを動かし、下・A・Bですぐ落とす。横一列をそろえよう。天井まで積むと失敗。","Move a block left/right; Down, A or B drops it. Clear one full row. Stacking to the top loses.","ひだり・みぎで うごかし、した・A・Bで おとす。よこ1れつを そろえよう。いちばん うえまで つむと しっぱい。"),
  genre:"logic",icon:"crystal",seconds:18,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SEED_TRAIN_OBSERVATORY_KEY,chapter:8,game:{id:"pocket-seed-train-observatory",
  title:loc("ミリピード 種子列の観測所","Millipe: Seed-Train Observatory","ミリピード しゅしれつの かんそくじょ"),
  cue:loc("上下で移動、Aで光パルス。種子列を分けながらすべての種を回収しよう。左端に到達されると耐久が減る。","Up/down moves, A sends light. Split the seed train and recover every seed; arrivals at the left cost durability.","じょうげで いどう、Aで ひかり。れつを わけて たねを ぜんぶ あつめよう。ひだりに こられると たいきゅうが へる。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KEYWAY_ARCHIVE_KEY,chapter:8,game:{id:"pocket-keyway-archive",
  title:loc("ザ・クロール 鍵道の書庫","The Crawl: Keyway Archive","ザ・クロール かぎみちの しょこ"),
  cue:loc("左右：移動、A：跳ぶ、上下：上段の縦扉、B：地図。開いた扉は鍵なしで戻れる。","Left/right: move; A: jump; up/down: upper doors; B: map. Open doors stay open.","ひだりみぎ：いどう、A：ジャンプ、うえした：うえの とびら、B：ちず。あいた とびらは かぎなし。"),
  genre:"motion",icon:"gem",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DEWDROP_COLONY_KEY,chapter:8,game:{id:"pocket-dewdrop-colony",
  title:loc("オーブス 露玉の群生","Orbs: Dewdrop Colony","オーブス つゆだまの ぐんせい"),
  cue:loc("十字で移動して小さな粒を吸収。Bで分裂モード、十字で光の向き、Aで光を送る。Bで吸収に戻る。大きな粒に注意！","D-pad: move and absorb smaller drops. B: divide; D-pad aims light, A sends it. B returns to absorption. Avoid larger drops.","じゅうじで ちいさい たまを すう。Bで わける、じゅうじで ひかりの むき、Aで ひかり。Bで すう。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MICROCITY_CAMPUS_GRID_KEY,chapter:8,game:{id:"pocket-microcity-campus-grid",
  title:loc("マイクロシティ 学びの街区","MicroCity: Campus Grid","マイクロシティ まなびの がいく"),
  cue:loc("Bで電線・消防・住宅・撤去・年度を切替、Aで実行。発電所から住宅2軒と消防・学校を給電。学校を守り人口8人に。","B cycles wire, fire station, home, clear and year; A acts. Power two homes, the fire station and school. Protect the school and grow to 8 residents.","Bで でんせん・しょうぼう・いえ・かたづけ・ねんど、Aで けってい。2つの いえと しょうぼう・がっこうを つなぐ。8人に ふやそう。"),
  genre:"logic",icon:"crystal",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LANTERN_SHELTER_KEY,chapter:8,game:{id:"pocket-lantern-shelter",
  title:loc("ナイトレイド 雨灯の温室","Night Raid: Lantern Shelter","ナイトレイド あめあかりの おんしつ"),
  cue:loc("十字で位置、Aで浄化光。開いている温室の数だけ同時発動できる。花粉が降り終わるまで温室を1つ以上守ろう。","D-pad positions the light; A lights a glow. Open shelters set the available lights. Keep at least one open until all pollen settles.","じゅうじで いち、Aで ひかり。あいている おんしつの かずだけ ともせる。かふんが おわるまで 1つは まもろう。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SEED_BOUNCE_RESCUE_KEY,chapter:8,game:{id:"pocket-seed-bounce-rescue",
  title:loc("ファイアパニック 木の実の跳ね橋","Fire Panic: Seed Bounce Rescue","ファイアパニック きのみの はねはし"),
  cue:loc("左右でネットを動かし、実を3回受け止める。Aは右、Bは左。3つ落とすと失敗。","Move the net left/right (A right, B left). Bounce each seed three times. Three drops end play.","ひだりみぎで ネットを うごかす。Aは みぎ、Bは ひだり。3かい はねる。3つ おとすと おわり。"),
  genre:"motion",icon:"wind",seconds:16,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:JUMPING_JACK_WINDGATE_KEY,chapter:8,game:{id:"pocket-jumping-jack-windgate",
  title:loc("ジャンピングジャック 風穴の塔","Jumping Jack: Windgate Tower","ジャンピングジャック かざあなの とう"),
  cue:loc("左右で移動、頭上の穴でAジャンプ。動く穴を抜けて3層上へ。落下で気絶し、最下段に落ちると失敗。","Move left/right, jump with A under moving openings. Climb three floors. Falling stuns; hitting the bottom loses.","ひだり・みぎで いどう。あたまの うえの あなで Aジャンプ。うごく あなを ぬけて 3そう うえへ。おちて きぜつし、いちばん したで しっぱい。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PRISM_CARGO_PATH_KEY,chapter:8,game:{id:"pocket-prism-cargo-path",
  title:loc("光台の水路工房","Prism Cargo Path","ひかりだいの すいろこうぼう"),
  cue:loc("十字で移動・向き。Aで光を送り資材を押す。Bで光路を予告。鏡で曲げ、資材を水に入れて橋をつくり出口へ。","D-pad: move/face. A: send light to shift cargo. B: preview. Bend light with mirrors; move cargo into water to bridge it.","じゅうじで いどう、むき。Aで ひかり、Bで ひかりの みち。かがみで まげ、はしを つくって、でぐちへ。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SKY_HARVEST_KEY,chapter:8,game:{id:"pocket-sky-harvest",
  title:loc("スカイハーベスト 落ち葉採集隊","Sky Harvest: Falling Canopies","スカイハーベスト おちば さいしゅうたい"),
  cue:loc("左右で移動。A長押しで左、Bで右へ伸ばす。離すと縮む。高得点は高い採集！ 落下で床が崩れる。","Move left/right. Hold A: claw left, B: right; release to retract. Catch high. Misses break floor panels.","ひだりみぎで うごく。Aで ひだり、Bで みぎに のびる。はなすと ちぢむ。たかく とる。おとすと ゆかが くずれる。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TRI_FORM_RELAY_KEY,chapter:8,game:{id:"pocket-tri-form-relay",
  title:loc("三形態ロボの採集便","Tri-Form Relay","さんけいたい ロボの さいしゅうびん"),
  cue:loc("左右移動、A/上でジャンプ、Bで変形。四角は低い門、ばねは高い足場、翼は長い谷。下で急降下。全品と門をそろえ出口へ。","Left/right move, A/up jump, B morph. Roll: low gate; Spring: high ledge; Sail: long gap. Down dives. Collect all and exit.","さゆう いどう、A/うえ とぶ、B へんけい。しかくは ひくいもん、ばねは たかいあしば、つばさは ながいたに。したで おりる。ぜんぶ あつめよう。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BANANA_REAPER_ORCHARD_BELL_KEY,chapter:8,game:{id:"pocket-banana-reaper-orchard-bell",
  title:loc("バナナリーパー 実りの鐘","Banana Reaper: Orchard Bell","バナナリーパー みのりの かね"),
  cue:loc("十字で木を選びAで収穫。適期5房以上・15点を目指す。早採り−2、3回で失敗。Bで観察。","D-pad to select a tree, A to pick. At least five ripe bunches and 15 points. Early picks cost 2; three loses. B checks growth.","じゅうじで きを えらぶ。Aで とる。たべごろを 5ふさ いじょう、15てん。はやどりは −2、3かいで しっぱい。Bで かんさつ。"),
  genre:"motion",icon:"gem",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RADICAL_GEAR_WORKSHOP_KEY,chapter:8,game:{id:"pocket-radical-gear-workshop",
  title:loc("ラディカル・ギア工房","Radical Gear Workshop","ラディカル ギア こうぼう"),
  cue:loc("Aを長押しして↑↓で変速。変速完了までAを保持。Bで動力、離して冷却。","Hold A, then ↑/↓ to shift; hold A until it completes. B powers the cart; release it to cool.","Aを おしたまま ↑↓で ギア。ギアが かわるまで A。Bで うごく、はなして ひやす。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ALIGNMENT_TWINSTONE_KEY,chapter:8,game:{id:"pocket-alignment-twinstone",
  title:loc("アラインメント 双晶の仕分け室","Alignment: Twinstone Sorting Lab","ふたごの しわけしつ"),
  cue:loc("左右で選ぶ列を移動。Aまたは上で隣り合う列の中身を丸ごと交換。Bまたは下で二つ同時に落とす。同じ形で消去。満杯でラック消去・耐久減。","Left/right select adjacent racks. A/up swaps whole racks. B/down drops both stones. Equal marks clear; overflow clears that rack and costs integrity.","さゆうで れつを えらぶ。A/うえで となりの れつを まるごと こうかん。B/したで ふたつ おとす。おなじ かたちで きえる。いっぱいに なると いのちが へる。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SHAPE_ROTATION_ATELIER_KEY,chapter:8,game:{id:"pocket-shape-rotation-atelier",
  title:loc("かたち合わせの工作盤","Shape Match: Rotation Atelier","かたちあわせの こうさくばん"),
  cue:loc("十字で部品を選択。Aで左回転、Bで右回転。手数内にすべて見本と同じ向きにしよう。","D-pad selects fixed parts. A: turn left, B: turn right. Match every part within the move budget.","じゅうじで ぶひんを えらぶ。Aで ひだり、Bで みぎに まわす。てすうないに みほんと おなじ むきに。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STAR_SIGIL_ATELIER_KEY,chapter:8,game:{id:"pocket-star-sigil-atelier",
  title:loc("星紋の製図室","Star Sigil Atelier","せいもんの せいずしつ"),
  cue:loc("Bで移動→形→大きさ→向き→戻すを切替。十字で値を変更、Aで図形を確定。インクが尽きる前に見本と一致させよう。","B cycles move, form, size, turn and undo. D-pad adjusts; A stamps or undoes. Match before ink runs out.","Bで いどう・かたち・おおきさ・むき・もどすを きりかえ。じゅうじで かえ、Aで おす。インクが なくなるまえに そろえよう。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SIZE_MATTERS_AREA_STUDIO_KEY,chapter:8,game:{id:"pocket-size-matters-area-studio",
  title:loc("サイズマターズ 面積図工室","Size Matters: Area Studio","めんせき ずこうしつ"),
  cue:loc("大きい面積、同じ面積の切断、3図の同面積ペアに挑戦。外接枠や穴ではなく、色のついたマスだけを数えよう。","Choose the larger shape, cut into equal areas, or select two equal shapes. Count only filled cells, not bounds or holes.","おおきい ほう、おなじに わける、ふたつの おなじ めんせき。ぬってある マスだけ かぞえよう。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:OBSERVATORY_BALLOON_KEY,chapter:8,game:{id:"pocket-observatory-balloon",
  title:loc("観測気球の空気工房","Observatory Balloon Workshop","かんそくききゅうの くうきこうぼう"),
  cue:loc("Aで小ジャンプ、Bで大ジャンプ。着地してポンプが底に着いた瞬間に次のジャンプ！ 残りの回数だけ空気を入れ、目標高度を目指そう。","A: short hop; B: high jump. Jump again as the pump hits the bottom! Fill the balloon within the remaining strokes and reach the altitude goal.","Aで ちいさく、Bで おおきく ジャンプ。ちゃくちして ポンプが そこに ついたら つぎのジャンプ！ のこりの かいすうで くうきを ためよう。"),
  genre:"motion",icon:"wind",seconds:12,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PANFISH_OBSERVATION_TANK_KEY,chapter:8,game:{id:"pocket-panfish-observation-tank",
  title:loc("ポケットパンフィッシュ 水底の観察室","Pocket Panfish: Underwater Observation Tank","すいちゅう かんさつしつ"),
  cue:loc("左右で観察灯移動、上下で深さ。Aで緩速切替、Bで水面へ。魚ごとの横・緩速・静止・上下反応を合わせ接触観察。水草と重複でケーブル耐久減。","D-pad steers the optical marker. A toggles slow, B retracts. Species respond to horizontal, slow, still or vertical motion at their depth. Observe on contact; tangles and duplicates cost integrity.","じゅうじで うごく。Aで ゆっくり、Bですいめん。よこ・ゆっくり・とまる・じょうげを あわせて かんさつ。くさと ちょうふくに きをつけよう。"),
  genre:"motion",icon:"gem",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ELASTIC_WHEEL_LAB_KEY,chapter:8,game:{id:"pocket-elastic-wheel-lab",
  title:loc("弾性輪のころがし実験","Elastic Wheel Lab","だんせいりんの ころがしじっけん"),
  cue:loc("上下で項目、左右で素材・空気・斜面を調整。Bで初期化。Aを長押しし、ゲージの印で離そう。","Up/down: setting, left/right: material, air, slope. B: reset. Hold A, release at the mark.","うえしたで こうもく、ひだりみぎで へんこう。Bで もとへ。Aを おし、しるしで はなそう。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:ROTARY_ANCHOR_ASCENT_KEY,chapter:8,game:{id:"pocket-pin-climb-rotary-anchor",
  title:loc("ピンクライム 回転ケーブルの観測塔","Pin Climb: Rotary Anchor Ascent","かいてん ケーブルの とう"),
  cue:loc("回転ケーブルはA長押しで伸びる。光る合図で押し、先端が上の係留点に触れるまで長押し。乗継後は一度離す。長く伸ばして外れたら落下。","Hold A to extend the rotating cable. Start on the bright cue, keep holding until its tip touches the next higher pin, then release. Releasing a long missed cable or overextension causes a fall.","ひかる あいずで Aを ながく おす。さきが うえの かなぐに ふれたら はなす。はずれたまま はなすと おちる。"),
  genre:"motion",icon:"wind",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DOT_COUNT_MOSAIC_KEY,chapter:8,game:{id:"pocket-dot-count-mosaic",
  title:loc("点紋の近傍推理","Dot-count Mosaic","てんもんの きんぼうすいり"),
  cue:loc("十字で交点、Aで点を切替。数字は四隅の点の数。全部合わせBで確認。3回誤答で失敗。","D-pad selects corners; A toggles dots. Match all four-corner counts; B checks. Three wrong arrangements lose.","じゅうじで てん、Aで いれかえ。ますは よすみの かず。ぜんぶ あわせ Bで かくにん。3かい まちがうと おわり。"),
  genre:"logic",icon:"crystal",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SWING_CLOUD_RELAY_KEY,chapter:8,game:{id:"pocket-swing-cloud-relay",
  title:loc("ゆれる風紋の渡り便","Swing Cloud Relay","ゆれる かぜの わたりびん"),
  cue:loc("振り子が前へ進む瞬間にAで離れよう。次の動く係留輪の内側に実際に届くと再連結。Bで予測案内を切替。","Press A while swinging forward. Ballistic motion must reach the actual moving ring. B toggles the trajectory guide.","まえへ ゆれる とき Aで はなす。うごく わに とどいたら つながる。Bで みちの あんない。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KLEIN_CORRIDOR_TRAIL_KEY,chapter:8,game:{id:"pocket-klein-corridor-trail",
  title:loc("クライン回廊の星つなぎ","Klein Corridor Trail","クラインかいろうの ほしつなぎ"),
  cue:loc("Aで出発。十字で方向転換。左右の境界では上下が反転、上下の境界はそのままつながる。Bで境界ガイド。","A: start. D-pad: turn. Left/right seams mirror the row; top/bottom wrap. B: seam guide.","Aで しゅっぱつ。じゅうじで まがる。ひだりみぎの はしは うえしたが さかさ。Bで しるし。"),
  genre:"motion",icon:"wind",seconds:22,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TIMED_SIGNAL_JUNCTION_KEY,chapter:8,game:{id:"pocket-timed-signal-junction",
  title:loc("時差信号の分岐室","Timed Signal Junction","じさ しんごうの ぶんきしつ"),
  cue:loc("十字でマス選択。Aで直進・左折・右折、数字マスは待つ拍数を変更。Bで送信。分岐で門を開き、A・Bを指定順と時間差で届けよう。B@はBの開始拍。送信中も変更可。","D-pad selects a cell. A cycles straight/left/right or delay beats. B sends. Split a signal to open the gate, then deliver A and B in the displayed order and time gap. B@ marks when B starts. Edit even while signals travel.","じゅうじで えらぶ。Aで みちや まつ はくを かえる。Bで おくる。ぶんきで もんを あけ、じゅんばんと じさを あわせる。"),
  genre:"logic",icon:"crystal",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:KNIGHT_CARAVAN_CROSSING_KEY,chapter:8,game:{id:"pocket-knight-caravan-crossing",
  title:loc("跳び駒の通学路","Knight Caravan Crossing","とびごまの つうがくろ"),
  cue:loc("十字でマス、Aで駒・行先。旅駒はL字、中立駒は縦横1マス。空きマスのみ。B取消。","D-pad: square. A: select/move. Couriers jump L; blocks slide 1. Empty cells only. B cancels.","じゅうじで ます、Aで こまと いきさき。たびごまは Lじ、しかくは ひとます。Bで とりけし。"),
  genre:"logic",icon:"crystal",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SYMMETRY_RING_WORKSHOP_KEY,chapter:8,game:{id:"pocket-symmetry-ring-workshop",
  title:loc("輪紋の対称連鎖","Symmetry Ring Workshop","わもようの たいしょうれんさ"),
  cue:loc("左右で隙間、Aで紙片を挿入。結び札の左右が同位なら折り合い、同位の対が続くほど連鎖。Bで時計回りの紙片を取り置き・交換、上下で挿入元を切替。","Left/right select a gap, A inserts paper. A ribbon joins equal neighbors, continuing with equal pairs matching the new rank. B parks/swaps the clockwise tab; up/down chooses the input.","さゆうで すきま、Aで おる。むすびふだの さゆうが おなじなら れんさ。Bで とりおき・こうかん、じょうげで どちらを いれるか。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DIVIDING_POND_LAB_KEY,chapter:8,game:{id:"pocket-dividing-pond-lab",
  title:loc("区画しるしの観察池","Dividing Pond Lab","くかくしるしの かんさついけ"),
  cue:loc("十字で位置、Bで縦横、Aで境界を伸ばす。2回完成＋目標面積。途中の接触はミス。3ミスかしるし切れで終了。","D-pad moves, B turns, A grows both ends. Close twice and reach the area goal. 3 hits or no markers loses.","じゅうじで ばしょ、Bで たてよこ、Aで のばす。2かい かこむ・めあての ひろさ。3かい ふれるか しるし0で しっぱい。"),
  genre:"logic",icon:"crystal",seconds:20,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FIVE_PATH_BLOCKADE_KEY,chapter:8,game:{id:"pocket-five-path-blockade",
  title:loc("ポンハウキ 五つ路のふさぎ合い","PongHauKi: Five-Path Blockade","ポンハウキ いつつみちの ふさぎあい"),
  cue:loc("十字でしるしの付いた自分の駒へ。Aで選び、空いている点へAで動かす。Bで取消。","D-pad: a marked own stone. A selects; move to the vacancy and press A. B cancels.","じゅうじで しるしの ある こまへ。Aで えらび、あいた てんへ Aで うごかす。Bで とりけす。"),
  genre:"logic",icon:"crystal",seconds:24,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STAIR_CARRY_WORKSHOP_KEY,chapter:8,game:{id:"pocket-stair-carry-workshop",
  title:loc("積み段の運搬小屋","Stair Carry Workshop","つみだんの うんぱんごや"),
  cue:loc("左右で歩く、下で向きだけ変える。Aで前の木箱を持つ、Bで前へ降ろす。上で一段上る。二段は箱で階段に！ 手数を使い切ると失敗。","Left/right walk, down turns in place. A lifts an adjacent box, B sets it down. Up climbs one step. Stack boxes for a two-step ledge! Running out of moves ends the attempt.","さゆうで あるく。したで むきを かえる。Aで はこを もつ、Bで おろす。うえで いちだん のぼる。てかずに きをつけて。"),
  genre:"logic",icon:"crystal",seconds:36,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WIND_SWAY_TOWER_LAB_KEY,chapter:8,game:{id:"pocket-wind-sway-tower-lab",
  title:loc("風揺れの積み木工房","Wind-Sway Tower Lab","かぜゆれの つみきこうぼう"),
  cue:loc("移動する部材をAで落とす。高さと風、揺れる塔の中央を見て着地。B長押しで残量分だけ減速。ずれ過ぎると崩れ、品質不足も失敗。","A: drop the moving block. Read wind, height and the tower’s swaying centre. Hold B to brake on a limited reserve. Build to the load target; unstable or low-quality towers fail.","Aで きを おとす。かぜと ゆれを よみ、まんなかに おこう。Bを おして ゆっくり。かたむきや てんすうに きをつけよう。"),
  genre:"motion",icon:"wind",seconds:36,mechanic:{layout:'track',initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:BIT_SIGNAL_SURVEY_KEY,chapter:8,game:{id:"pocket-bit-signal-survey",
  title:loc("ビット信号の観測室","Bit Signal Survey","ビットしんごうの かんそくしつ"),
  cue:loc("式の答えを右の桁から。十字で0・1の列を選び、印が読取枠に入ったときA。Bでヒント。","Read the answer right to left. D-pad selects a row; press A when its bit is in the window. B shows a hint.","こたえは みぎの けたから。じゅうじで 0・1の れつを えらび、わくに はいったら A。Bで ヒント。"),
  genre:"logic",icon:"crystal",seconds:18,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DICE_STACK_ARCHIVE_KEY,chapter:8,game:{id:"pocket-dice-stack-archive",
  title:loc("数骰子束の整理棚","Dice Stack Archive","すうさいころたばの せいりだな"),
  cue:loc("上下で棚、左右で途中の箱を選ぶ。Aで右側全部を持ち、同じ印で一つ上の数の末尾か空の棚へA。6から1で記録。Bで元に戻す。","Up/down selects a shelf; left/right selects a cube. A lifts the entire suffix, then A places on the same mark one rank higher or an empty unsealed shelf. A 6–1 run archives. B returns the carried bundle.","じょうげで たな、さゆうで はこを えらぶ。Aで みぎを ぜんぶ もち、おなじ しるしで ひとつ おおきい かずへ。Bで もどす。ろくから いちで きろく。"),
  genre:"logic",icon:"crystal",seconds:45,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SPECIMEN_HOIST_WORKSHOP_KEY,chapter:8,game:{id:"pocket-specimen-hoist-workshop",
  title:loc("吊り標本の回収工房","Specimen Hoist Workshop","つりひょうほんの かいしゅうこうぼう"),
  cue:loc("Aで伸ばし、空荷はBで戻す。○軽3／■重6／◇中4／×0。重いほど遅い。重・軽中を回収し目標へ。","A casts; B recalls empty. Circle 3, square 6, diamond 4, X 0. Heavy is slow. Return heavy and lighter samples to quota.","Aで のばす、Bで からを もどす。○かる3／■おも6／◇なか4／×0。おもいと おそい。おも・かるなかを あつめよう。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STAR_ASSEMBLY_SURVEY_KEY,chapter:8,game:{id:"pocket-star-assembly-survey",
  title:loc("星組みの観測競争","Star Assembly Survey","ほしぐみの かんそくきょうそう"),
  cue:loc("十字で丸い部材に接触して回収、左の測定台へ戻す。搬送中ロボの隣でAで観測タグ、部材を置いた後に接触回収。納品でチャージ獲得、完成観測球をBで一時休止。納品・必要タグ・休止をすべて達成、接触ノイズに注意。","D-pad collects samples; return them to the left detector. A tags a carrying courier; B spends an earned charge to pause the assembled globe. Meet delivery, mark and pause goals, avoid contact noise.","じゅうじで ぶひんを ひろい、ひだりへ。はこんでいる ロボの となりでA。とどけたら チャージ、Bで かんそくきゅうを すこし とめる。ぶつからず もくひょうを そろえる。"),
  genre:"motion",icon:"wind",seconds:40,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:SOIL_LINK_SURVEY_KEY,chapter:8,game:{id:"pocket-soil-link-survey",
  title:loc("土層つなぎの観察路","Soil Link Survey","どそうつなぎの かんさつろ"),
  cue:loc("十字で進み軟らかい土を掘る。岩と縦横でつながらない土塊だけが落ちる。Aで切断予測、Bで支持図。目印1・2で停止し出口へ。","D-pad moves and cuts soft soil. Only groups not linked orthogonally to bedrock fall. A previews a cut; B shows support. Settle at sites 1 and 2, then exit.","じゅうじで すすむ。いわと たてよこで つながらない つちだけ おちる。Aで よそく、Bで つながり。ふたつの しるしで とまり、でぐちへ。"),
  genre:"logic",icon:"crystal",seconds:30,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:RESTORING_FLOOR_COURIER_KEY,chapter:8,game:{id:"pocket-restoring-floor-courier",
  title:loc("戻り床の回収便","Restoring Floor Courier","もどりゆかの かいしゅうびん"),
  cue:loc("十字で歩き、はしごを登る。Aで左下、Bで右下の床に穴を開ける。床は時間で戻る。ロボを穴へ落とし、同じ荷物を回収して出口へ。","D-pad walks and climbs. A opens a lower-left aperture; B opens lower-right. Floors restore over time. Recover the bot's actual cargo and all parcels, then enter the exit.","じゅうじで あるき、はしごを のぼる。Aで ひだりした、Bで みぎしたの ゆかに あな。あとで ゆかは もどる。ロボの にもつも あつめて でぐちへ。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FOLIAGE_OBSERVATION_ALBUM_KEY,chapter:8,game:{id:"pocket-foliage-observation-album",
  title:loc("木陰の観察写真帳","Foliage Observation Album","こかげの かんさつしゃしんちょう"),
  cue:loc("十字でカメラ移動。静止すると生き物が現れ、見続けると隠れる。Bで撮影（残りフィルムを使う）、Aで写真帳。葉に隠れた・枠外の体は得点にならない。異なる対象を必要な割合まで撮ろう。","D-pad moves the viewfinder. Stay still to encourage subjects, but prolonged watching makes them retreat. B takes a photo and uses film; A reviews photos. Only subject pixels inside the frame and not behind leaves count. Photograph each distinct subject.","じゅうじで カメラを うごかす。じっと まつと でてくる。みつめすぎると かくれる。Bで とる、Aで しゃしんちょう。はっぱの うしろや わくの そとは かぞえない。べつべつの いきものを とろう。"),
  genre:"motion",icon:"gem",seconds:25,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TROLLEY_BRAKE_TRIAL_KEY,chapter:8,game:{id:"pocket-trolley-brake-trial",
  title:loc("坂道の台車検定","Trolley Brake Trial","さかみちの だいしゃけんてい"),
  cue:loc("A連打で発車。走行中A長押しで加速、Bは押す長さで跳ぶ高さが変わる。最後にA連打で停止区間へ。","Tap A to launch, hold A for speed, hold B for longer jumps. Tap A to stop in the marked zone.","Aれんだで しゅっぱつ。Aで はやく、Bの おす ながさで ジャンプ。さいごは Aれんだで とまる。"),
  genre:"motion",icon:"wind",seconds:18,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:STACK_LEAP_RELAY_KEY,chapter:8,game:{id:"pocket-stack-leap-relay",
  title:loc("かさね跳びの風球試験","Stack Leap Relay","かさねとびの ふうきゅうしけん"),
  cue:loc("Aを押すたびに足場のある全員が跳ぶ。落ちて仲間の上に着地したら、もう一度Aで高く跳ぼう。左右で移動、遠い風球はB長押しで確認。高い風球は一人では越えられない。2人以上残そう。","Press A to leap with all supported robots. Land on a teammate, then press A again to jump higher. Left/right moves the team. Hold B to inspect a distant wind ball. Keep at least two robots over both balls.","Aを おすたび あしばの ある みんなが とぶ。なかまの うえに おりたら もういちど Aで たかく とぶ。ひだり みぎで うごく。とおい ふうきゅうは Bを おして かくにん。ふたりいじょう のこそう。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:HIDDEN_GLIMMER_SURVEY_KEY,chapter:8,game:{id:"pocket-hidden-glimmer-survey",
  title:loc("隠れ光紋の観測便","Hidden Glimmer Survey","かくれ こうもんの かんそくびん"),
  cue:loc("段と印の合図を覚える。上下で段、左右で印。A記録・B待機。一度に一枚、間違えると位置変更。","Remember both clues. Up/down: row; left/right: mark. A records, B waits. Wrong cards move marks.","だんと しるしを おぼえる。うえしたで だん、さゆうで しるし。Aきろく・Bまつ。まちがいで いちが かわる。"),
  genre:"logic",icon:"crystal",seconds:30,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:QUICK_BUZZ_QUIZ_MEET_KEY,chapter:8,game:{id:"pocket-quick-buzz-quiz-meet",
  title:loc("早押しひらめき大会","Quick-Buzz Quiz Meet","はやおし ひらめき たいかい"),
  cue:loc("問題を読んで合図を待とう。Aで早押し、十字で答え、Bで決定。相手の番は答えられない。正解+2、誤答・時間切れ−1。双方早押ししないと各−1。正の得点で相手より高ければ勝利。","Read the question and wait for the signal. A buzzes, D-pad selects, B confirms. Only the first buzzer answers. Right +2; wrong or answer timeout −1; neither buzzes: both −1. Win by a positive score higher than your rival.","もんだいを よんで あいずを まつ。Aで はやおし、じゅうじで こたえを えらび、Bで きめる。あいての ばんは こたえられない。せいかいは +2、まちがい と じかんぎれは −1。ふたりとも おさないと −1 ずつ。てんすうが ゼロより おおく、あいてより たかいと かち。"),
  genre:"logic",icon:"crystal",seconds:60,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FORKED_FIELD_NOTEBOOK_KEY,chapter:8,game:{id:"pocket-forked-field-notebook",
  title:loc("分岐調査の旅手帳","Forked Field Notebook","ぶんき ちょうさの たびてちょう"),
  cue:loc("十字で一方の観測所を選びA。Aで印を振る。明るい印からAで追加、空白なら未記録分をすべて失う。Bで記録しAで補給を使って進む。","Choose one station with D-pad and A. Roll with A. A bright mark allows an extra roll; blank erases the unbanked report. B banks, A pays supplies to cross.","じゅうじで ひとつの ばしょを えらび A。Aで ためす。あかるい しるしなら Aで もういちど。からなら きろくまえの しるしが きえる。Bで きろくし Aで すすむ。"),
  genre:"logic",icon:"crystal",seconds:48,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:AIR_TAG_RELAY_KEY,chapter:8,game:{id:"pocket-air-tag-relay",
  title:loc("紙風球の高さ比べ","Air Tag Relay","かみふうきゅうの たかさくらべ"),
  cue:loc("左右で移動。Aを一回ずつ押して浮き、Bで降りる。相手より高い位置で触れると印が落ち、地面で回収できる。放置した印は相手に戻る。同じ高さ・下から触れると機会が減る。風と機会を残して2つ集めよう。準備中B長押しで確認。","Left/right steers. Tap A repeatedly to rise; holding A does not repeat. B descends. Touch a rival from above to release a ribbon, then collect it on the ground before it returns. Equal or lower contact costs a chance. Collect both with wind and chances left. Hold B during preparation to inspect.","ひだり みぎで うごく。Aを いっかいずつ おして うく。Bで おりる。あいてより うえで ふれると しるしが おちる。じめんで ひろう。ほうちすると もどる。おなじ たかさや したから ふれると きかいが へる。ふたつ あつめよう。じゅんびちゅう Bで かくにん。"),
  genre:"motion",icon:"wind",seconds:20,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:WALL_LATCH_SURVEY_KEY,chapter:8,game:{id:"pocket-wall-latch-survey",
  title:loc("壁つなぎの観測便","Wall-Latch Survey","かべつなぎの かんそくびん"),
  cue:loc("十字で移動、Bで跳ぶ・飛ぶ。壁で止まりAで観測。逆方向+Bで離れ、下+Bで降りる。","D-pad moves. B hops / toggles flight. A reads on a wall. Away+B leaps off; Down+B drops.","じゅうじで うごく、Bで とぶ。かべで とまりAで きろく。はんたい+Bで はなす、した+Bで おりる。"),
  genre:"motion",icon:"wind",seconds:30,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:TWO_STAGE_LAB_CONTEST_KEY,chapter:8,game:{id:"pocket-two-stage-lab-contest",
  title:loc("二段測定の対抗実験","Two-Stage Lab Contest","にだんそくていの たいこうじっけん"),
  cue:loc("最初の測定値を見てAで再測定、Bでエネルギー1を使って守る。相手も独立して測定と選択をする。測定値の合計＋残エネルギーで比較。高い方が記録印1つ、低い方が守っていれば印なし。同点は双方エネルギー1減。残り0ならB不可。全測定後に印が多い方の勝ち。","See the first reading. A takes a second reading; B spends one energy to guard. Rival reads and chooses independently. Compare readings plus remaining energy. Higher total earns one seal unless the lower side guarded. Equal totals cost both one energy. No B at zero. Most seals at the end wins.","さいしょの そくていちを みて Aで もういちど、Bで エネルギー1を つかって まもる。あいても そくていして えらぶ。そくていちの ごうけいと のこりエネルギーを くらべる。おおいほうが しるし1つ、ちいさいほうが まもると しるし なし。どうてんは ふたりとも エネルギー1へる。ゼロなら Bは つかえない。しるしの おおいほうが かち。"),
  genre:"logic",icon:"crystal",seconds:60,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:PERIMETER_ENVELOPE_ARCHIVE_KEY,chapter:8,game:{id:"pocket-perimeter-envelope-archive",
  title:loc("封筒の四辺調査","Perimeter Envelope Archive","ふうとうの しへんちょうさ"),
  cue:loc("十字で通路を歩く。箱の四辺をすべて通ると中が分かる。札の角でA、2枚取って入口でA。台車に注意。Bで辺数を表示。","Walk with D-pad. Complete the four sides to reveal a folder. A at a card corner files it; return to the hatch and A after both. Avoid the cart. B shows edge counts.","じゅうじで みちを あるく。しへんを とおると なかが わかる。ふだの かどで A。2まい とって いりぐちで A。だいしゃに ちゅうい。Bで へんの かず。"),
  genre:"logic",icon:"crystal",seconds:42,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:INSTRUCTION_SORTING_DESK_KEY,chapter:8,game:{id:"pocket-instruction-sorting-desk",
  title:loc("指令仕分けの稼働室","Instruction Sorting Desk","しれいしわけの かどうしつ"),
  cue:loc("目標は小さい順または大きい順。「そのまま」か「入れ替え」を読んで、上で合う指令、下で合わない指令。期限で実際に読み込まれ、未分類は記録点を失い、誤判定はページを壊して調子を減らす。Bで履歴（時間は進む）。仕事1の報告成功後Aで仕事2。","Read the ascending/descending goal and KEEP/SWAP operation. Up marks a compatible command; Down rejects an incompatible one. Each current command loads at its deadline. Unmarked loads cost seals; wrong marks corrupt actual pages and reduce integrity. B inspects history without stopping the machine. A starts task 2 after task 1 succeeds.","ちいさい じゅんか おおきい じゅんを みる。そのままか いれかえで ならびを かんがえる。うえで あう しれい、したで ちがう しれい。じかんで よみこむ。わけないと きろくが へり、まちがうと かみが こわれる。Bで りれき。じかんは すすむ。しごと1が できたら A。"),
  genre:"logic",icon:"crystal",seconds:40,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:DRIFTING_FOOTBRIDGE_RELAY_KEY,chapter:8,game:{id:"pocket-drifting-footbridge-relay",
  title:loc("流れ足場の渡り便","Drifting Footbridge Relay","ながれあしばの わたりびん"),
  cue:loc("十字で跳ぶ。流れてから逆向きの足場へ。印の足場でも流れAで記録。沈む前に離れる。Bで予約取消。","D-pad hops. Drift, then land on opposite flow. Drift on the marked float, A to record. Leave before it folds. B cancels queue.","じゅうじで とぶ。ながれてから ぎゃくむきの あしばへ。しるしの あしばで ながれA。しずむまえに はなれる。B よやく けし。"),
  genre:"motion",icon:"wind",seconds:30,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:REOPENING_CORRIDOR_SURVEY_KEY,chapter:8,game:{id:"pocket-reopening-corridor-survey",
  title:loc("ひらく壁の回廊調査","Reopening Corridor Survey","ひらく かべの かいろうちょうさ"),
  cue:loc("十字で移動。ひし形の合図を取ると折り畳み壁がすべて開く。数字の印の上でA。固定壁は通れない。残り時間がなくなる前に入口側へ。閉じ込められると安全通路に戻され、安全札と最後の印を一つ失う。二つの印を測って入口へ実際に戻るとクリア。Bで状態確認。歩行試行数と合図は有限。","Walk with D-pad. Pick up a diamond switch to open all folding panels. Press A on each numbered mark. Fixed walls stay blocked. Return to the entrance side before closure; getting trapped loses a safety seal and the last mark, sending you to the last safe corridor. Walk back to the entrance with both marks to clear. B inspects. Switches and walking attempts are limited.","じゅうじで いどう。ひしがたの あいずを とると おりたたみの かべが ぜんぶ ひらく。かずの しるしで A。ふつうの かべは とおれない。しまるまえに いりぐちがわへ。とじこめられると あんぜんふだと さいごの しるしが へり、あんぜんな みちに もどる。ふたつ はかって いりぐちまで あるくと クリア。Bで かくにん。あいずと あるける かいすうは かぎられる。"),
  genre:"logic",icon:"crystal",seconds:60,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:MISFILED_SPECIMEN_RECOVERY_KEY,chapter:8,game:{id:"pocket-misfiled-specimen-recovery",
  title:loc("置き直された標本の回収","Misfiled Specimen Recovery","おきなおされた ひょうほんの かいしゅう"),
  cue:loc("十字で歩く。標本の上でA、机でA。台車とぶつかると持ち物を運ばれるので別の棚で取り直そう。Bで1手待つ。","D-pad walks; A picks up or submits. A cart can take your carried specimen, move it and put it on another shelf. B waits one turn.","じゅうじで あるく。ひょうほんで A、つくえで A。だいしゃに もっていかれたら べつの たなで とりなおす。Bで ひとて まつ。"),
  genre:"motion",icon:"wind",seconds:55,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:THREE_LINE_MARKER_COURT_KEY,chapter:8,game:{id:"pocket-three-line-marker-court",
  title:loc("三連札の配置競技","Three-line Marker Court","さんれんふだの はいちきょうぎ"),
  cue:loc("十字で点、Aで置く／自分の札を選ぶ／空点へ移動。手札が尽きたら線でつながる空点へ、残り3枚ならどの空点へも飛べる。新しく三連を作ったら相手の札を1枚回収。Bで選択取消。","D-pad moves the cursor. A places or selects and moves your marker. When reserve is empty, slide along a line; with exactly three, fly to any empty point. A newly completed triple lets you retire one opposing marker. B cancels selection.","じゅうじで てん、Aで おく／えらぶ／うごかす。てもちが なくなると せんを たどる。のこり3まいなら とべる。あたらしい さんれんで あいての ふだ1まいを とる。Bで とりけし。"),
  genre:"logic",icon:"crystal",seconds:55,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:FALLING_TWIN_CLUSTER_LAB_KEY,chapter:8,game:{id:"pocket-falling-twin-cluster-lab",
  title:loc("双片の連鎖実験","Falling Twin Cluster Lab","そうへんの れんさじっけん"),
  cue:loc("左右で移動、下で落下。A左回転・B右回転。同じ印4つ以上をつなぎ、落下で次の連鎖を作ろう。","Left/right move. Down drops. A/B rotate left/right. Connect four equal marks; falling tiles make the next cascade.","さゆうで うごく、したで おとす。Aひだり・Bみぎに まわす。おなじ しるし4つを つなぎ、つぎの れんさへ。"),
  genre:"logic",icon:"crystal",seconds:30,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:LINKED_NOTCH_RECORD_RACE_KEY,chapter:8,game:{id:"pocket-linked-notch-record-race",
  title:loc("継ぎ印カードの研究競争","Linked-Notch Record Race","つぎじるしカードの けんきゅうきょうそう"),
  cue:loc("十字で移動。Aで手札選択、Bで札を実行。ゲージ12で山札から補充（手札は4枚）。前回の有効な札と同じ印ならゲージ+6。G・1・2の作業机から台を置く。台は2個まで、3個目で最古の台が片づく。Gの通路を空け、3カ所準備後X・Yの記録机で各札を使う。先に二つ記録した方が勝利、同時は引分。F整理机でBは不要札を永久に片づける（印加算なし）。必要札・歩行試行数が尽きると敗北。","D-pad moves. A selects a card, B uses it. Gauge 12 draws from your finite stock, up to four in hand. Same tag as your last successful station card adds 6. Place stands from G, 1 and 2 desks. Two stands fit; a third removes the oldest. Reopen G and, after all three sites are set, use the record cards at X and Y. First to both records wins; simultaneous is a draw. At filing desk F, B permanently files the selected unused card (no link bonus). Exhaust required cards or walk attempts and lose.","じゅうじで いどう、Aで てふだ、Bで つかう。ゲージ12で やまふだから ほじゅう（てふだ4まい）。まえの せいこうした ふだと おなじ しるしなら +6。G・1・2の つくえで だいを おく。だいは 2こまで、3こめで いちばん ふるい だいが かたづく。Gの みちを あけ、3かしょ じゅんびしたら X・Yで きろく。さきに ふたつ きろくした ほうが かち、どうじは ひきわけ。Fで Bは いらない ふだを かたづける（しるしボーナスなし）。ひつような ふだや あるける かずが なくなると まけ。"),
  genre:"motion",icon:"wind",seconds:60,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
 {key:HIDDEN_SHAPE_MATCH_KEY,chapter:8,game:{id:"pocket-hidden-shape-match",
  title:loc("伏せ図形の照合競技","Hidden Shape Match","ふせずけいの しょうごうきょうぎ"),
  cue:loc("十字で位置を選び、Bで回転、Aで配置。照合では行・列の数字が図形のあるマス数。Aで1マスずつ照合。全部のマスがそろうと1つの図形が確定。相手も順番に照合する。","D-pad selects a cell; B turns a strip; A places it. Row and column numbers are occupied-cell totals. After setup, A checks one cell each turn; each complete strip is identified only when all its cells are checked. Your rival also checks in turn.","じゅうじで いち、Bで まわす、Aで おく。ぎょうと れつの すうじが ずけいの ある マスの かず。Aで 1マスずつ しらべる。ぜんぶの マスが そろえば ひとつ みつかる。あいても じゅんばんに しらべる。"),
  genre:"logic",icon:"crystal",seconds:55,mechanic:{layout:"track",initial:[],display:()=>({buttons:[]}),tap:()=>undefined}}},
];
export const isLicensedPocketKey=(key:string):key is LicensedPocketKey=>LICENSED_POCKET_ENTRIES.some(entry=>entry.key===key);

const SAVE_KEY='learning-rogue:licensed-pocket-wave:v1';
export type WavePocketProgress=Partial<Record<WavePocketKey,{best:number}>>;
export function readWavePocket():WavePocketProgress {
 try {
  const v=JSON.parse(localStorage.getItem(SAVE_KEY)??'null');
  const result:WavePocketProgress={};
  if(v?.v!==1)return result;
  for(const key of WAVE_KEYS) {
   const best=v.entries?.[key]?.best;
   if(Number.isSafeInteger(best)&&best>=0&&best<=10_000_000)result[key]={best};
  }
  return result;
 } catch {return {};}
}
export function saveWavePocket(entries:WavePocketProgress){
 try {localStorage.setItem(SAVE_KEY,JSON.stringify({v:1,entries}));} catch {/* In-session play remains available. */}
}
