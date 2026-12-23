# Configuration reference

[README](../README.md) · [Deutsch](configuration.de.md) · [Example](examples/mixed-cards.yaml)

Use `type: custom:ha-card-dock`. Each entry in `cards` wraps a regular Lovelace
configuration under `card`. Native and separately installed custom cards can
be mixed in the same dock.

## Placement in a Sections view

HA Card Dock is a **card**, not a section type. Add it to the `cards` list of
a grid section, preferably one that already contains your dashboard content.
Do not place the dock directly in the view's `sections` list: Home Assistant
would interpret properties such as `background` as section configuration and
could create an extra section background.

```yaml
type: sections
sections:
  - type: grid
    cards:
      - type: heading
        heading: Home
      - type: custom:ha-card-dock
        background: "#1c2230"
        cards:
          - card:
              type: button
              name: Living room
              icon: mdi:sofa-outline
              tap_action:
                action: navigate
                navigation_path: "#living-room-popup"
```

The dock uses Home Assistant's card-visibility protocol to hide its original
in-flow slot while its fixed surface remains connected. In edit/preview mode
the slot is visible again. Native section containers and neighboring cards
are not removed or restyled by the dock. Optional bottom space reservation is
separate from the hidden slot.

## Dock options

Dimensions are numbers in pixels; durations are in milliseconds. Dimensions
and durations must be nonnegative; card widths must be at least `48`.

| Option | Default | Description |
| --- | --- | --- |
| `cards` | Required | Nonempty list of entries. |
| `auto_order` | `false` | Sort entries by the latest PIR sensor state change. |
| `active_indicator` | `border` | Display for active entries: gold bottom border (`border`) or provide `--ha-card-dock-active-icon-color` to the embedded card (`icon`). |
| `highlight_current` | `true` | Highlight entries whose navigation target matches the current URL. |
| `card_width` | `220` | Default entry width; minimum `48`. |
| `scale` | `1` | Positive scale factor for the whole dock and its contents; `0.75` means 75%. |
| `alignment` | `center` | Horizontal entry alignment when space is available: `left`, `center`, or `right`. |
| `background_mode` | `floating` | Backing layout: `floating` or `edge-to-edge`. Card positioning is unchanged. |
| `background_height` | `140` | Minimum height in viewport pixels for the edge-to-edge backing; grows to cover taller content. Ignored in floating mode. |
| `background` | Theme background | CSS background color or background, including `transparent`, `rgba(...)`, or a gradient. |
| `background_opacity` | `1` | Opacity of the dock backing, border, and shadow from `0` to `1`; does not fade child cards. |
| `border_radius` | `auto` | Status outline radius: detect the card surface, or set a nonnegative number in pixels. |
| `gap` | `10` | Space between entries. |
| `margin` | `12` | Horizontal viewport margin. |
| `bottom` | `8` | Bottom offset, in addition to the device safe area. |
| `bottom_mobile` | `bottom` | Bottom offset at viewport widths up to and including `767` pixels. |
| `safe_area_bottom` | `true` | Add the device's bottom safe-area inset to the selected bottom offset. |
| `left_offset` | `0` | Additional left offset, for example for an expanded sidebar. |
| `reserve_space` | `true` | Add a trailing spacer to supported dashboard views. |
| `sort_delay` | `800` | Minimum delay before applying a pending sort. |
| `interaction_pause` | `3000` | Pause sorting after interaction or scrolling. |

### Active indicator

`border` is the default and keeps the gold lower border. Choose `icon` to
provide the active color to the embedded card as
`--ha-card-dock-active-icon-color`. The child card must use that variable; the
dock cannot style icons inside arbitrary card shadow roots by itself. For
example, `custom:button-card` can consume it like this:

```yaml
type: custom:ha-card-dock
active_indicator: icon
cards:
  - entity: light.living_room
    card:
      type: custom:button-card
      entity: light.living_room
      icon: mdi:lightbulb
      styles:
        icon:
          - color: var(--ha-card-dock-active-icon-color, var(--primary-text-color))
```

