const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { test } = require('node:test');
const lock = require('../package-lock.json');
const fromRenderkid = createRequire(require.resolve('renderkid'));
const parser = fromRenderkid('htmlparser2');
const css = fromRenderkid('css-select');
const parserDomutils = createRequire(fromRenderkid.resolve('htmlparser2'))('domutils');
const selectorDomutils = createRequire(fromRenderkid.resolve('css-select'))('domutils');
const PrettyError = require('pretty-error');

const rss = '<rss><channel><item><title>outer</title><media:content url="a"/><item><title>inner</title><media:content url="b"/></item></item></channel></rss>';
const atom = '<feed><entry><title>outer</title><media:content url="a"/><entry><title>inner</title><media:content url="b"/></entry></entry></feed>';
const ordinaryRss = '<rss><channel><item><title>one</title><media:content url="a"/></item><item><title>two</title><media:content url="b"/></item></channel></rss>';

function entries(feed) {
  return feed.items.map(item => [item.title, item.media.map(media => media.url)]);
}

test('lockfile contains no domutils in the affected range 2.8.0–4.0.2', () => {
  const versions = Object.entries(lock.packages)
    .filter(([path]) => path.endsWith('/domutils'))
    .map(([, info]) => info.version);
  assert.ok(versions.includes('4.1.0'));
  for (const version of versions) {
    const [major, minor, patch] = version.split('.').map(Number);
    assert.ok(major < 2 || (major === 2 && minor < 8) || major > 4 || (major === 4 && (minor > 0 || patch > 2)), `Vulnerable domutils ${version}`);
  }
});

for (const [name, getFeed] of [
  ['htmlparser2.parseFeed', input => parser.parseFeed(input)],
  ['htmlparser2 domutils', input => parserDomutils.getFeed(parser.parseDocument(input, { xmlMode: true }).children)],
  ['css-select domutils', input => selectorDomutils.getFeed(parser.parseDocument(input, { xmlMode: true }).children)],
]) {
  test(`${name}: nested RSS and Atom retain media once`, () => {
    assert.deepEqual(entries(getFeed(rss)), [['outer', ['a', 'b']]]);
    assert.deepEqual(entries(getFeed(atom)), [['outer', ['a', 'b']]]);
  });
  test(`${name}: ordinary sibling items remain separate`, () => {
    assert.deepEqual(entries(getFeed(ordinaryRss)), [['one', ['a']], ['two', ['b']]]);
  });
}

test('renderkid error formatting and CSS selection remain functional', () => {
  const document = parser.parseDocument('<div><span class="message">ok</span></div>');
  assert.equal(css.selectAll('div > span.message', document.children).length, 1);
  assert.match(new PrettyError().render(new Error('format-smoke-test')), /format-smoke-test/);
});
