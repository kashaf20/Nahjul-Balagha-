# Nahjul Balagha Digital Library

Responsive React + Vite website containing text imported from the user-supplied 1,024-page PDF.

## Run and validate

```sh
npm install
npm run dev
npm run build
npm test
```

Browser tests use installed Microsoft Edge in headless mode. Change `channel` in `playwright.config.js` if needed.

## Accounts and cloud library

Firebase Authentication (`nahjulbalagah`) handles email/password accounts, Google sign-in, password resets and persistent sign-in. Its public web configuration is loaded in a separate SDK chunk. Reading stays available without an account; Analytics is not initialized.

Signed-in study data lives in MongoDB Atlas behind the same-origin `/api/study` Worker API. The server verifies Firebase ID tokens with Google's public keys, requiring RS256, the expected project issuer/audience and valid token timestamps. Every database query is scoped to the verified UID; client-supplied owner IDs are not used. Responses are private and not cached. The API validates supported keys, JSON structure, record size and optimistic versions. Database errors never return credentials to the browser.

Bookmarks, exact highlights, notes, pencil drawings, profile name, reader preferences, per-passage page, PDF page, per-recitation listening position and recitation preferences sync to the account. The profile offers continue-reading/listening cards and a visible sync/retry status. Browser caches are separated by Firebase UID; signing out restores the separate guest library. Guest marks are imported when the reader chooses **Import this device's study** or signs in through the reading invitation. Offline changes remain queued locally and retry on reconnection; three-way merges preserve concurrent additions and intentional removals. Audio pauses before an account switch so it cannot write the old user's position into the next account.

Guests see an optional English sign-in dialog on their first passage, source-book page or recitation each tab session. Google and email sign-in appear immediately, alongside account creation and password reset. **Continue reading**, the close button and Escape dismiss it without changing the reading destination. Each new guest highlight is saved locally before showing a reminder. Signing in from this dialog explicitly imports this device's study into the account and keeps the current passage open; the profile's separate import control remains available for other sign-in paths. A desktop header action and mobile-menu action also open sign-in. The compact theme-aware native modal keeps its header and guest action visible while only the form body scrolls, including on short phone viewports. Initial focus announces the heading without opening the phone keyboard. It includes password visibility, inline errors, focus trapping, focus restoration and short transitions that respect reduced motion.

On a guest's first letter, an eight-step reader guide appears before sign-in. Each step explains three controls with matching icons, instructions and a screenshot captured from the actual reading workspace. The 24 topics cover annotation tools, colors, saved study, text controls, navigation, PDF sources and reader settings. **Continue to login** finishes the tour and opens the sign-in form in the same dialog; **Skip tour** also opens sign-in. Close and Escape return to reading. Completion or dismissal is remembered on this browser, and **Reader guide** above any passage reopens the tutorial. Signed-in readers can replay it and finish with **Start reading**. Only the current step's image loads; the eight screenshots total about 92 KB and are not requested on the homepage. The modal keeps navigation visible while its body scrolls, supports arrow keys and reduced motion, and prevents reader shortcuts from changing the page behind it. Tutorial examples do not create marks or bookmarks in the reader's library.

For local development, copy `.env.example` to the ignored `.env.local`, set `MONGODB_URI`, then run `npm run db:setup` once. Run `npm run dev:api` and `npm run dev` in separate terminals; Vite proxies `/api` to the local backend on port 8787. The database setup creates a unique `{uid, key}` index. Do not prefix database secrets with `VITE_`.

Production uses the encrypted Worker secret `MONGODB_URI` and the non-secret `MONGODB_DATABASE` setting. Set secrets through the hosting dashboard or `npx wrangler secret put MONGODB_URI`; never commit them. Firebase Email/Password and Google providers must be enabled, with the deployed site's exact hostname in Authentication → Settings → Authorized domains. The current production hostname is configured. No Firebase service-account private key is required for ID-token verification.

Atlas's IP access list must also permit connections from the production backend. Allowing only the developer's current IP makes local tests pass while the deployed API times out. Expiring a temporary network rule removes that connection permission only; it does not delete accounts or saved study. Cloud sync stops until the backend has permitted network access again; device caches keep pending changes. Use a backend with fixed outbound IPs when a narrow production allowlist is required.

API tests cover unauthenticated access, account isolation, invalid/oversized data, stale writes and safe errors. Sync-engine tests cover offline recovery, concurrent additions/deletions, edits during uploads and stale responses after sign-out. Real verification accounts also exercised cross-browser highlights, bookmarks, PDF progress and Dua Noor resume against Firebase and Atlas on the deployed production site, including account isolation and source controls at 320, 390 and 1440px.

