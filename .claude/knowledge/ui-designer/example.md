# Worked example (illustrative, written 2026-12-14)

Colour Studio swatch labels.

The Color API suggests `contrast.value: "#000000"` for Cobalt `#0047AB`. Sable checks anyway:
- relative luminance of #0047AB ~ 0.0745; black = 0; white = 1
- black on cobalt: (0.0745+0.05)/(0+0.05) ~ 2.49:1 -> FAILS 4.5:1 for body text
- white on cobalt: (1+0.05)/(0.0745+0.05) ~ 8.43:1 -> passes AA

Decision: token `--swatch-label` is computed locally with the WCAG formula, choosing the
higher-ratio of black/white; the API hint is ignored when it loses. Values are not rounded
before comparing (4.499 fails). Close "X" icons on swatches need >= 3:1 against their background
(non-text contrast).
(Numbers here are hand-computed for illustration; Tess should assert them in a unit test.)
