# Reference-based interface update

Reference inspected: https://imamandscience.com/ — homepage, article index, reader, reader settings, saved page and mobile layout.

Scope confirmed by the user: keep the Nahjul Balagha branding and existing library; adapt the reference's design. No reference articles, books or recitations were imported.

## Interface

- Compact header with active-page dots, Book PDFs shortcut, search, saved study and a mobile navigation drawer.
- White/black editorial styling, rounded cards, large headings and locally hosted Manrope (SIL Open Font License included in `public/fonts/Manrope-OFL.txt`).
- Existing book hero artwork retained; transparent optimized light/dark brand assets retained.
- Four persistent appearance choices: Light, Sepia, Gray and Dark.
- Passage cards populated from the existing 806 entries. Source reader retains all 1,024 PDF pages.
- Global search dialog with collection filters, reference matching, result navigation, keyboard shortcuts, focus management and mobile sizing.
- Floating reader dock with contents, saved state, reading progress, focus mode and settings. Reader settings persist font, size, spacing, reading width and brightness.
- Existing marker, pencil, eraser, notes, exact saved highlight sections, export, language placeholders and PDF download are preserved.

## Data compatibility

The PDF, extracted content, numbering and source metadata are unchanged. Existing `bookmarks`, `nahjul-annotations-v1`, `nahjul-profile-name`, `lastRead` and `nahjul-font-size` storage remain compatible. Reading preferences are stored separately as `nahjul-reading-preferences`.

## Validation

`npm run build` and the Playwright suite cover the source archive, collections, page search, bookmarks, highlights/notes/drawings and their persistence, language placeholders, mobile navigation, containment at 320/390/768/1024/1440 pixels, appearance persistence, global keyboard search, contents and reader settings.
