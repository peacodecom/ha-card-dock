# Contributing

Thank you for helping improve HA Card Dock.

## Development

Use Node.js 24 or newer:

1. Install the pinned dependencies with `npm ci`.
2. Run `npm run check` for lint, tests, build, documentation and asset checks.
3. Use `npm run dev` to rebuild the distribution when source files change.

The browser-ready distribution is committed under [dist](dist/ha-card-dock.js).
Include rebuilt distribution files with source changes. `package.json` remains
private to prevent accidental npm publication; installation uses GitHub assets,
not npm.

## Reporting issues

Use the [issue tracker](https://github.com/peacodecom/ha-card-dock/issues).
Include the card version, Home Assistant version, browser, viewport size,
dashboard view type, and a minimal configuration using illustrative entities.
Describe expected and actual behavior. Remove credentials, personal entity IDs,
private URLs, location information, and other sensitive data from reports.

Test navigation, scroll reachability, different scales, sidebar offsets,
disconnect/reconnect, and desktop/mobile behavior for UI changes. DOM tests
cannot establish real browser layout or third-party card compatibility.

See [release preparation](docs/releasing.md) for the publishing process.