Set `active_indicator: border` to switch back to the gold lower border.

## Entry options

| Option | Default | Description |
| --- | --- | --- |
| `card` | Required | Native or custom Lovelace card configuration. |
| `id` | Entry index | Unique, nonempty string identifying the entry. |
| `width` | `card_width` | Entry width; minimum `48`. |
| `border_radius` | Dock setting | Override the status outline radius for this entry (`auto` or a nonnegative pixel value). |
| `entity` | None | Entity whose `on` state activates the selected active indicator. |
| `pir_sensor` | None | Motion sensor used for automatic sorting. |
| `navigation_path` | Detected from card | Navigation target used only for current-location highlighting; useful for wrapper cards. |

The entry's `entity` only controls its bottom border. Configure click actions on the
embedded `card`. Navigation paths and popup targets are handled by that card;
the dock does not create popups or override child-card actions.

## Current navigation target

When `highlight_current` is enabled, the entry for an open popup or the current
route gets a single blue top border (using the theme primary color by default).
The entity's on-state is always indicated by a gold bottom border, whether or
not the entry is selected. The top edge belongs exclusively to the navigation
marker; there are no side borders or overlapping status outlines. The markers
do not intercept taps or controls.

The dock detects `navigation_path` in a card's `button_action.tap_action` or
`tap_action` when the action is `navigate`. For wrappers such as Decluttering
Card, set `navigation_path: "#room-popup"` on the **dock entry**, alongside
`card`, to declare the target explicitly. This does not add or change the
embedded card's click action. Set `highlight_current: false` to disable this
feature for the dock.

Hash targets match the current hash exactly. Full paths match the same origin
and route; a configured query or hash must also match. A path without a hash
stays selected when a popup is opened on that route. External sites are never
treated as the active route. Markings update on hash changes, browser history
navigation, and Home Assistant's `location-changed` event, including closing a
popup. Custom cards that change browser history silently must also emit a
navigation event for immediate updates.

## Automatic sorting

Enable `auto_order` and set `pir_sensor` on the entries to sort. Valid `on` and
`off` states are ordered by their `last_changed` timestamp. At startup, each
valid sensor's current timestamp seeds the order; earlier activity is not
queried from history. `unknown` and `unavailable` states do not update ordering.

Sorting is deferred while a pointer is held or an embedded control retains
focus, and paused after interaction or scrolling. Equal activity timestamps
preserve configuration order. Entries without recorded activity remain behind
those with activity, in their original relative order.

Visual sorting uses CSS to preserve embedded card instances. Keyboard tab
order remains in configuration order; disable `auto_order` if this does not
suit your keyboard navigation requirements.

## Appearance

### Bottom spacing on mobile

The effective bottom gap is `bottom` (or `bottom_mobile` up to `767` viewport
pixels) plus `env(safe-area-inset-bottom)` when `safe_area_bottom` is enabled.
The inset can be considerably larger on phones than on desktop browsers.
It is not multiplied by `scale`, and the reserved content space follows the
same offset and safe-area setting.

Use a smaller `bottom_mobile`, for example `4`, without changing the desktop
offset. If your browser or app already keeps the web view above the device's
gesture area, `safe_area_bottom: false` avoids adding that inset again. Keep
the default `true` on edge-to-edge layouts where it protects touch targets from
the home indicator. Check both portrait and landscape orientations.

### Alignment

Entries are centered by default, including when `scale` is below `1`. Use
`alignment: left` or `alignment: right` to align them to either edge instead.
This aligns the cards inside the dock; the backing still uses the available
viewport width. If the entries exceed that width, the track grows with its
content so the whole row remains horizontally scrollable, including the first
and last entries. The track width is calculated from the configured entry
widths and gaps, independently of when embedded cards finish rendering.
Alignment does not center an overflowing row off-screen.

