# Free0 — UI/UX Guidelines

Updated to match `ui referernce/Handoff.md` and the 12 approved Android design screens.

## Brand Color Tokens (`mobile/constants/theme.ts`)

| Token | Hex | Usage |
| --- | --- | --- |
| `background` | `#FCFBF7` | Warm off-white screen backgrounds |
| `surface` | `#FFFFFF` | Cards, inputs, sheets |
| `textPrimary` | `#152E27` | Headings, item titles, primary text |
| `textSecondary` | `#606C67` | Metadata, subtitles, placeholders |
| `primary` | `#006548` | Primary buttons, active tab, brand accents |
| `mint` | `#E1F3E9` | Active tab pill, filter button, stats card |
| `swap` | `#D4FF91` | `Swap` badge pill |
| `free` | `#FFF1C6` | `Free` / unverified badge pill |
| `error` | `#AA3931` | Errors and destructive actions |

## Typography & Layout

- **DM Sans** (`Regular`, `Medium`, `SemiBold`, `Bold`): `34/38` headings, `23/26` sections, `17/21` item titles, `16/24` body, `14/21` metadata, `12/16` tab labels.
- **22 dp** side gutters, **14 dp** 2-column grid gap, **54 dp / 15 dp** inputs, **56 dp / 17 dp** main actions, **≥ 48 dp** touch targets.
- Fixed 5-tab custom bottom bar (`Home`, `Explore`, raised `+ List item`, `Chats`, `Profile`).
