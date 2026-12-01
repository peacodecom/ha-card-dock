# Security

The current beta is the only supported release line. It may contain bugs and
is not a safety-critical control or alarm display.

HA Card Dock runs in the Home Assistant frontend with the privileges of the
current user. Embedded third-party cards retain their own behavior and trust
requirements. The dock does not collect telemetry, contact an external API,
or need separate credentials.

Do not post credentials, tokens, full private configurations, or sensitive
screenshots in issues. For a security vulnerability, use
[GitHub private vulnerability reporting](https://github.com/peacodecom/ha-card-dock/security/advisories/new)
if enabled. Otherwise contact the maintainer privately before disclosing
technical details. Repository maintainers should enable private reporting in
the repository security settings.
