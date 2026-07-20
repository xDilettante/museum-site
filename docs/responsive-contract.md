# Responsive contract

The historical Figma layer inspector requires edit access that is not available in this environment.
Exact observable geometry is verified against local high-resolution official screenshots at 1920,
1024, 768 and 420 px, with `museum-adaptive.md` defining the acceptance tolerance and switches.

| Range | Continuous constraints | Discrete switches | Verification |
| --- | --- | --- | --- |
| 1025–1920 | capped 1440 px container; three-column Gallery; fluid media | full desktop navigation | desktop section screenshots and intermediate overflow matrix |
| 769–1024 | 20 px gutters; fluid map and media; three-column Gallery | off-canvas menu; compact Welcome; hidden Video description | 1024 screenshot, menu scenarios, 900 px overflow |
| 521–768 | 20 px gutters; two-column Visiting/Gallery; two Video cards | centered Welcome copy; hidden Explore copy; stacked Contacts | 768 screenshot and breakpoint boundary tests |
| 320–520 | fluid images and map; two-column Gallery | one-column Visiting; cropped Tickets artwork above a centered calculator; compact controls | 420 reference comparison; 420/320 screenshots; 390/360/320 overflow tests |

Official endpoint section heights are regression-checked with the task's ±10 px tolerance. The CSS
keeps content-driven heights at intermediate widths so text zoom and widths between frames do not
overlap; only Gallery retains its explicit clipping contract.
