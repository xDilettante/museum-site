# Video component state contract

## Sources and desktop design contract

- `observed`: official Museum desktop screenshot at a 1920 px viewport.
- `observed`: `museum-dom.md` custom-player and Video-slider rubric.
- `observed`: five local MP4 files and matching 1280 × 720 posters from the official assets bundle.
- `observed`: five YouTube URLs from the official assets README.
- `inferred`: Video section height is 1392 px; the white section starts immediately after Explore and ends at Gallery.
- `observed`: desktop content container is 1440 px wide, from x=240 to x=1680.
- `observed`: main player is 1440 × 740 px: 650 px media plus a 90 px controls bar.
- `observed`: the supplemental slider shows three 16:9 cards, approximately 452 × 254 px, with a 42 px gap.
- `assumed`: inline SVG control icons reproduce the reference geometry because direct Figma icon export is unavailable.

## Main player states

The media element is the source of truth. DOM state is derived from media and Fullscreen API events.

| State | Entered by | Observable DOM/ARIA | Exit |
| --- | --- | --- | --- |
| `paused` | initial load, `pause`, source change | centre Play visible; panel button says “Play”; `aria-pressed=false` | successful `play()` |
| `playing` | media `play` event | centre Play hidden; panel button says “Pause”; `aria-pressed=true` | `pause`, `ended`, source change |
| `seeking` | progress pointer/key input starts | progress UI follows the range value; `timeupdate` cannot overwrite the dragged value | range `change`, pointer release, source change |
| `ended` | media `ended` event or seek to duration | media paused; centre Play visible; progress at the end until replay/source change | Play restarts from zero; source change resets progress |
| `fullscreen` | player wrapper becomes `document.fullscreenElement` | wrapper fills viewport; controls stay inside; button says “Exit fullscreen” | fullscreen exit or rejected request |

`fullscreen` is an orthogonal state: the player can be paused or playing while fullscreen.

### Main-player transitions

| From | Event and guard | To | Effect |
| --- | --- | --- | --- |
| paused/ended | Play request; media can play | playing | stop YouTube players; call `video.play()` |
| playing | Pause request | paused | call `video.pause()` |
| paused/playing | progress input; finite duration | seeking | set preview progress and `currentTime` |
| seeking | change/pointer release | paused/playing | resume event-driven progress updates |
| any | source change | paused | pause, replace src/poster, load, set time and progress to zero |
| any | mute request | same | update `video.muted`; UI follows `volumechange` |
| any | rate shortcut | same | clamp rate to 0.25–2; show one restartable overlay timer |

## Video-slider states

| State | Observable state | Allowed events |
| --- | --- | --- |
| `idle` | track transform is exactly zero; one bullet and one slider item are active | arrow, bullet, YouTube Play |
| `animating` | track moves by exactly one card step; controls can update only the queued target | arrow/bullet requests are collapsed into one latest target |
| `youtube-playing` | exactly one card owns an iframe and displays Pause | same-card Pause, another-card Play, arrow, bullet, local-video Play |

`youtube-playing` is independent from the track state, but navigation always transitions it to stopped before animation.

## Invariants

1. At most one YouTube video is playing.
2. The main local video and a YouTube slide never intentionally play at the same time.
3. After a main-video source change, `currentTime` and progress are zero.
4. Buttons, labels, `aria-pressed`, and visual icons are derived from actual media/fullscreen events.
5. Rapid navigation requests are collapsed to a stable latest target; the track cannot remain between positions.
6. After animation, the active slider window is aligned to the viewport origin and three cards occupy the expected columns.
7. Slider navigation stops YouTube, pauses the local video, resets it, then updates source/poster and the active bullet.
8. A rate overlay owns at most one timeout; a subsequent change clears and restarts it.
9. Destroying or replacing a YouTube card removes its iframe from the registry; stopped instances do not retain timers.

## Keyboard contract

- `Space`: Play/Pause and `preventDefault()`.
- `KeyM`: mute/unmute.
- `KeyF`: enter/exit wrapper fullscreen.
- `Shift + Comma`: increase speed by 0.25, per the official rubric.
- `Shift + Period`: decrease speed by 0.25, per the official rubric.
- Shortcuts are ignored while focus is in `input`, `textarea`, `select`, or `[contenteditable]`.

## Acceptance checks

- State changes are verified from `HTMLVideoElement` properties and component data attributes.
- No range value or CSS fill contains `NaN`.
- Fullscreen rejection is handled and does not create an unhandled error.
- Slider ends every transition at `transform: translateX(0px)`.
- Local assets return successful responses; YouTube network availability is reported separately from local application errors.
