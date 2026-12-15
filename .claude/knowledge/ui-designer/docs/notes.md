Sources checked 2026-12-14 by Otto (agent-builder run).

# Sable (ui-designer) — notes

- WCAG 2.2 SC 1.4.3: text needs contrast >= 4.5:1; large-scale text >= 3:1. [fetched] https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- Ratios are not rounded: 4.499:1 fails 4.5:1. [fetched] https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- Icon-like characters (e.g. "X" close, ">" arrow) count as non-text and fall under SC 1.4.11 Non-text Contrast (3:1). [fetched] https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- The Color API returns `contrast.value` (#000000 or #FFFFFF) per colour — a hint only; still compute the real ratio. [fetched] https://www.thecolorapi.com/docs
- Manifest `theme_color`/`background_color` and icons shape the installed-app look and splash screen. [fetched] https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