Scrollbars are hidden; touch scrolling, horizontal trackpad scrolling, and
keyboard navigation remain available.

### Scaling

Set `scale: 0.75` to shrink the dock, including text, icons, gaps, status outlines,
and embedded controls, to 75%. Card widths are specified before scaling. The dock
continues to use the available viewport width, so more cards fit side by side.
Viewport offsets, safe areas, and the reserved space use the visible geometry
rather than scaling margins twice. Smaller controls also mean smaller touch
targets; choose a scale appropriate for your devices.

### Background and transparency

Two backing layouts are available:

- `background_mode: floating` keeps the rounded, inset backing with its border
  and shadow. This is the default and preserves existing configurations.
- `background_mode: edge-to-edge` uses an independent, square-edged backing
  that reaches the right and bottom viewport edges, starting at `left_offset`.
  It has no outer margin, border, rounding, or shadow. Without an explicit
  `background` or theme override, it fades from dark at the bottom to fully
  transparent at the top.

In edge-to-edge mode, `margin`, `bottom`, `bottom_mobile`, safe areas, alignment,
and `scale` still position the **cards**, not the backing. The backing remains
unscaled and extends through the bottom gap and safe area. `background_height`
sets its minimum visible height, independently of card scale; it grows if the
cards and their bottom offset require more room. In editor previews it stays
within the card's preview area rather than covering the screen.

`background` accepts a CSS background independently of the cards' backgrounds.
For example, `background: "rgba(28, 28, 28, 0.5)"` gives a translucent fill.
An existing explicit background takes precedence over the default gradient:
remove it or replace it with a `linear-gradient(to top, ...)` when switching
modes. Gradients also work in floating mode if an inset gradient is preferred.

```yaml
type: custom:ha-card-dock
background_mode: edge-to-edge
background_height: 140
background: "linear-gradient(to top, rgba(0, 0, 0, 0.9), transparent)"
background_opacity: 1
cards:
  - card:
      type: button
      name: Living room
      icon: mdi:sofa-outline
```

See the [standalone gradient example](examples/edge-gradient.yaml).
`background: transparent` removes the fill (floating mode retains its border
and shadow). For a completely invisible backing, use `background_opacity: 0`.
Intermediate opacity values fade only the backing, never the embedded cards
or their status lines. The edge-to-edge layer does not intercept pointer events.

### Status lines and corner radius

The top navigation line and bottom on-state line are `4px` thick before scaling
(for example, `3px` on screen at `scale: 0.75`). Override
`--ha-card-dock-status-width` to adjust both together.

The default `border_radius: auto` inspects matching card-sized surfaces,
including open shadow roots and nested card wrappers. It follows the rounded
rendered surface rather than assuming every card has the same corners. It does
not clip or modify the child card. If a card uses a closed shadow root, unusual
insets, or a layout that cannot be detected, set `border_radius` explicitly on
the dock or entry, for example `border_radius: 32`.

The dock follows Home Assistant theme variables and supports these overrides:

| CSS variable | Purpose |
| --- | --- |
| `--ha-card-dock-background` | Dock background when `background` is not configured. |
| `--ha-card-dock-active-color` | On-state bottom border; gold by default. |
| `--ha-card-dock-current-color` | Top border for the current navigation target; defaults to the theme primary color. |
| `--ha-card-dock-status-width` | Thickness of both status lines; `4px` by default, before scaling. |
| `--ha-card-dock-entry-radius` | Override automatic status outline radius; explicit `border_radius` values take precedence. |

## Layout considerations

- Sidebar detection is not automatic. Adjust `left_offset` when necessary.
- Space reservation depends on the dashboard view structure. Verify that the
  last content remains accessible, or disable it with `reserve_space: false`.
- Inline rendering in the editor requires Home Assistant to expose the edit
  or preview context.
- Custom cards must be installed separately. Check compatibility, popup
  stacking, and touch behavior with the cards and devices you use.
