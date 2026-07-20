# Museum Visiting assets

The official Stage 1 asset bundle does not include the six raster images used by the `Visiting`
cards. Four of the six frames were later exported directly from the official Figma file
"Museum 04.09" (frame size 440 × 424: a 440 × 285 photo box plus baked-in caption text). The
photo box (rows 0–284, fully opaque in the export alpha channel) was cut out without resizing
or recompression and is used as the card image. Each export was verified against the official
1920 px reference screenshot (normalized correlation ≥ 0.985 at the exact card positions; the
residual is consistent with the screenshot's JPEG recompression).

| Card | File | Intrinsic size | Status |
| --- | --- | --- | --- |
| Royal Palace | `src/assets/visiting/royal-palace.png` | 440 × 285 px | Official Figma export (photo box crop) |
| Denon Wing | `src/assets/visiting/denon-wing.png` | 440 × 285 px | Official Figma export (photo box crop) |
| Colonnade Perrault | `src/assets/visiting/colonnade-perrault.png` | 440 × 285 px | Official Figma export (photo box crop) |
| Greek Hall | `src/assets/visiting/greek-hall.png` | 440 × 285 px | Official Figma export (photo box crop) |
| Mona Lisa | `src/assets/visiting/placeholders/mona-lisa.svg` | 440 × 285 px | Missing official export; labelled placeholder |
| Night Palace | `src/assets/visiting/placeholders/night-palace.svg` | 440 × 285 px | Missing official export; labelled placeholder |

The `Mona Lisa` and `Night Palace` frames could not be exported from the Figma file in this
environment. Their cards keep the clearly labelled local SVG placeholders that preserve the
reference image box (`440 × 285`). They must not be replaced with screenshot crops or invented
imagery. When the two official exports become available, crop the 440 × 285 photo box the same
way, place the files at `src/assets/visiting/{mona-lisa,night-palace}.png`, and update the two
`src`/`alt` attributes in `index.html`.
