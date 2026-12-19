# Ziyarat Ashura recitation

Reference inspected: https://imamandscience.com/recitations/ziyarat-ashura/ and the supplied screenshots. The page uses the existing Nahjul Balagha brand and appearance modes.

## Supplied assets

- Audio: `public/audio/ziyarat-ashura-ali-fani.mp3`, copied unchanged from the user's supplied MP3. Its embedded metadata identifies Ali Fani. Duration is approximately 700.6 seconds, unlike the reference site's 730-second recording.
- Source lyrics: `data/recitations/ziyarat-ashura-source.txt`, preserved from the pasted attachment.
- Website text and timing manifest: `public/data/recitations/ziyarat-ashura.json`.
- Timing audit: `data/recitations/ziyarat-ashura-alignment.csv`.
- Locally hosted Amiri Quran font; the SIL Open Font License is included alongside it.

The pasted document contains 136 Arabic/transliteration/English triplets and four English instruction notes. Notes remain separate from the timed recited lines. None of this text replaces the library's pending Arabic or Urdu translations.

## Timing analysis

The supplied recording was decoded locally at 16 kHz. Arabic word timestamps were obtained with the multilingual Whisper small model on CPU, then matched monotonically to the supplied Arabic. Known-text attention alignment refined the phrase boundaries. Speech-onset detection and vocal-band energy inspection corrected pauses that recognition had attached to an adjacent phrase. The reference site's timestamps were not used to generate these cues.

The manifest includes 136 strictly increasing phrase starts, the audio SHA-256, duration and an amplitude waveform calculated from the supplied recording. The audit retains recognition starts, forced-alignment starts, confidence and the selected method. The opening music is separate from the first spoken line (approximately 5.28 seconds); the final recited phrase ends around 685.3 seconds, followed by the recording's closing audio.

These are machine-aligned phrase cues, not manually annotated syllable boundaries. Small differences can remain around connected phrases and breaths. The cues are editable in the manifest without changing player code.

## Playback behavior

`HTMLAudioElement.currentTime` is the only playback clock. The active line is found from the cue boundaries on playback, seeking and rate changes; a rendered animation frame samples the clock while playing. No interval based on total duration or line length is used.

- Tap a line/number to seek and play it.
- Follow keeps the active line in view. Manual wheel/touch scrolling suspends automatic movement until “Return to current line” is pressed. Follow can also be disabled in settings.
- Transport: play/pause, seek, previous/next line, playback speed, repeat a line or the whole recording, volume/mute, settings.
- Preferences: Arabic font/size/spacing, English text size, translation/transliteration visibility, line numbers, brightness, warm tint, focus, and the shared four appearance modes.
- Audio remains available during in-app navigation. Download provides the original MP3.
- Listening position, rate, volume and preferences persist locally. Reloading restores the position in a paused state.
- Audio uses `preload="none"` until the recitation is opened. It does not download with the homepage.

Routes: `#/recitations` and `#/recitations/ziyarat-ashura`. Home, navigation, footer and global search link to the new section.

## Verification

`tests/recitations.spec.js` validates asset identity and source text, timing order, actual browser audio playback/seeking/rate/repeat, active-line scrolling, resume and preferences, in-app persistence, and containment at 320/390/768/1440 pixels in all four themes. Existing library and annotation tests remain in the full suite.
