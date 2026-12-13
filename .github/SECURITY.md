# Security

## Reporting a problem

Please do not open a public issue for a security problem. Open a [private GitHub security advisory](https://github.com/kaizxark/pluto/security/advisories/new) so the maintainers can review it privately. Include the affected component, steps to reproduce, and likely impact; a proof of concept is helpful but not required.

The repository contains the Pluto Android app and source inherited from Shiny, including optional server code. Pluto does not currently operate the inherited Together/social services, a Pluto web domain, or a production release-signing key. For vulnerabilities in Shiny-hosted services or other third-party products, contact their operators directly.

## Checking APKs

The current CI artifact is a debug APK, not a signed production release. Pluto has not established a production signing certificate, so this repository does not publish a trusted Pluto release-certificate fingerprint. Inspect the APK's signer with `apksigner verify --print-certs <file.apk>` and verify the corresponding source commit before installing it.

## If you contribute

Keystores, passwords, `local.properties`, and `google-services.json` stay out of the repository. If a secret is committed by mistake, report it immediately so it can be revoked; deleting the commit is not enough.
