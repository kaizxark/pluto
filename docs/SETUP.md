# Building Pluto

Build a universal Android APK from the Pluto source tree.

## Requirements

- JDK 21
- Android SDK platform 36, build-tools 36.0.0, and NDK 27.0.12077973
- Git

## 1. Get the code and configure the SDK

```bash
git clone https://github.com/kaizxark/pluto.git
cd pluto
cp local.properties.template local.properties
```

Set `sdk.dir` in `local.properties` to your Android SDK directory. Android Studio can create this file automatically. Do not commit it.

## 2. Build the universal FOSS debug APK

```bash
chmod +x gradlew
./gradlew verifyReleaseSource assembleUniversalFossDebug
```

The APK is under `app/build/outputs/apk/universalFoss/debug/`. This is the recommended build for testing: it uses the Android debug signing key and does not need Google services or a release key. Its installed application ID is `com.kaizxark.pluto.debug`.

The upstream PoToken flow's Google API key is not stored in this repository or supplied to public CI. A private local build may set `PLUTO_GOOGLE_API_KEY` or the Gradle property `pluto.poTokenGoogleApiKey` (prefer a user-level `~/.gradle/gradle.properties` entry rather than this repository). The value is compiled into the APK and can be extracted; restrict any key in Google Cloud and never put it in a public build artifact. Without it, the request omits `x-goog-api-key` and PoToken generation may not work.

If `~/.android/debug.keystore` is missing, create the standard local debug key (the CI workflow generates an ephemeral one automatically):

```bash
mkdir -p "$HOME/.android"
keytool -genkeypair -keystore "$HOME/.android/debug.keystore" \
  -storepass android -alias androiddebugkey -keypass android \
  -dname "CN=Android Debug,O=Android,C=US" -keyalg RSA -keysize 2048 -validity 10000
```

Other ABI and GMS/FOSS combinations are available using the corresponding Gradle task names, for example `assembleX86_64FossDebug` for an x86-64 emulator. GMS sign-in and Firebase require a Firebase project configured for the Pluto package IDs; upstream Shiny configuration is not included.

## 3. Optional Pluto release signing

A production release must be signed with a Pluto-owned key. Keep the keystore outside the repository and provide it only in the build environment:

```bash
export PLUTO_KEYSTORE_PATH=/secure/path/pluto-release.p12
export PLUTO_KEYSTORE_PASSWORD='your-keystore-password'
./gradlew assembleUniversalFossRelease
```

Never reuse Shiny's private signing key, password, or certificate fingerprint. Android treats different package IDs or certificates as different applications.

## Files that must not be committed

`local.properties`, `app/google-services.json`, any `*.jks` or `*.keystore` file, and signing passwords. The repository's `.gitignore` covers the standard local files.

## When a build fails

| Message | Resolution |
| :-- | :-- |
| `SDK location not found` | Create `local.properties` and point `sdk.dir` to the Android SDK. |
| Google sign-in fails | Register the Pluto application IDs and signing certificate in your own Firebase project. |
| Unsupported class-file/toolchain version | Run Gradle with JDK 21. |
| Out of memory | Lower `org.gradle.jvmargs` in `gradle.properties` or use the in-process Kotlin compiler. |
| Stale outputs after switching source trees | Run `./gradlew clean` and rebuild. |

The full upstream architecture and build history remain in the repository. GPL-3.0 source-distribution requirements are summarized in [LICENSE_COMPLIANCE.md](LICENSE_COMPLIANCE.md).