## Imported edition

Peak of Eloquence: Nahjul-Balagha, Seventh U.S. Edition (2009). Edited by Yasin T. Al-Jibouri; published by Tahrike Tarsile Qur'an, Inc. Title-page commentary credit: Martyr Ayatollah Murtada Mutahhari. The edition is in English, not a parallel Arabic/Urdu edition.

- 238 sermon entries (source numbers 1–239, skipping 24)
- 79 letter entries, including documents, instructions, wills, and invocations
- 489 saying entries, including the nine explanatory selections
- All 1,024 extracted pages, including introductions, commentary, references, back matter, and notes pages
- Original PDF linked from each reader and source page

No missing text or translations have been generated. English text, notes and commentary are retained in the source's sequence. Content is machine-extracted and not fully proofread. Source typography and footnote placement can differ from extracted text. Original PDF pages remain available for comparison. The saying labelled 352 between 331 and 333 is indexed as 332 with an explicit editorial note. Two sermon headings joined to superscript footnote numbers are indexed as 92 and 96. The skipped Sermon 24 is documented rather than filled from another edition. No reuse license was identified in the supplied book.

## Data and reproducible import

- `public/data/library.json`: 806 structured entries, page sections and suggested topics
- `public/data/pages.json`: every page's original extracted text
- `src/data/source.json`: edition metadata and source SHA-256
- `scripts/import-report.json`: counts, numbering notes and import checks
- `public/source/nahjul-balagha.pdf`: unchanged source document

```sh
python -m pip install pymupdf
python scripts/import_pdf.py public/source/nahjul-balagha.pdf
```

The importer is intentionally specific to this edition and asserts expected counts, unique identifiers and numbering gaps. Topic tags are automatic keyword suggestions drawn from the English text and commentary, not scholarly classifications. The source-book search covers all pages independently of the structured collections.

The interface provides pagination, exact numbered-reference search, full-text collection search, source-book search, bookmarks, text-size controls, deep links and dark mode. Bookmarks and theme preferences use localStorage. Data is loaded as separate static JSON assets. Deploy the `dist/` folder to a static host with compression enabled.

Firebase accounts and MongoDB Atlas study storage are included. An editorial admin system is outside this implementation.

## Recitation audio

Ziyarat Ashura, Dua Ahad and Dua Noor use the supplied Ali Fani recordings, Arabic text, transliteration and English translation. Their manifests live in `public/data/recitations/`; source text and alignment audits are in `data/recitations/`. Timings come from local Arabic acoustic alignment, with reviewed recording differences. Dua Ahad preserves all 80 supplied lines: line 63 is not recited in this recording and is marked accordingly; the final line stays active through all three repetitions. The recording's opening Bismillah has a separate synchronized cue, with the same text and translation as the user-supplied Ashura opening. Dua timing revision 2 was cross-checked against independent Arabic transcription and word-attention estimates; the audit labels those estimates separately because they can include preceding silence.

Dua Noor (`#/recitations/dua-noor`) preserves the original 2:02 MP3 and provides 16 synchronized phrases with Arabic, transliteration and English from the supplied screenshots. The accompanying pasted translation is Persian and remains in the source archive, not mislabeled as English. Two extra phrases present only in the transliteration screenshot are absent from the Arabic, English and recording; they are documented as variants and excluded from timed lyrics. The final sustained vowel is kept active through 111.8 seconds, followed by the recording's silent outro. The source, SHA-256 and reviewed acoustic boundaries are stored alongside the other recitations.

One persistent audio element serves all three tracks. Playback continues across internal navigation with a compact bottom player, pause/resume, expanded controls and a link back to the current recitation. Selecting another page does not replace the active recording. Explicit playback switches tracks and saves separate listening positions in localStorage. Reload restores the selected recitation's position paused. Preferences are shared across tracks; audio downloads are available from Reading Settings. No audio downloads on the homepage until a recitation is opened. The displayed name and canonical link are Dua Ahad (`#/recitations/dua-ahad`); earlier `dua-ahd` links and saved listening positions remain compatible.

