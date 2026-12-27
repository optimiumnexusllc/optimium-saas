/** Checks the built website: broken links, translations, prices, and what the security policy would block. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';

const brand = JSON.parse(readFileSync(new URL('../../../brand.json', import.meta.url), 'utf8'));
const dist = new URL('../dist/', import.meta.url);
const read = (path) => readFileSync(new URL(path, dist), 'utf8');
const files = readdirSync(dist, { recursive: true }).map((path) => path.replaceAll('\\', '/'));
const pages = files
  .filter((path) => path.endsWith('.html'))
  .map((path) => ({ path, html: read(path), address: `/${path.replace(/(^index)?\.html$/, '')}` }));
const attributes = (html, name) => [...html.matchAll(new RegExp(` ${name}="([^"]*)"`, 'g'))].map((match) => match[1]);

test('every page exists in both languages', () => {
  const byLanguage = (language) => pages.filter(({ html, path }) => path !== '404.html' && html.includes(`<html lang="${language}"`));
  assert.equal(byLanguage('fr').length, 8);
  assert.equal(byLanguage('en').length, 8);
});

for (const { path, html } of pages) {
  test(`${path}: every internal link leads somewhere`, () => {
    for (const link of [...attributes(html, 'href'), ...attributes(html, 'src')]) {
      if (/^(https?:|mailto:)/.test(link)) continue;
      const [address, anchor] = link.split('#');
      const file = address === '' ? path : address === '/' ? 'index.html' : address.slice(1);
      const target = [file, `${file}.html`].find((name) => existsSync(new URL(name, dist)) && files.includes(name));
      assert.ok(target, `${link} does not exist`);
      if (anchor) assert.ok(read(target).includes(`id="${anchor}"`), `${link}: no such anchor`);
    }
  });

  test(`${path}: nothing that the security policy blocks`, () => {
    const scripts = [...html.matchAll(/<script\b([^>]*)>/g)].map((match) => match[1]);
    scripts.forEach((script) => assert.match(script, /src=|application\/ld\+json/));
    assert.doesNotMatch(html, /<style\b| style="| on[a-z]+="/);
    assert.doesNotMatch(html, /undefined|\[object/);
  });

  test(`${path}: readable by a machine and a screen reader`, () => {
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.doesNotMatch(html, /[\p{L}.,:](<a |<mark)|<\/(a|mark)>\p{L}/u, 'a space is missing around a link');
    // Without the brand: its length is not a matter of quality
    const title = html.match(/<title>(.*)<\/title>/)[1].replaceAll(brand.name, '');
    assert.ok(title.length >= 5 && title.length <= 55, title);
    for (const image of html.match(/<img\b[^>]*>/g) ?? []) assert.match(image, / alt="[^"]+"/);
  });
}

test('each language declares the other one', () => {
  for (const { path, html } of pages.filter((page) => page.path !== '404.html')) {
    const others = [...html.matchAll(/hreflang="(fr|en)" href="https?:\/\/[^/"]+([^"]*)"/g)];
    assert.equal(others.length, 2, path);
    for (const [, , address] of others) assert.ok(pages.some((page) => page.address === (address || '/')), address);
  }
});

test('the prices are the ones that Stripe charges', () => {
  const plans = JSON.parse(readFileSync(new URL('../../backend/apps/finances/plans.json', import.meta.url), 'utf8'));
  for (const [file, locale] of [['tarifs.html', 'fr-FR'], ['en/pricing.html', 'en-IE']]) {
    for (const { unitAmount, currency } of Object.values(plans)) {
      const price = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: unitAmount % 100 ? 2 : 0 });
      assert.ok(read(file).includes(price.format(unitAmount / 100)), `${file}: ${unitAmount}`);
    }
  }
});
