# Ahmed Mahmoud portfolio article template

This reusable page pattern is the standard design system for new and migrated articles across the portfolio. Series artwork and optional modules can vary while the shared reading layout stays consistent.

## Add an article

1. Copy `templates/market-intelligence-article.html.in` into `articles/<stable-slug>/index.html`.
2. Keep the slug permanent after publication. Keep the intended permanent URL. For a new article, set canonical, description, Open Graph and Article JSON-LD to that URL. For a migrated article, preserve its current metadata exactly.
3. Replace each placeholder and retain the standard top metadata: reading time, publication/update date, series part and data reference year.
4. Add an optional YouTube button with `data-youtube-id` and `data-video-title`. The player loads only after a click using youtube-nocookie. Omit the block when no relevant video is ready.
5. Include at least four useful visual modules: each must answer a reader question, have a text equivalent/accessible label, a caption, data year and source or explicit framework label. Do not use decorative visuals to imply unsupported figures.
6. Keep the copyable prompt adjacent to its explanation. Keep share and related reading at the end.
7. Update the Knowledge index, sitemap and series roadmap only when the article is approved for publication. Set the robots directive explicitly for drafts/public pages and increment the stylesheet query version when the shared portfolio article stylesheet changes. Remove `noindex` from drafts only at that point.

## Evidence rules

Use comparable source definitions, preserve country-of-residence versus nationality distinctions, mark calculated estimates as derived, round to sensible precision, and show data gaps directly. Do not present an index or framework as measured market data.

## Reader experience

The page uses `assets/css/portfolio-article.css` with the site's portfolio shell and `assets/js/portfolio-article.js` for reading progress, text-size controls, prompt copying, sharing fallback and click-to-load video. This shared stylesheet and script are the permanent defaults for future article pages. Maintain keyboard focus visibility, semantic headings, visible captions and minimum 44px action targets.


## Migrating an existing article into the new design

Keep the original article as the source of truth. For each page migrated:

1. Copy the article body verbatim, including headings, image captions, tables, links and citation wording. Make design changes in the shared shell and stylesheet, not in the article text.
2. Keep the existing path and canonical URL exactly the same. Preserve the title, description, author, publication and modification dates, robots directives, social metadata, structured data and internal links.
3. Replace only the old visual shell with the portfolio header and footer: the `am.` mark, current portfolio navigation, pale sage background, forest-green accents, shared favicon and common footer.
4. Check the page at phone, tablet and desktop widths; test the menu, in-page links, downloads, images and keyboard focus; compare the migrated body text with its source before release.
5. Migrate one article at a time and retain a review copy of the original page. Only change SEO metadata when there is a specific, reviewed reason.

The draft publication's `noindex,follow` directive is specific to its review status. Do not copy that directive onto already published articles during a visual migration.


## Shared reader controls

Every article built from this template gets a reading progress bar, an estimated reading time, smaller/standard/larger text controls, a collapsible contents list, copyable prompts, an optional privacy-enhanced video, share controls and related reading. The controls work from the single shared article script; do not add one-off scripts or duplicate page-level implementations.
