# Missing Museum assets

The official Stage 1 asset bundle does not include the six raster images used by the `Visiting` cards. The public Figma file is visible through the available integration, but the current account cannot export its image layers. The live Google Street View previews linked by the assignment no longer reproduce the six reference crops reliably.

The layout therefore uses clearly labelled local SVG placeholders from `src/assets/visiting/placeholders/`. They preserve the reference image box (`440 × 285`) and must not be treated as final visual assets.

| Card | Expected replacement | Intrinsic size | Status |
| --- | --- | --- | --- |
| Royal Palace | `src/assets/visiting/royal-palace.jpg` | 440 × 285 px | Missing official export |
| Denon Wing | `src/assets/visiting/denon-wing.jpg` | 440 × 285 px | Missing official export |
| Colonnade Perrault | `src/assets/visiting/colonnade-perrault.jpg` | 440 × 285 px | Missing official export |
| Greek Hall | `src/assets/visiting/greek-hall.jpg` | 440 × 285 px | Missing official export |
| Mona Lisa | `src/assets/visiting/mona-lisa.jpg` | 440 × 285 px | Missing official export |
| Night Palace | `src/assets/visiting/night-palace.jpg` | 440 × 285 px | Missing official export |

When official exports become available, add the JPG files at the paths above and update the six `src` attributes in `index.html`. Do not resize or recompress the source exports.
