# Privacy

*Last updated: 13 December 2026*

> **Inherited policy note:** This privacy text was supplied by upstream Shiny and has not been independently audited for Pluto. Pluto still uses some Shiny-hosted Together/social and web services; those services are not operated by this repository. Review the upstream service privacy information before enabling those features.

Pluto is an Android client adapted from Shiny. This inherited technical summary describes data flows in the current source; it is not a legal privacy guarantee and has not been independently audited for this Pluto distribution.

## The short version

- Basic playback does not require an account; sign-in may be needed for optional services.
- Your library, history, downloads and settings live on your phone.
- This repository does not operate an advertising or data service; third-party providers have their own policies.
- Anything that talks to a server beyond playing music is something you switch on.

## What stays on your phone

Playlists, liked songs, listening history and stats, downloads, lyrics, search history and every setting are stored in Pluto's app storage on your device. Uninstalling Pluto, or clearing its data in Android's settings, removes all of it. A backup is a file you create and keep yourself.

## What the Pluto app sends, and to whom

### To play music

Pluto is a client for YouTube Music. Searching, browsing and playing send requests from your phone straight to YouTube, as a browser would, and YouTube sees your IP address. If you sign in to your YouTube Music account, those requests carry your account, and [Google's privacy policy](https://policies.google.com/privacy) applies to what Google keeps.

### To show lyrics and artwork

To find lyrics, animated covers and artist images, Pluto sends the song's title, artist and sometimes its length to the service that provides them. These lookups carry no account and no identifier of yours.

### To recognise a song

When you ask Pluto to recognise what's playing, it records a few seconds from the microphone, turns them into an audio fingerprint on your phone, and sends only the fingerprint to the recognition service. The recording itself isn't uploaded or kept. The microphone is used only while you've asked for recognition.

### To check for updates

Pluto asks GitHub whether a newer release exists. You can turn this off in *Settings → About*.

### Crash and playback reports (the `gms` build only)

The `gms` build uses Google's Firebase to send:

- **Crash reports:** what the app was doing when it crashed, with your phone model and Android version.
- **Playback-health events:** that a song failed to start, and how — a timeout, or a refused request. Never which song.

The `foss` build contains no Firebase code and sends neither.

## Things you can switch on

Each of these is off until you choose it, and stops when you disconnect it.

| Feature | What is shared | With |
| :-- | :-- | :-- |
| **Social profile (Shiny Social)** | Your Google sign-in identifies your account. Your profile, your friends list and the song you're playing are stored so friends can see them. | Shiny's servers |
| **Listen Together** | The name you pick, the shared queue, votes, reactions and chat, so everyone in the session stays in step. | Shiny's servers |
| **Shared playlist links** | The playlist's name and songs, so the link can open it. | Shiny's servers |
| **Spotify** | The Spotify integration reads your playlists, Liked Songs and mixes from your account. | Spotify |
| **Discord** | The song you're playing appears as your status. | Discord |
| **ListenBrainz** | The songs you play are scrobbled to your account. | ListenBrainz |

The inherited Shiny-hosted servers run on Cloudflare and are not operated by this repository. Their data handling is controlled by their operator, not by Pluto.

## Permissions

| Permission | Why |
| :-- | :-- |
| Music and audio | To play the audio files on your phone |
| Microphone | Song recognition, only while you use it |
| Notifications | Playback controls and download progress |
| Network / SIM country | To pick which country's charts to show. The country never leaves your phone except as part of the chart request to YouTube |

## Children

The inherited upstream policy says its app is not directed at children under 13. This statement has not been independently reviewed as a Pluto age policy.

## Deleting your data

- **On your phone:** uninstall Pluto or clear its data.
- **On Shiny-hosted services:** contact the service operator directly about deletion; this Pluto repository does not administer those services.
- **With other services:** disconnect them in Pluto, then use that service's own settings.

## Changes

When this page changes, the date at the top changes with it, and the history is public in this repository.

## Contact

For repository issues, use [GitHub](https://github.com/kaizxark/pluto/issues). Contact the operator of any Shiny-hosted or third-party service directly for account or data requests.
