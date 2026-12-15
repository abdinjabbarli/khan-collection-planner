// WCAG 2.x contrast ratios for the KHAN palette tokens (src/styles/tokens.css). Run: node .claude/knowledge/ui-designer/examples/contrast.mjs
// Formula: https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs = [
  ['text', 'charcoal on cream', '#2b2b2b', '#f6f0e4'], ['text', 'muted on cream', '#5e5146', '#f6f0e4'],
  ['text', 'white on burgundy', '#fffdf8', '#6d1a2c'], ['text', 'burgundy on cream', '#6d1a2c', '#f6f0e4'],
  ['text', 'danger on cream', '#8a1c1c', '#f6f0e4'], ['text', 'idea badge', '#4a3326', '#ece3d0'],
  ['text', 'design badge', '#3f2a55', '#e8dff0'], ['text', 'sample badge', '#5a3a00', '#fbe3b8'],
  ['text', 'ready badge', '#1f4a28', '#d6ead2'], ['non-text', 'border on cream', '#b9a98f', '#f6f0e4'],
];
let fail = 0;
for (const [kind, name, fg, bg] of pairs) {
  const r = ratio(fg, bg); const min = kind === 'text' ? 4.5 : 3; const ok = r >= min; if (!ok) fail++;
  console.log(`${ok ? 'pass' : 'FAIL'}  ${r.toFixed(2)}:1  (min ${min})  ${name}`);
}
console.log(fail ? `${fail} pair(s) below the minimum` : 'all pairs meet the minimum');
