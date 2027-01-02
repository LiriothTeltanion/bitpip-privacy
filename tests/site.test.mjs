// node --test tests/site.test.mjs   · every page has a title and a language, and every local link leads to a real file
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pages = fs.readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.html') && !/^(\.git|node_modules)/.test(f));

test('there is a home page', () => assert.ok(pages.includes('index.html')));

for (const page of pages) test(page, () => {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.match(html, /<html[^>]*\slang="[a-z]{2}/i, 'The page needs a language');
  assert.match(html, /<title>[^<]+<\/title>/i, 'The page needs a title');
  for (const [, link] of html.matchAll(/\b(?:href|src)="([^"]+)"/gi)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(link)) continue;
    const target = decodeURIComponent(link.split(/[?#]/)[0]);
    if (!target) continue;
    const file = target.startsWith('/bitpip-privacy/') ? path.join(root, target.slice(16)) : path.resolve(root, path.dirname(page), target);
    assert.ok(fs.existsSync(target.endsWith('/') ? path.join(file, 'index.html') : file), `Broken link in ${page}: ${link}`);
  }
});


const sectionSlugs = ["scope", "pages"];

test('section illustrations are self-contained, motion-safe and have stills', () => {
  const art = path.join(root, 'assets', 'readme', 'sections');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  for (const slug of sectionSlugs) {
    const animated = fs.readFileSync(path.join(art, slug+'.svg'),'utf8');
    const still = fs.readFileSync(path.join(art, slug+'-still.svg'),'utf8');
    assert.ok(Buffer.byteLength(animated,'utf8') < 18000);
    assert.match(animated, /@keyframes /);
    assert.match(animated, /prefers-reduced-motion:reduce/);
    assert.doesNotMatch(still, /@keyframes|<animate/);
    assert.equal(animated.replace(/\s*<style>[\s\S]*?<\/style>/,''), still.replace('\n \n','\n'));
    for (const svg of [animated, still]) {
      assert.match(svg, /viewBox="0 0 1200 300"/);
      assert.match(svg, /role="img"/);
      assert.match(svg, /<title[^>]*>[^<]+<\/title>/);
      assert.match(svg, /<desc[^>]*>[^<]+<\/desc>/);
      assert.doesNotMatch(svg, /<(?:script|foreignObject|image|a)(?:\s|>)|\son\w+=|\shref=/i);
    }
    const marker = '<picture><source media="(prefers-reduced-motion: reduce)" srcset="./assets/readme/sections/'+slug+'-still.svg" /><img src="./assets/readme/sections/'+slug+'.svg" width="100%" alt="';
    assert.equal(readme.split(marker).length-1,1);
  }
});
