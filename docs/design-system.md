# Design system

How the site looks and why, and how to build a new tool so it matches. The kit itself lives in
`components/ui/`, and the [`/ui` page](https://jakesearle.github.io/ui) shows every piece.

## Why a home-grown kit

Before December 2026, each widget styled its own buttons, inputs and toggles, so no two pages
matched. We looked at:

- **Bootstrap** (and Vuetify): the familiar "everything matches" option, but its global CSS reset
  and type styles fight VitePress's markdown styling. Its dark mode keys off `data-bs-theme`, not
  VitePress's `.dark` class, and its controls would look like a different site from the VitePress
  nav beside them.
- **PrimeVue**: a big catalog of polished Vue widgets, but heavy, and it needs re-theming to match.
- **Reka UI**: unstyled but accessible primitives (menus, popovers), with styling left to you.
- **Tailwind**: consistent spacing and color, but no ready-made components. You'd end up writing
  a `<Button>` component anyway.

We chose a **small kit of our own components, styled only with VitePress's theme variables**. It
adds no runtime dependency, matches the VitePress chrome exactly, gets dark mode for free, and
keeps each page shipping only what it uses. If a future tool needs a genuinely hard widget (a
dropdown menu, a popover), **Reka UI** is the planned add-on: it pairs with this approach
because it brings behavior, not styles.

## Look and feel

All of it is in `.vitepress/theme/style.css`.

- **Brand color: garden green.** It replaced VitePress's default indigo. Light mode uses
  `#18794e`, dark mode `#4fd69a` for text and `#227a51` for solid fills. Both solid fills are dark
  enough for white text. Every button, link, focus ring and active state follows the
  `--vp-c-brand-*` variables, so changing those four values re-skins the whole site.
- **Warm neutrals in light mode.** The soft and alt backgrounds, borders and dividers are
  slightly warm grays (`#f6f5f1` and friends) instead of VitePress's cool ones, so the light theme
  feels less clinical. Dark mode keeps VitePress's grays.
- **Fraunces for headings.** Page titles (`h1`, `h2`), the home hero and the site name in the nav
  use the Fraunces variable serif. Body text stays Inter. The font is self-hosted from
  `@fontsource-variable/fraunces` (the `opsz` build, for optical sizing), so there's no request to
  Google Fonts.
- **Rounded, borderless-feeling surfaces.** Tables and callout blocks get a 12px radius and soft
  dividers. Cards and panels use `--vp-c-bg-soft` with a 1px divider border.
- **Home page.** A tagline and three cards (Crochet, Rivals 2, Other Stuff) replace the bare
  name-and-buttons hero. The hero name uses a green-to-gold gradient.

### Tokens

The kit reads a few `--ui-*` variables, defined next to the brand colors:

| Token                                    | What it's for                                |
| ---------------------------------------- | -------------------------------------------- |
| `--ui-radius-sm` / `--ui-radius` / `-lg` | 6px small controls, 8px controls, 12px cards |
| `--ui-control-h-sm` / `-h` / `-h-lg`     | 30px, 36px and 44px control heights          |
| `--ui-control-bg`, `--ui-control-border` | Input and secondary-button fill and border   |
| `--ui-surface-raised`                    | The active chip in a segmented control       |
| `--ui-focus-ring`                        | The brand-tinted ring on keyboard focus      |
| `--ui-shadow-sm`, `--ui-shadow`          | Hairline lift on controls, card hover shadow |

Each has a light and a `.dark` value. Prefer these and the `--vp-c-*` variables over hard-coded
colors, so new UI follows the brand and dark mode automatically.

## The kit

Import what you need from the folder:

```ts
import { UiButton, UiField, UiInput } from '../ui';
```

| Component      | Use it for                                                                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UiButton`     | Every button. Variants `primary`, `secondary` (default), `ghost`, `danger`, `link`; sizes `sm`/`md`/`lg`; `pressed` for toggles, `icon` for square glyph buttons, `block` for full width. |
| `UiSegmented`  | Mutually exclusive options: filters, sort orders, modes.                                                                                                                                  |
| `UiInput`      | Text, number, search and time inputs.                                                                                                                                                     |
| `UiTextarea`   | Multi-line text. `mono` for clue lists and code-like input.                                                                                                                               |
| `UiSelect`     | Native dropdowns, with `<option>`s in the slot.                                                                                                                                           |
| `UiCheckbox`   | A labeled checkbox. With no slot it renders the bare box, for use inside your own label.                                                                                                  |
| `UiSlider`     | Range sliders; the track fills to the thumb.                                                                                                                                              |
| `UiFileButton` | File pickers. Shows the chosen file's name.                                                                                                                                               |
| `UiField`      | A label above a control, with an optional hint below.                                                                                                                                     |
| `UiPanel`      | A soft card grouping a widget's controls or output.                                                                                                                                       |
| `UiDisclosure` | A section that opens and closes: `card` for config panels, `plain` for extra detail.                                                                                                      |
| `UiDialog`     | Modal popups such as settings.                                                                                                                                                            |
| `UiBadge`      | Small labels: six tones, in `soft`, `outline` or `solid`, with optional `caps`.                                                                                                           |
| `UiTabs`       | An underlined tab bar. You render the panels.                                                                                                                                             |

Each component's file opens with a usage comment.

### Conventions the kit follows

- **The root element is the native control** for `UiButton`, `UiInput`, `UiTextarea`, `UiSelect`
  and `UiSlider`. Attributes (`type`, `min`, `step`, `placeholder`, `disabled`…), listeners
  (`@input`, `@keydown`) and classes land on the real element, and `v-model.number` / `.trim` work
  as on a native input.
- **Overriding kit styles from a widget needs two classes.** A widget's scoped rule like
  `.pill { border-radius: 999px }` has the same specificity as the kit's own `.ui-btn--sm`, so the
  winner depends on load order. Write `.ui-btn.pill` or `.toolbar .ui-input` instead.
- **Accessibility comes built in.** Toggles set `aria-pressed`, tabs use `role="tab"` with roving
  focus and arrow keys, and focus rings appear only for keyboard focus (`:focus-visible`).

## Behavior decisions

- **Dialogs use the native `<dialog>` element.** It gives Escape-to-close, a focus trap, the top
  layer and an inert page for free. `UiDialog` adds backdrop-click closing, returns focus to the
  button that opened it, and locks page scroll. The body renders only while open, so it can use
  data that only exists then. Before this, six hand-rolled dialogs had drifted apart: only one
  moved focus, and only two closed on a backdrop click.
- **`UiDisclosure` takes `open` as a starting state** and re-applies it when it changes, so
  `:open="!hasResult"` collapses Knight Spiral's config after a run while still letting you
  reopen it.
- **`UiFileButton` picks its icon from `accept`:** a photo when it only takes images, an open
  folder otherwise. There's deliberately no upload arrow, because every tool reads the file in the
  browser and nothing is sent anywhere.
- **`UiTabs` only owns the tab bar.** Pages render their own panels and wire them up with the ids
  from `id-prefix` (`<prefix>tab-<id>` and `<prefix>panel-<id>`), so a panel can be any markup.
  The palette tracker passes `id-prefix=""` to keep its original `tab-…` and `panel-…` ids.
- **Link buttons are buttons.** Small inline actions ("Mark all as seen", "Undo") are
  `UiButton variant="link"`, so they stay keyboard-accessible and announce as buttons.

## What stays custom

Controls that are part of a tool's own visual identity keep their bespoke styles, using the
theme's colors but their own shapes:

- The Rivals portrait cards (the +/− buttons, level box, include toggle and scroll-to arrow)
- The yarn swatches, the palette tracker's palette tiles, and the Intarsia Maker's color rows
- The Walk Planner's timeline segments and the nonogram grid cells
- The Knight Spiral army color picker (a native color input, restyled to match)
- Hidden file inputs that a kit button opens

## Not built yet

These came up but didn't earn a component:

- **Empty states**, used in three widgets but only a few lines each. A `UiEmptyState` would mostly
  standardize spacing and text color.
- **Stat cards**, used only by Knight Spiral. Worth a `UiStat` once a second tool needs a numbers
  row.

## Adding to the kit

1. Add `components/ui/Ui<Name>.vue` with a usage comment at the top, styled only with `--ui-*` and
   `--vp-c-*` variables in a scoped style block.
2. Export it from `components/ui/index.ts`.
3. Show it on the `/ui` page (`components/ui/UiShowcase.vue`).
4. Move the existing copies over, deleting the old per-widget CSS.

A new pattern usually earns a component once a **second** widget needs it.
