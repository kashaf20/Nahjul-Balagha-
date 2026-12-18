# Transparent brand asset

Source: `public/images/nahjul-balagha-logo.png` (supplied by the user, preserved unchanged).

Website asset: `public/images/nahjul-balagha-logo-transparent.png`.

Processing mode: built-in image generation tool, image edit with `transparent_background: true`. Verified RGBA output with an alpha range of 0–255. No cream container background is applied to the footer.

Dark-theme asset: `public/images/nahjul-balagha-logo-dark.png`, created with the same built-in image edit tool and transparency enabled. Warm ivory lettering and emblem retain the gold details. Header switches assets with the site's selected theme; the emerald footer always uses the dark-theme asset. No monochrome CSS filter is applied.

## Website delivery optimization

The website serves `nahjul-balagha-logo-light-660.webp` (53,292 bytes) and `nahjul-balagha-logo-dark-660.webp` (60,376 bytes). These are 660×220 derivatives for a maximum 330×110 CSS display at 2× density, encoded with lossless WebP after resizing. Both retain alpha transparency. Original full-resolution PNGs are preserved. This reduces transfer size by about 90% per logo.

Reproduce either derivative with Sharp CLI (replace the source/output names for the other theme):

```powershell
npm exec --yes --package=sharp-cli -- sharp -i public/images/nahjul-balagha-logo-transparent.png -o public/images/nahjul-balagha-logo-light-660.webp -f webp --lossless --effort 6 resize 660 220
```

The HTML head preloads the logo matching the saved theme before React starts. Header and loading-screen logos request high priority; the footer logo loads lazily at low priority. The loading screen uses the selected theme, avoiding a light-logo request before rendering a dark header.

## Final edit prompt

Use case: background-extraction. Edit target: the supplied Nahjul Balagha logo. Remove ALL of the cream/beige parchment background, fog, vignette, fuzzy gray outer halo and shadows, including background inside the arch, between letters, and around the book. Output a clean web-ready logo cutout on a truly transparent alpha background, not a checkerboard illustration. Preserve the existing identity: left deep-green pointed arch with fine gold outline, quill and open book, faint gold mosque silhouettes belonging to emblem, vertical gold separator, the exact dark green serif wordmark 'Nahjul Balagha', gold horizontal rule with central diamond, and the exact smaller tracked lettering 'THE DIGITAL LIBRARY'. Keep the spelling, shapes, composition and green/gold palette. Flat crisp artwork, no added drop shadow or glow. Tight canvas with a small even transparent margin around the actual logo; wide horizontal aspect ratio approximately 4.4:1. Do not redesign or add elements. The only changes are background removal and edge cleanup.

## Dark-theme edit prompt

Use case: precise-object-edit. Asset type: matching dark-theme website logo. Edit target: supplied transparent Nahjul Balagha logo. Create the SAME logo adapted only in color for a deep emerald dark background. Change all dark green artwork and letters to solid warm ivory (#f5efdc): exact serif wordmark "Nahjul Balagha", smaller tracked "THE DIGITAL LIBRARY", arch, quill and book details. Preserve the warm gold (#c9a54c) outlines, vertical separator, horizontal rule with diamond, book accents and mosque silhouettes. Preserve composition, spelling, proportions, typography, strokes, and placement of every element; do not redesign. Keep original wide 3:1 canvas, 2172x724 layout and transparent margins so light/dark switching stays aligned. Crisp flat ivory and gold artwork with fully opaque interior strokes, clean antialiasing. Output true transparent alpha everywhere outside logo artwork and between letters, inside arch around elements. No background color, no parchment, no glow, no shadow, no fog, no mockup, no extra text. This is a color-only variant of the existing identity.
