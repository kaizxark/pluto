# Pluto

Pluto is an Android music app based on the complete open-source [Shiny](https://github.com/lastdaytheOG/Shiny) codebase. This repository preserves the upstream GPL-3.0 license, notices, and third-party license inventory while changing the app branding and Android install identity.

![Pluto Android launcher icon](app/src/main/res/drawable-nodpi/pluto_launcher_source.png)

## Features

Pluto inherits Shiny's Android music-player feature set, including YouTube Music catalogue playback, lyrics, discovery, local music, offline downloads, playlists, audio effects, widgets, Android Auto, and optional Listen Together/social integrations. Feature availability can depend on upstream services, third-party APIs, account configuration, and region.

## Download

The repository currently builds a **universal FOSS debug APK** (no Google Play Services and no Pluto release key required). Download it from the `Pluto Android CI` workflow's artifacts after a successful run. There is no Pluto-signed release APK yet; do not treat Shiny's signing certificate or releases as Pluto releases.

The debug build installs as `com.kaizxark.pluto.debug`. A future signed Pluto release will use `com.kaizxark.pluto` and require a Pluto-owned signing key.

## Build from source

Requirements: JDK 21, Android SDK platform 36, Android build-tools 36.0.0, and NDK 27.0.12077973.

```bash
git clone https://github.com/kaizxark/pluto.git
cd pluto
printf 'sdk.dir=%s/Android/Sdk\n' "$HOME" > local.properties
chmod +x gradlew
./gradlew verifyReleaseSource assembleUniversalFossDebug
```

The APK is written under `app/build/outputs/apk/universalFoss/debug/`. `verifyReleaseSource` checks that the tree is committed and that the public source URL is configured; the exact source commit is embedded in the APK. For the emulator, use `assembleX86_64FossDebug` instead.

An optional GMS build can be configured using a Firebase project you own and a `google-services.json` registered for `com.kaizxark.pluto` and `com.kaizxark.pluto.debug`. The default CI build does not require Firebase, a keystore, or any Shiny signing credentials. Release signing uses only your own `PLUTO_KEYSTORE_PATH` and `PLUTO_KEYSTORE_PASSWORD`.

See [Android build setup](docs/SETUP.md) and [license/source compliance](docs/LICENSE_COMPLIANCE.md).

## Pluto changes and upstream attribution

The Android application ID is Pluto-specific. The Kotlin namespace (`com.shiny.music`) remains unchanged to avoid a broad source-package refactor; it is an internal code namespace, not the installed Android app identity. The upstream license and notice text remain in place, and the additional Pluto modifications are recorded in [NOTICE](NOTICE).

Listen Together/social features and some web/deep-link integrations still point to Shiny-hosted services and `shinymusic.in`, because this task did not provision Pluto-owned servers or a domain. Their continued availability and data handling are controlled by those upstream services, not by this repository. Google sign-in/Firebase and a production Pluto release also require Pluto-owned configuration.

## Original Pluto web source backup

The previous Next.js Pluto website source was backed up before this Android-only replacement. The repository also retains a Git branch named `backup/web-before-shiny-20261213` pointing to its original commit.

## License

This modified work is distributed under [GNU GPL-3.0](LICENSE). Keep `LICENSE`, `NOTICE`, and the `licenses/` materials with source and binary distributions. The original Shiny project and contributors retain their respective copyrights; Pluto's changes do not remove or replace those notices.
