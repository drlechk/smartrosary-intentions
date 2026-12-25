import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { Script } from 'node:vm';

test('release includes the theme, license, local dependencies and all entry points', () => {
  new Script(readFileSync('dist/design/site.js','utf8'));
  for (const name of ['LICENSE','README-LICENSES.md','design/base.css']) assert.ok(existsSync('dist/'+name),name);
  for (const name of ["index.html"]) {
    const file = join('dist',name);
    const html = readFileSync(file,'utf8');
    assert.match(html,/design\/site\.js/);
    assert.match(html,/id="sr-mode"/);
    assert.ok(html.includes('sr-home" href="https://drlechk.github.io/smartrosary/" aria-label="Smart Rosary"'),name);
    for(const [,url] of html.matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) {
      if (/^(?:https?:|data:|\/\/|#|\$)/.test(url)) continue;
      const path = normalize(join(dirname(file),url.split('?')[0]));
      assert.ok(path.startsWith('dist/') && existsSync(path),path);
    }
  }
});

import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

async function themeHarness({ systemDark = false, saved, blocked = false } = {}) {
  const bundle = await build({
    entryPoints: ['src/theme.ts'], write: false, format: 'iife', globalName: 'theme'
  });
  const button = new EventTarget();
  button.setAttribute = (name, value) => { button[name] = value; };
  const preference = new EventTarget();
  preference.matches = systemDark;
  const root = { lang: 'de-DE', dataset: {}, classList: { toggle() {} } };
  let render;
  const context = {
    document: {
      documentElement: root, body: { classList: root.classList },
      querySelector: id => id === '#sr-mode' ? button : null, dispatchEvent() {}
    },
    matchMedia: () => preference, CustomEvent,
    MutationObserver: class {
      constructor(fn) { render = fn; }
      observe() {}
    },
    localStorage: {
      getItem() { if (blocked) throw Error('blocked'); return saved; },
      setItem(key, value) { if (blocked) throw Error('blocked'); saved = value; }
    }
  };
  runInNewContext(bundle.outputFiles[0].text, context);
  context.theme.enableTheme();
  return { button, preference, root, render, saved: () => saved };
}

test('system changes apply until the user chooses a theme, even with storage blocked', async () => {
  const { root, button, preference } = await themeHarness({ blocked: true });
  assert.equal(root.dataset.srTheme, 'light');
  preference.matches = true;
  preference.dispatchEvent(new Event('change'));
  assert.equal(root.dataset.srTheme, 'dark');
  button.dispatchEvent(new Event('click'));
  preference.dispatchEvent(new Event('change'));
  assert.equal(root.dataset.srTheme, 'light');
});

test('saved choice wins over system settings and translated labels track the next action', async () => {
  const { root, button, render, saved } = await themeHarness({ saved: 'dark' });
  assert.equal(button['aria-label'], 'Heller Modus');
  button.dispatchEvent(new Event('click'));
  assert.equal(saved(), 'light');
  assert.equal(button.title, 'Dunkler Modus');
  const translations = new Set();
  for (const lang of ['en','pl','de','fr','pt','it','la','es']) {
    root.lang = lang;
    render();
    translations.add(button['aria-label']);
    assert.equal(button.title, button['aria-label']);
  }
  assert.equal(translations.size, 8);
  root.lang = 'unknown';
  render();
  assert.equal(button.title, 'Dark mode');
});

test('published catalog carries the language of each source', () => {
  const { items } = JSON.parse(readFileSync('dist/intentions-data.json'));
  for (const item of items) {
    const source = JSON.parse(readFileSync(item.source));
    assert.ok(item.language);
    assert.equal(item.language, Intl.getCanonicalLocales(source.language)[0]);
  }
});

import { displays, reader } from './reader.mjs';
test('every downloadable profile preserves its source and fits the reader',()=>{
 const {items}=JSON.parse(readFileSync('dist/intentions-data.json'));
 for(const id of Object.keys(displays)){
  const {limit,measure}=reader(id);
  for(const item of items){
   const pkg=JSON.parse(readFileSync('dist/profiles/'+id+'/'+item.id+'.json'));
   assert.equal(pkg.sourceUrl,item.sourceUrl);
   assert.deepEqual(pkg.descs,item.layouts[id]);
   assert.deepEqual(pkg.titles,item.entries.map(e=>e.title));
   pkg.descs.forEach((text,i)=>{
    const normalize=s=>s.replaceAll('-\n','').replaceAll('\n',' ');
    assert.equal(normalize(text),normalize(item.entries[i].desc));
    for(const line of text.split('\n')){
     assert.ok(measure(line)<=limit-2,line);
     if(item.language==='pl')assert.doesNotMatch(line,/ (?:[iawzou]|św\.)$/iu);
     if(id.endsWith('portrait'))assert.ok(line.includes(' ')||text.length===line.length,line);
    }
   });
  }
 }
});

test('the published entry point declares its own canonical URL', () => {
  const head = readFileSync('dist/index.html', 'utf8').split('</head>')[0];
  assert.deepEqual(head.match(/<link rel="canonical"[^>]*>/g), [
    '<link rel="canonical" href="https://drlechk.github.io/smartrosary-intentions/">'
  ]);
  assert.doesNotMatch(head, /noindex/i);
});

test('2027 papal editions pair each localized month with its heading and prayer', () => {
  const { items } = JSON.parse(readFileSync('dist/intentions-data.json'));
  const editions = items.filter(item => item.id.startsWith('papal-2027-'));
  assert.deepEqual(editions.map(item => item.language).sort(), ['de','en','es','fr','it','pl','pt']);
  assert.equal(new Set(editions.map(item => item.sourceUrl)).size, 7);
  for (const { id, language, type, count, entries, source, sourceUrl } of editions) {
    assert.match(sourceUrl, /^https:\/\/www\.popesprayer\.va\/wp-content\/uploads\/\d{4}\/\d{2}\/[\w-]+\.pdf$/);
    assert.ok(sourceUrl.split('/').pop().toLowerCase().startsWith(language));
    assert.equal(id, 'papal-2027-' + language);
    assert.equal(type, 'package');
    assert.equal(count, 12);
    const pkg = JSON.parse(readFileSync(source));
    assert.equal(sourceUrl, pkg.sourceUrl);
    const month = new Intl.DateTimeFormat(language, { month: 'long', timeZone: 'UTC' });
    const titles = Array.from({length: 12}, (_, i) => {
      const name = month.format(Date.UTC(2027, i, 1));
      return name[0].toUpperCase() + name.slice(1) + ' 2027';
    });
    assert.deepEqual(pkg.titles, titles);
    assert.equal(pkg.iS, titles.join('\n'));
    assert.equal(new Set(pkg.descs).size, 12);
    assert.deepEqual(entries, titles.map((title, i) => ({index: i+1, title, desc: pkg.descs[i]})));
    for (const desc of pkg.descs) {
      assert.match(desc, /^[^\n]+\n[^\n]+\.$/u);
      assert.doesNotMatch(desc, /[ﬀ-ﬆ*�]|\p{L};\p{L}|\.\.$/u);
    }
  }
});
