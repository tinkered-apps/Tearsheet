// style-src has no 'unsafe-inline'. The app writes no inline styles; the one
// <style> block the CSP allows is html2canvas's fixed rule for the PDF export,
// by its hash. Upgrading html2canvas can change that text: this test then
// fails and prints the new hash for public/_headers.

import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../public/${file}`, import.meta.url), "utf8");

test("the app writes no inline styles", () => {
  for (const file of ["index.html", "privacy.html", "app.js", "logic.js", "privacy.js", "theme-init.js"]) {
    assert.doesNotMatch(read(file), /<style[\s>]|\sstyle=["'`$]|setAttribute\(\s*['"]style/, `${file}: move inline styles to styles.css`);
  }
});

test("style-src allows only this origin and html2canvas's export rule", () => {
  const lib = read("vendor/html2canvas.min.js");
  const [, before, after, body] = lib.match(/(\w+)="___html2canvas___pseudoelement_before",(\w+)="___html2canvas___pseudoelement_after",\w+='([^']*)'/);
  assert.ok(before && after, "found html2canvas's pseudo-element rule");
  const unescape = (s) => s.replace(/\\n/g, "\n");
  const rule = `.___html2canvas___pseudoelement_before:before${unescape(body)}\n         .___html2canvas___pseudoelement_after:after${unescape(body)}`;
  const hash = createHash("sha256").update(rule).digest("base64");
  const styleSrc = read("_headers").match(/style-src ([^;]*);/)[1];
  assert.equal(styleSrc, `'self' 'sha256-${hash}'`);
});
