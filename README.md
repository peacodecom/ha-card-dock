# HA Card Dock

<img src="logo.png" alt="HA Card Dock logo" width="128">

[Deutsch](docs/README.de.md) · [Configuration reference](docs/configuration.md) · [Releases](https://github.com/peacodecom/ha-card-dock/releases) · [Report an issue](https://github.com/peacodecom/ha-card-dock/issues)

A Home Assistant dashboard card that places other Lovelace cards in a fixed,
horizontally scrollable dock at the bottom of the screen.

**Version:** `0.1.0`. Install from the matching GitHub release assets.
See the [validation scope](docs/validation.md) and current limitations below.

- **Author and maintainer:** [Norman Bauer](https://github.com/norman-bauer)
- **Publisher:** [peacode](https://peacode.com), a registered trademark
- **License:** [MIT](LICENSE)

## Screenshots

### Desktop

![HA Card Dock with six room cards centered at the bottom of a desktop dashboard](screenshot.png)

### Mobile

<img src="mobilescreenshot.jpg" alt="HA Card Dock on mobile, with a horizontally scrollable row of room cards" width="320">

_Screenshots use illustrative data. The background, room cards, and information
tiles are supplied by separate cards; HA Card Dock provides the dock container._

## Features

- Embed native and custom Lovelace cards without a fixed limit on entries.
- Scroll horizontally when the cards exceed the available width, including
  touch scrolling on mobile devices. Cards do not wrap or shrink to fit.
- Set a default card width or use different widths for individual entries.
- Scale the entire dock and its contents; configure the backing down to full
  transparency without fading embedded cards.
- Optionally sort entries by the most recently observed motion-sensor activity.
- Highlight entries when an associated entity is `on`, with automatically
  detected or configurable outline corner radii.
- Keep navigation, popup links, and controls inside the embedded cards.
- Account for mobile safe areas and optionally reserve space below dashboard
  content.

HA Card Dock handles layout, scrolling, sorting, and status outlines. Embedded
cards retain their own content and actions. Bubble Card is an optional choice
of content, not a dependency. This is an independent implementation, not a
modified copy of Bubble Card.

## Installation

### Marketplace / HACS custom repository

1. Add `https://github.com/peacodecom/ha-card-dock` as a **Dashboard** custom
  repository. Depending on your installation, use Marketplace's **Add from
  link** or HACS's **Custom repositories** dialog.
2. Select a published release and install it. To install a beta, enable
  prerelease versions if your manager requires it. Inclusion in the default
  catalog is not implied.
3. The manager normally registers the resource automatically. If you manage
  resources in YAML, register the exact JavaScript module URL shown by the
  manager. It is commonly
  `/local/community/ha-card-dock/ha-card-dock.js` or, with classic HACS,
  `/hacsfiles/ha-card-dock/ha-card-dock.js`.
4. Fully reload the frontend and add a manual card using the example below.

### Manual installation

1. Download `ha-card-dock.js` from a
  [GitHub release](https://github.com/peacodecom/ha-card-dock/releases), not from
  the source directory. The release also provides a license and SHA-256 checksums.
2. Place it in Home Assistant's `config/www/` directory.
3. Register `/local/ha-card-dock.js?v=0.1.0` as a **JavaScript module**
  dashboard resource. Change the version query after updates.
4. Fully reload the frontend.

Back up an existing installation first. Do not load manual and manager-provided
copies together. Node.js is only needed for contributing, not installation.

## Configuration

Use `custom:ha-card-dock` as the card type. Each entry in `cards` contains a
regular Lovelace configuration under `card`.

```yaml
type: custom:ha-card-dock
auto_order: true
card_width: 220
cards:
  - id: living-room
    entity: light.living_room
    pir_sensor: binary_sensor.living_room_motion
    card:
      type: button
      name: Living room
      entity: light.living_room
      tap_action:
        action: navigate
        navigation_path: /lovelace/living-room
  - id: weather
    width: 260
    card:
      type: custom:bubble-card
      card_type: button
      button_type: name
      card_layout: large-2-rows
      name: Weather
      icon: mdi:weather-partly-cloudy
      button_action:
        tap_action:
          action: navigate
          navigation_path: "#weather-popup"
```

Replace the example entities and navigation targets with your own. Popup
targets must be provided by a compatible popup card; the dock itself does not
create popups. Custom cards used as content must be installed separately.

See the [configuration reference](docs/configuration.md) for all dock options,
entry settings, sorting behavior, and appearance overrides. A standalone
[YAML example](docs/examples/mixed-cards.yaml) is also available.

## Current limitations

- Sidebar detection is not automatic. Use `left_offset` where needed.
- At startup, only currently active PIR sensors provide an initial activity
  timestamp. Earlier activity from inactive sensors is not read from history.
- Visual sorting uses CSS to preserve embedded card instances. Keyboard tab
  order remains in configuration order; use `auto_order: false` if needed.
- Space reservation depends on the dashboard view structure. Check that the
  final content remains accessible; disable it with `reserve_space: false`
  if it conflicts with your layout.
- Inline rendering in the dashboard editor depends on Home Assistant exposing
  the edit or preview context.
- Third-party card compatibility, popup stacking, and mobile safe-area behavior
  are not yet comprehensively verified.
- Configuration is YAML-only; there is no visual configuration editor yet.

## AI-assisted development

Generative AI tools assisted with parts of the design, implementation, tests,
and documentation. The maintainer remains responsible for review, testing, and
releases.
