import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Colour is checked by a test, not by eye, against the SHIPPED stylesheet.
// The pairs are written out so an omission is visible. Text needs 4.5:1
// (WCAG AA); marks and borders that mean something are graphics and need 3:1. The
// overlapping discs are decoration: what they show is always also in words.

const CSS = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const darkAt = CSS.indexOf('@media (prefers-color-scheme: dark)');
const ideaAt = CSS.indexOf('.tone-idea {');
const light = CSS.slice(CSS.indexOf(':root {'), darkAt);
const dark = CSS.slice(darkAt, ideaAt);
const idea = CSS.slice(ideaAt, CSS.indexOf('}', ideaAt));
// The idea's screen overrides only some tokens, so it is checked over each of the others.
const PALETTES = { light: [light], dark: [dark], 'a returning idea by day': [idea, light], 'a returning idea by night': [idea, dark] };

type RGB = [number, number, number];

function token(palette: string[], name: string): RGB {
  const m = palette.map((block) => block.match(new RegExp(`--${name}:\\s*([^;]+);`))).find(Boolean);
  if (!m) throw new Error(`--${name} is not declared in this palette`);
  const hex = m[1].trim().match(/^#([0-9a-f]{6})$/i);
  if (!hex) throw new Error(`--${name}: ${m[1]} is not a colour this test can read`);
  return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) as RGB;
}

const luminance = (rgb: RGB) => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a: RGB, b: RGB) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const TEXT = 4.5;
const GRAPHIC = 3;

const PAIRS: { fg: string; bg: string; min: number; where: string }[] = [
  { fg: 'text', bg: 'bg', min: TEXT, where: 'everything read' },
  { fg: 'text', bg: 'surface', min: TEXT, where: 'options, fields, the listening pad' },
  { fg: 'text', bg: 'mine-soft', min: TEXT, where: 'the player’s answer, notices, a pressed row' },
  { fg: 'dim', bg: 'bg', min: TEXT, where: 'quieter text' },
  { fg: 'dim', bg: 'surface', min: TEXT, where: 'placeholders, and a note inside an option' },
  { fg: 'mine', bg: 'bg', min: TEXT, where: 'links, the focus ring and the player’s rule' },
  { fg: 'mine', bg: 'mine-soft', min: TEXT, where: 'a link in a notice' },
  { fg: 'mine', bg: 'surface', min: GRAPHIC, where: 'the border of the player’s answer' },
  { fg: 'yes-text', bg: 'yes', min: TEXT, where: 'the answer' },
  { fg: 'idea-text', bg: 'idea', min: TEXT, where: 'the player’s answer and the right one, when they meet' },
  { fg: 'idea', bg: 'bg', min: TEXT, where: 'an idea named on an ordinary screen' },
  { fg: 'button-text', bg: 'button', min: TEXT, where: 'the next action' },
];

describe.each(Object.entries(PALETTES))('%s', (name, palette) => {
  // Right and wrong are never marked on the idea's screen, so its inverted green has no text on it.
  it.each(PAIRS.filter((p) => !(name.startsWith('a returning') && p.fg === 'idea-text')))('$fg on $bg ($where)', ({ fg, bg, min }) => {
    const value = ratio(token(palette, fg), token(palette, bg));
    expect(value, `${value.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
  });
});
