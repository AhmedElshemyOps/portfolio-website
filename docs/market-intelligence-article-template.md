# North Sea to Gulf article template

This reusable page pattern is for evidence-led Benelux–Gulf market articles.

## Add an article

1. Copy `templates/market-intelligence-article.html.in` into `articles/<stable-slug>/index.html`.
2. Keep the slug permanent after publication. Set canonical, description, Open Graph and Article JSON-LD to that same URL.
3. Replace each placeholder and retain the standard top metadata: reading time, publication/update date, series part and data reference year.
4. Add an optional YouTube button with `data-youtube-id` and `data-video-title`. The player loads only after a click using youtube-nocookie. Omit the block when no relevant video is ready.
5. Include at least four useful visual modules: each must answer a reader question, have a text equivalent/accessible label, a caption, data year and source or explicit framework label. Do not use decorative visuals to imply unsupported figures.
6. Keep the copyable prompt adjacent to its explanation. Keep share and related reading at the end.
7. Update the Knowledge index, sitemap and series roadmap only when the article is approved for publication. Set the robots directive explicitly for drafts/public pages and increment the stylesheet query version when the shared series stylesheet changes. Remove `noindex` from drafts only at that point.

## Evidence rules

Use comparable source definitions, preserve country-of-residence versus nationality distinctions, mark calculated estimates as derived, round to sensible precision, and show data gaps directly. Do not present an index or framework as measured market data.

## Reader experience

The page inherits the site's shared article reader and header/footer. The small series stylesheet is responsive; the interaction script provides copy, share fallback and click-to-load video. Maintain keyboard focus visibility, semantic headings, visible captions and minimum 44px action targets.
