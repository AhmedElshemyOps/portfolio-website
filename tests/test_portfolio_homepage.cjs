const assert = require('node:assert/strict');
const fs = require('node:fs');

const page = fs.readFileSync('index.html', 'utf8');

assert.match(page, /<title>Ahmed Mahmoud \| Sales Manager, Benelux Markets<\/title>/);
assert.match(page, /<link rel="canonical" href="https:\/\/ahmedqualityops\.com\/">/);
assert.match(page, /<main id="main">[\s\S]*?<\/main>/);
assert.match(page, /href="\/profile\/index\.html"/);
assert.match(page, /href="\/documents\/Ahmed-Mahmoud-CV\.pdf"/);
assert.match(page, /application\/ld\+json/);

for (const hiddenArea of ['/articles/', '/projects/', 'homepage-article-data']) {
  assert.equal(page.includes(hiddenArea), false, `The portfolio homepage should not expose ${hiddenArea}`);
}

for (const obsoleteScript of [
  'app.js', 'article-index.js', 'catalog.js', 'decision-guides.js', 'field-notes.js',
  'practice.js', 'reading-links.js', 'series-data.js', 'series.js', 'videos.js',
]) {
  assert.equal(page.includes(obsoleteScript), false, `The homepage should not load ${obsoleteScript}`);
}

console.log('Portfolio homepage contains its profile and CV paths, SEO metadata, structured data, and no hidden-area scripts.');
