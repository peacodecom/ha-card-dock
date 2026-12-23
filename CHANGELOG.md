# Changelog

## 0.2.0

- Add configurable active indicators: keep the gold border by default or expose
	an active color for embedded card icons.
- Sort PIR entries using `last_changed` for both `on` and `off` states; ignore
	`unknown` and `unavailable` states.
- Expand the English and German configuration references and examples.

## 0.1.0

First non-prerelease version of HA Card Dock.

- Promote the existing dock implementation to version `0.1.0`.
- Update installation examples and release metadata for the initial release.

The maintainer confirmed manual browser, dashboard, card, and Marketplace/HACS
installation checks; see [validation](docs/validation.md). The documented layout
and keyboard-order constraints still apply.

## 0.1.0-beta.1

Initial public beta candidate.

- Fixed, horizontally scrollable container for native and custom Lovelace cards.
- Configurable widths, gaps, scale, backing opacity, alignment, and mobile offsets.
- Optional edge-to-edge bottom gradient backing independent of card spacing
	and scaling; the floating backing remains the default.
- Optional PIR-based ordering with interaction and focus protection.
- Separate bottom on-state and top current-navigation indicators.
- Automatic or explicit indicator corner radii.
- Editor/preview inline rendering and cleanup on removal.
- Native card-slot visibility integration avoids an empty in-flow placeholder;
	Sections views embed the dock as a card inside a grid section.
- English and German documentation, logo, and illustrative screenshots.
- Versioned single-file distribution, MIT license, checksums, and release automation.

Known limitations include manual sidebar offsets, CSS-vs-keyboard ordering,
view-dependent space reservation, and incomplete cross-browser/card validation.