Highlighting follows the native media clock on each animation frame, including seeks and playback-speed changes. Follow scrolls the current Arabic line into the space between the header and transport. Opening a recitation from the mini player reveals the current line even when paused or Follow is off, after the reading DOM is ready. Manual touch/wheel scrolling pauses Follow briefly, with a return-to-line button. Reading settings offer four themes, Arabic font/size, brightness, transliteration, translation and focus mode. On desktop, opening the 320px settings sidebar gives the lyrics their own visible scrollbar and keyboard scroll area beside it. The sidebar scrolls independently and uses the active theme palette. Closing settings restores the same reading position in the document. Document and nested scrollbars share a thin, theme-aware style.

## Interface and responsive layout

The shared base is in `src/professional.css`, the editorial layout and themes in `src/reference.css`, and recitation layouts in `src/recitations.css`. The homepage uses the supplied 10-second sunlit video of emerald books, with the 197 KB WebP photograph as an immediate poster and playback fallback. Silent H.264 MP4s use fast-start metadata: 993 KB at 1280×720 for desktop and 430 KB at 768×432 for phones. Each entry selects one version without downloading both on resize. Video autoplays muted, inline and on a continuous loop without visible playback controls; reduced-motion users see the photo. Hidden tabs pause playback and resume when visible. Versioned video files have immutable cache headers. Other pages do not download hero video. Desktop copy overlays a dark gradient on the left; phones use centered copy over a warm textured backdrop, with a soft mask blending into the brighter artwork below. Light, Sepia, Gray and Dark appearances share the same layout tokens.

Navigation collapses into an accessible menu before the desktop header becomes crowded. On phones, cards stack, the profile header uses a grid, and reader tools become a sticky two-row toolbar. Fields use 16px text to avoid focus zoom on mobile browsers. Profile section tabs and source-book navigation can scroll inside their own rows without widening the page. Light and dark modes use the same layout tokens.

Browser tests exercise eight pages at 320, 390, 768, 1024 and 1440px, including overflow, profile-name width, toolbar tap targets and opening/closing the mobile menu. These checks use Chromium/Edge; physical-device testing is still useful before a public launch.

## Reading and saved study

The reader displays one source page at a time with a restrained gold frame. Reader controls include text size, copy, bookmarks and language tabs. Arabic and Urdu buttons and RTL typography are prepared; their text remains pending the user's source. No machine translations have been added.

- Marker: select a word or passage to save a highlight in one of four colors.
- Pencil: draw on the page; strokes save automatically.
- Note: select text and save a personal reflection.
- Eraser: tap an existing highlight or pencil stroke to remove it.
- Undo: remove the most recent annotation on the current page.

Guest annotations use `nahjul-annotations-v1` in localStorage. Signed-in caches use UID-specific keys and sync through the authenticated account API described above. Text selections store offsets into stable paragraph IDs, with the content ID, language, page, selected quote, color and creation date. Drawings use normalized page coordinates; font size and viewport changes can change alignment with reflowed text. Export saved study for an independent backup.

The profile has separate collections at `#/profile/highlights`, `#/profile/saved`, `#/profile/notes` and `#/profile/drawings`. Highlight cards show the exact words without truncation, their reference and page, and offer search, color filters, sorting, copying and returning to the marked text. Selections across paragraphs share a `groupId` and display as one complete highlight. Existing records without that field remain readable and keep their original IDs.

`public/data/translations.json` can accept separately attributed, matched entries keyed by content ID and `ar` / `ur`. Cross-edition numbering must be verified before adding text.

On phones the homepage hero uses centered copy, a primary reading action and reserved space for the supplied sunlit artwork. A warm photo texture behind the copy and a gradual video fade create a continuous background without a solid black panel or a hard horizontal seam. The desktop hero also links directly to recitations. Recitation headers use compact responsive spacing.

The audio transport shows the recitation title, active line and elapsed time, with centered previous/play/next controls and a direct Follow toggle. Its static waveform is memoized so clock updates do not rebuild the SVG. The compact player still controls the same audio across internal navigation.

Cloudflare deployment uses `wrangler.jsonc` and `worker.js`, with Node.js compatibility for the MongoDB driver. `/api/*`, `/audio/*` and `/video/*` run through the Worker; other assets retain normal static delivery. The Worker returns actual `206` byte ranges for MP3 and MP4 requests, including exact `Content-Range` and `Content-Length`, so lyric seeking and mobile background playback work on the production host. This addresses the [Workers static-assets Range limitation](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests). The original recitation recording bytes are unchanged. Run `npm run deploy`; its configured custom build runs `npm run build` first, including on fresh GitHub checkouts without a `dist` directory.
