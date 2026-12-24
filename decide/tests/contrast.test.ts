import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Colour is checked against the stylesheet as written, not by eye. The pairs are written out so an
// omission shows. Text needs 4.5:1 (WCAG AA); edges and marks that mean something need 3:1.

const CSS = readFileSync(join(import.meta.dirname, '../src/style.css'), 'utf8');
const nightAt = CSS.indexOf('@media (prefers-color-scheme: dark)');
const PALETTES = { day: CSS.slice(0, nightAt), night: CSS.slice(nightAt) };

function luminance(palette: string, name: string) {
  const hex = palette.match(new RegExp(`--${name}:\\s*#([0-9a-f]{6});`))?.[1];
  if (!hex) throw new Error(`--${name} isn’t a plain colour in this palette`);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const PAIRS: [string, string, number, string][] = [
  ['ink', 'blotter', 4.5, 'everything read'],
  ['ink', 'paper', 4.5, 'what is being typed, and a pressed row'],
  ['ink', 'stain', 4.5, 'a word that matched'],
  ['soft', 'blotter', 4.5, 'quieter text'],
  ['soft', 'paper', 4.5, 'a hint inside a field'],
  ['blotter', 'ink', 4.5, 'the words on the main button'],
  ['edge', 'blotter', 3, 'the edge of a field or a button'],
  ['edge', 'paper', 3, 'the edge of a field, from inside'],
];

describe.each(Object.entries(PALETTES))('%s', (_, palette) => {
  it.each(PAIRS)('%s on %s is at least %s:1 (%s)', (front, back, least) => {
    const [hi, lo] = [luminance(palette, front), luminance(palette, back)].sort((a, b) => b - a);
    expect((hi + 0.05) / (lo + 0.05)).toBeGreaterThanOrEqual(least);
  });
});
