import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

function block(selector: string): Record<string, string> {
  const m = css.match(new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `${selector} block not found`);
  const out: Record<string, string> = {};
  for (const [, name, value] of m[1]!.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[name!] = value!;
  return out;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground token, background token, minimum ratio]: WCAG AA is 4.5:1 for normal text
const PAIRS: [string, string, number][] = [
  ["foreground", "background", 4.5], ["foreground", "card", 4.5],
  ["muted-foreground", "background", 4.5], ["muted-foreground", "card", 4.5], ["muted-foreground", "muted", 4.5],
  ["primary", "background", 4.5], ["primary", "card", 4.5], ["primary-foreground", "primary", 4.5],
  ["secondary", "background", 4.5], ["secondary", "card", 4.5], ["secondary-foreground", "secondary", 4.5],
  ["success", "card", 4.5], ["warning", "card", 4.5], ["danger", "card", 4.5],
  ["success", "background", 4.5], ["warning", "background", 4.5], ["danger", "background", 4.5],
];

for (const theme of [":root", ".dark"]) {
  test(`every text/background pair meets WCAG AA in ${theme}`, () => {
    const t = block(theme);
    for (const [fg, bg, min] of PAIRS) {
      assert.ok(t[fg] && t[bg], `${theme}: missing --${fg} or --${bg}`);
      const ratio = contrast(t[fg]!, t[bg]!);
      assert.ok(ratio >= min, `${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1 (< ${min})`);
    }
  });
}

test("light and dark themes define exactly the same tokens", () => {
  assert.deepEqual(Object.keys(block(":root")).sort(), Object.keys(block(".dark")).sort());
});

test("every semantic colour is exposed to Tailwind through @theme", () => {
  for (const name of Object.keys(block(":root"))) assert.match(css, new RegExp(`--color-${name}:\\s*var\\(--${name}\\)`), name);
});

test("reduced-motion is respected in CSS", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

// Soft badges are drawn as the colour on a 10% tint of itself (bg-<tone>/10). 14% already fails for "success" in light mode.
function mix(fg: string, bg: string, a: number): string {
  const ch = (i: number) => Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, "0");
  return `#${ch(1)}${ch(3)}${ch(5)}`;
}
for (const theme of [":root", ".dark"]) {
  test(`10% tinted badges keep AA contrast in ${theme}`, () => {
    const t = block(theme);
    for (const tone of ["primary", "secondary", "success", "warning", "danger"]) {
      for (const surface of ["card", "background"]) {
        const bg = mix(t[tone]!, t[surface]!, 0.1);
        const ratio = contrast(t[tone]!, bg);
        assert.ok(ratio >= 4.5, `${theme}: ${tone} text on 10% tint over ${surface} is ${ratio.toFixed(2)}:1`);
      }
    }
    const chip = contrast(t["muted-foreground"]!, t["muted"]!);
    assert.ok(chip >= 4.5, `${theme}: muted-foreground on muted is ${chip.toFixed(2)}:1`);
  });
}
