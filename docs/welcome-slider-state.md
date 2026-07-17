# Welcome slider state contract

The carousel uses the five official `welcome-slider` images and two temporary edge clones. Clones are hidden from the accessibility tree and only make the first/last transition continuous.

## States

- `idle`: one slide is centered; arrows, bullets, keyboard input, and drag can start a transition.
- `dragging`: the active pointer controls the track offset. Vertical touch scrolling remains available through `touch-action: pan-y`.
- `animating`: the track is settling on an exact slide boundary. Further actions update the desired index and are applied after the current transition.

## Invariants

- Exactly one original slide is exposed to assistive technology.
- The counter, highlighted bullet, and logical slide index are updated from the same state.
- The resting transform is always an integer multiple of the viewport width.
- Fast repeated input is reduced to a desired logical index; it cannot leave the track between slides.
- First-to-last and last-to-first transitions use edge clones, then reset without animation.
- `prefers-reduced-motion` shortens movement without removing any interaction.

## Input

- Previous/next buttons move one position and wrap indefinitely.
- Bullets request a logical slide; the shortest cyclic route is used.
- Mouse, pen, and touch use Pointer Events with a 12% viewport threshold capped at 80 px.
- `ArrowLeft` and `ArrowRight` work while the carousel or one of its controls has focus.

Exact timing was inferred from the official desktop screenshot and task behavior because the Figma inspector is unavailable. It is isolated in CSS and `TRANSITION_FALLBACK_MS` for later correction.
