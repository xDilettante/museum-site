# Responsive contract

The historical Figma file is available only through its official low-resolution oEmbed thumbnail;
the layer inspector and export API require access that is not available in this environment.
Exact 1920 px geometry is verified against the official screenshot. Responsive values below are
derived from the official 1024/768/420 frame thumbnail and `museum-adaptive.md` hints.

| Range | Continuous constraints | Discrete switches | Verification |
| --- | --- | --- | --- |
| 1025–1920 | capped 1440 px container; three-column Gallery; fluid media | full desktop navigation | desktop section screenshots and intermediate overflow matrix |
| 769–1024 | 20 px gutters; fluid map and media; three-column Gallery | off-canvas menu; compact Welcome; hidden Video description | 1024 screenshot, menu scenarios, 900 px overflow |
| 521–768 | 20 px gutters; two-column Visiting/Gallery; two Video cards | centered Welcome copy; hidden Explore copy; stacked Contacts | 768 screenshot and breakpoint boundary tests |
| 320–520 | fluid images and map; two-column Gallery | one-column Visiting; hidden Tickets artwork; compact controls | 420/390/360/320 screenshots and overflow tests |

Inferred section heights are treated as clipping contracts only for Gallery and compact Welcome,
where the official thumbnail clearly exposes section boundaries. Content-driven sections remain
automatic so intermediate widths and text zoom do not overlap.
