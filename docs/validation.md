# Validation and beta scope

[README](../README.md) · [Release preparation](releasing.md)

## Automated coverage

- Configuration validation and arbitrary embedded-card creation.
- State forwarding, light indicators, current route/hash matching, and cleanup.
- Motion ordering, pointer/focus deferral, and preserved child instances.
- Explicit scroll-track width, scales, safe-area configuration, and preview mode.
- Radius detection through nested open shadow roots.
- Public-document links, example YAML, package metadata, and image metadata.
- Versioned browser bundle syntax, included license, and SHA-256 checksums.

The DOM tests use a simulated browser and cannot calculate real layout. Actual
Chromium geometry checks with representative child cards have covered four
viewport widths, three scales, and all three alignments. This is not a guarantee
for every browser or real third-party card.

## Manual evidence and open checks

Desktop and mobile screenshots demonstrate a real frontend displaying
illustrative room cards. Practical use has exercised scrolling, status
indicators, motion ordering, and hash-linked popups. This is limited evidence,
not a browser/device compatibility certification.

Before recommending a stable release, verify:

- [ ] Chromium, Firefox, and Safari, including touch devices and orientation changes.
- [ ] Sections, Masonry, and Panel views with the final content still reachable.
- [ ] Expanded/collapsed sidebars and relevant viewport offsets.
- [ ] Native cards and separately installed custom cards, including nested wrappers.
- [ ] Editor/preview, repeated view changes, and disconnect/reconnect without leaks.
- [ ] Popup opening/closing, history navigation, and stacking.
- [ ] A clean installation from a published release via Marketplace/HACS.
- [ ] The first GitHub-hosted CI and release runs.

Known constraints are documented in the [configuration reference](configuration.md).
