# Original Pocket arcade wave: Weather
Two independently authored mini-games, each with one short Rush sample and six longer levels unlocked after that sample enters live play. These are original mechanics, not emulator entries or ports.

| Original game | Verified Pocket reference | Borrowed idea, separate from the original expression |
| --- | --- | --- |
| 雨雲だより / Rainpost Garden | `Action/toyokumono_v0.10.hex`, Toyokumono, obono (OBN-Y18) | Rain helps the harvest. Our turn-based garden uses shifting wind by move, 1–2-drop crops, drawn irrigation aim, active springs and multi-furrow water fans. Each of the six authored grids has a finite move budget. |
| 圧潮ポッド / Pressure Pocket | `Arcade/hollowseeker.hex`, Hollow Seeker, obono (OBN-Y01) | Move into an opening to find safety before pressure lands. Our rescue pod crosses five rails in submerged strata; shutters visibly change per phase, and a separate outline tells where the final opening will be. Travel time includes silt, simultaneous arrivals count, and suit breaks are tracked through up to nine seals. |

Source: [obono's official ArduboyWorks product descriptions](https://github.com/obono/ArduboyWorks#products), matched to the two entries in `src/mini-games/arduboy/arduboyCatalog.ts`. No source code, ROM/HEX, levels, art, audio, original names/branding or external dependencies are included from either reference. Visuals are original CSS and standard text/geometry with neutral monochrome values. The native Rush controls and standard host sound cues remain available.

Integration only: spread `POCKET_WEATHER_ROUNDS` into Pocket rotation and `POCKET_WEATHER_EDITIONS` into its encyclopedia pack; import `pocket/weatherRounds.css` after shared handheld CSS. No changes to story, exposure/booster values, library schema or shared configuration.

Reproducible unit check: `node scripts/test-rush-pocket-weather.mjs`. Route search checks each authored garden; preview recipes remain deterministic. Pressure tests simulate 16, 101 and 230 ms paces and same-time/missed-by-1-ms pressure boundaries. Actual touch hardware is not claimed.
