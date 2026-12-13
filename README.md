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
