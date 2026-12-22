# Free0 — UI/UX Guidelines

Free0 should feel modern, calm, minimal, friendly, and trustworthy — grounded in community reuse rather than cluttered marketplace noise.

## Brand Color Tokens

| Token | Hex | Usage |
| --- | --- | --- |
| `primary` | `#16A34A` | Primary actions, active highlights, brand mark |
| `primaryDark` | `#15803D` | Pressed states, high-contrast links |
| `secondary` | `#183B2B` | Headings, deep accents, trust surfaces |
| `background` | `#F4F7F5` | Screen backgrounds |
| `surface` | `#FFFFFF` | Cards, inputs, sheets |
| `surfaceMuted` | `#EBF1ED` | Subtle pills, badges, skeleton bases |
| `border` | `#D7E2DA` | Hairline dividers and outlines |
| `textPrimary` | `#111827` | Primary body copy and titles |
| `textSecondary` | `#6B7280` | Captions, metadata, placeholders |
| `error` | `#DC2626` | Errors and destructive actions |
| `warning` | `#F59E0B` | Pending states and cautions |
| `success` | `#16A34A` | Healthy/completed states |

Design tokens live in `mobile/constants/theme.ts`.

## Typography

- Clean modern sans-serif (system default in Phase 1; Inter loaded in Phase 2 when styling full screens).
- Clear visual hierarchy across Display, Title, Subtitle, Body, Caption, and Label scales.

## Spacing, Radius & Touch Targets

- 4px base grid (`xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `xxl: 32`).
- Minimum interactive touch target: **44×44 dp**.
- Generous corner radii (`sm: 8`, `md: 12`, `lg: 16`, `pill: 999`).

## Layout & UX Standards

- Safe-area handling via `react-native-safe-area-context`.
- Keyboard-aware forms on auth/listing/chat screens.
- Explicit loading, empty, error, and pull-to-refresh states.
- Confirmation dialogs for destructive actions (delete listing, cancel exchange, block user, delete account).
- Avoid excessive gradients, oversized cards, decorative clutter, and gratuitous animations.

## Planned Primary Navigation (Bottom Tabs — Phase 2+)

1. Home
2. Explore
3. List Item
4. Chats
5. Profile
