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

Timing revision 2 replaces the earlier recognition/pause-based estimates with Arabic acoustic CTC forced alignment against the complete supplied text. The recording was decoded locally at 16 kHz and aligned at 20 ms frame resolution using [the Arabic XLSR acoustic model](https://huggingface.co/jonatasgrosman/wav2vec2-large-xlsr-53-arabic). Overlapping text windows keep repeated phrases tied to their actual place in the recording. The reference site's timestamps were not used.

The review corrected 27 starts by more than 450 ms (up to about one second). Line 122 required an isolated-prefix correction: the acoustic path borrowed an alif from the preceding “al-Husayn”; the remaining phonemes and intervening vocal pause locate the next “Allahumma” at 604.52 seconds. The audit retains the previous, recognition, attention and acoustic timestamps with confidence and the selected method.

The manifest includes 136 strictly increasing phrase starts, the unchanged audio SHA-256, duration and an amplitude waveform calculated from the supplied recording. The first spoken line starts at approximately 5.30 seconds; the final recited phrase ends around 686.42 seconds, followed by closing audio. The model and analysis environment are local development tools, not website downloads or runtime dependencies.

These are machine-aligned phrase cues, not manually annotated syllable boundaries. Small differences can remain around connected phrases and breaths. The cues are editable in the manifest without changing player code.

## Playback behavior

`HTMLAudioElement.currentTime` is the only playback clock. Every animation frame checks cue boundaries; only the elapsed-time label is throttled. Cue transitions commit immediately, without waiting for the label update or a background-color fade. Seeking, speed changes and returning to the tab resynchronize with the audio element. No interval based on total duration or line length is used. The timing manifest is revalidated and uses a revisioned URL to avoid a stale cached timing map.

- Tap a line/number to seek and play it.
- Follow uses one cancellable animation and measures the phone's visual viewport, sticky header and audio player. It centers the verse in the unobstructed reading area; oversized verses anchor to the Arabic text. Resizing, font changes and focus mode trigger a new measurement. Distant seeks jump directly rather than animating through many pages; reduced-motion preferences are respected.
- Manual wheel/touch scrolling suspends movement for 3.5 seconds; continued gestures extend the pause. Following then resumes automatically, or immediately through “Return to current line”. The settings panel suspends movement while open. Follow can also be explicitly disabled in settings.
- Transport: play/pause, seek, previous/next line, playback speed, repeat a line or the whole recording, volume/mute, settings.
- Preferences: Arabic font/size/spacing, English text size, translation/transliteration visibility, line numbers, brightness, warm tint, focus, and the shared four appearance modes.
- Audio remains available during in-app navigation. Download provides the original MP3.
- Listening position, rate, volume and preferences persist locally. Reloading restores the position in a paused state.
- Audio uses `preload="none"` until the recitation is opened. It does not download with the homepage.

Routes: `#/recitations` and `#/recitations/ziyarat-ashura`. Home, navigation, footer and global search link to the new section.

## Verification

`tests/recitations.spec.js` validates asset identity and source text, timing order, actual browser audio playback/seeking/rate/repeat, active-line scrolling, resume and preferences, in-app persistence, and containment at 320/390/768/1440 pixels in all four themes. `tests/recitation-sync.spec.js` checks real audio cue transitions at normal/double speed, unobstructed mobile positioning, settled scroll behavior, visual-viewport resizing, a native emulated phone swipe with automatic resume, and larger Arabic text/focus mode. Existing library and annotation tests remain in the full suite.
