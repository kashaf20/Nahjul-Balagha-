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

Authenticated accounts, an editorial admin system, database storage and audio remain outside this frontend implementation.

## Reading and saved study

The shared ivory, emerald and antique-gold design is applied across the homepage, collections, topics, about page, source book, reader and local profile. The reader displays one source page at a time inside an ornamental frame.

Study tools:
- Marker: select text to save a highlight in one of four colors.
- Pencil: draw directly on the page; strokes save automatically.
- Note: select text, then save a personal reflection.
- Eraser: click an existing highlight or pencil stroke to remove it.
- Undo: remove the most recent annotation on the current page.
- Profile: filter saved highlights, notes, drawings and bookmarks; reopen the exact page, delete individual items, change your local display name, or export a JSON backup.

Annotations use `nahjul-annotations-v1` in localStorage. Text selections are stored as offsets into stable paragraph IDs, with the content ID, language, page, selected quote, color and creation date. Drawings use normalized page coordinates; changes to text size or viewport can change their alignment with the reflowed text. Export saved study to back up this browser's data.

Arabic and Urdu buttons and RTL styling are prepared. Per the user's instruction, their actual text remains pending a supplied source. No machine translations have been added. `public/data/translations.json` can accept separately attributed, matched entries keyed by content ID and `ar` / `ur`; the importer must verify cross-edition numbering before adding them.

## Visual asset

`public/images/library-hero.png` was generated using the built-in image generation tool. Final prompt: a luxurious scholarly book product photograph, emerald green leather Nahjul Balagha with gold embossed borders and Arabic title on a cream travertine pedestal, ivory plaster wall, soft olive leaf shadows, warm afternoon light, blank cream space at left; photorealistic editorial style, no UI or watermark. The reference's frame is recreated as responsive CSS borders and ornaments rather than embedding the checkerboard reference image.

## Profile collections and ornamental frame

The profile has separate addressable collections: `#/profile/highlights`, `#/profile/saved`, `#/profile/notes` and `#/profile/drawings`. The large collection cards and sidebar open those sections directly. Highlight cards display the exact selected words without truncation, show their reference and page, and support word search, color filtering, sorting, copying and returning to the marked text in context. Empty filtered results are distinguished from an empty collection.

Selections spanning multiple paragraphs share a `groupId` and appear as one highlight with every selected portion preserved. Existing records without that field continue to display individually; original localStorage records are retained. Deleting a grouped highlight removes all its paragraph portions together.

`OrnamentalFrame.jsx` draws fixed-proportion SVG floral corners with continuous CSS gold rules and center diamonds. It is shared by the reading pages and the source book, scales to mobile widths, and does not capture text selection or pencil events.
