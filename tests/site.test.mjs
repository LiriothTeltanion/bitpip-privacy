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
