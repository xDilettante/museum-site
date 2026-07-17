# Additional asset provenance

The official `stage1-tasks` Museum asset branch does not currently contain every raster used in
the historical Figma file.

## Tickets artwork

- Project path: `src/assets/img/tickets-img.jpg`
- Source URL: `https://louvre-museum-landing-page.vercel.app/img/tickets-img.jpg`
- Intrinsic size: 720 × 550 px
- SHA-256: `f34111f4554b5be9d27271991afede27605c3715d2beb3dac53dcce8c44ef2f0`

This file was accepted only after a direct visual comparison with the Tickets region in the
official 1920 px reference screenshot. At its native geometry the raster comparison measured
RMSE `0.0133`; the remaining difference is consistent with screenshot JPEG recompression.
It is kept unmodified in the project.

## Booking overview artwork

- Project path: `src/assets/img/overview-img.jpg`
- Source URL: `https://louvre-museum-landing-page.vercel.app/img/overview-img.jpg`
- Intrinsic size: 150 × 120 px
- SHA-256: `63ceeae9d5561766556692055b47578fdadd97dcd842282129d192dce66b74c6`

The historical booking artwork is not present in the current official asset branch. This raster
matches the Booking layout referenced by the task and is kept at its original dimensions.
