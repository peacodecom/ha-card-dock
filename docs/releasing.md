# Releasing

[README](../README.md) · [Changelog](../CHANGELOG.md)

The repository is [peacodecom/ha-card-dock](https://github.com/peacodecom/ha-card-dock).
Releases are GitHub dashboard-card assets, not npm packages.

## Prepare a release

1. Choose the version and update `package.json` and its lockfile together.
   Use a prerelease version such as `0.1.0-beta.1` until the beta limitations
   have been resolved or accepted.
2. Update the changelog and add matching release notes under `docs/releases/`.
3. Run `npm ci`, then `npm run check` and `npm audit --audit-level=low`.
4. Confirm the UI checks in [validation](validation.md), especially real
   browser/mobile behavior and the cards used as content.
5. If replacing images, run `npm run prepare:assets`, inspect the result, and
   rerun the checks. Image metadata must not disclose private details.
6. Commit source, docs, lockfile, and all generated files under `dist/`.
   Push the reviewed commit to the repository.
7. Push a tag exactly matching `v` plus the package version, for example
   `v0.1.0-beta.1`.

Do not reuse a version tag for different code. Publish a new version instead.

## GitHub Actions

- **CI:** runs on pushes to `main`, pull requests, and manual dispatch. It
  installs the lockfile, lints, tests, builds, verifies assets/checksums,
  audits dependencies, and checks that the committed distribution is current.
- **Release:** runs when a version tag is pushed or a release is manually
  published. The tag must match the package version. All checks must pass
  before assets are uploaded.
- A pushed tag creates a GitHub release from the matching release-notes file.
  Versions containing a hyphen are marked as prereleases; stable versions are not.
- Uploaded assets are `ha-card-dock.js`, `LICENSE`, and `SHA256SUMS.txt`.
- Both event types explicitly check out the release tag. Reruns verify existing
   assets byte-for-byte and upload only missing ones; published assets are not
   silently overwritten.
- Uploads use only the job-scoped `GITHUB_TOKEN` with `contents: write`.
  No personal access token or deployment secret is required. Other jobs use
  read-only repository permissions.

Enable Actions in the repository. The release job requests its own write
permission; organization policies may need to allow that. Enable private
vulnerability reporting and consider protecting `main` and release tags.

The workflow cannot prove Marketplace/HACS acceptance or full browser
compatibility. Installation from a real published release must still be tested.
