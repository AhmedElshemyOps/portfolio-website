"""Apply the shared portfolio frame to article routes without editing article bodies."""
from pathlib import Path
import re
import argparse
import sys

from apply_field_manual import parse

ROOT = Path(__file__).resolve().parents[1]
SHARED_CSS = '<link rel="stylesheet" href="/assets/css/site-chrome.css"/>'
NAV_SCRIPT = '<script src="/assets/js/site-navigation.js"></script>'
ARTICLE_SCRIPT = '<script defer src="/assets/js/portfolio-article.js"></script>'
ARTICLE_READER_SCRIPT = '<script defer src="/assets/js/article-reader.js"></script>'
ARTICLE_TABLES_SCRIPT = '<script defer src="/assets/js/article-tables.js"></script>'
ARTICLE_TABLES_CSS = '<link rel="stylesheet" href="/assets/css/article-tables.css"/>'
ARTICLE_CSS = '<link rel="stylesheet" href="/assets/css/portfolio-article.css"/>'


def _replace_nodes(source, nodes, replacement):
    for node in sorted(nodes, key=lambda item: item['start'], reverse=True):
        source = source[:node['start']] + replacement + source[node['end']:]
    return source


def render(source, path, root):
    relative = path.relative_to(root)
    if not relative.parts or relative.parts[0] != 'articles':
        return source

    header = (root / 'templates/portfolio-article-header.html.in').read_text().strip()
    footer = (root / 'templates/portfolio-article-footer.html.in').read_text().strip()

    # Keep route-specific article markup untouched; only normalize the outer shell.
    body = next((node for node in parse(source).nodes if node['tag'] == 'body'), None)
    if body:
        attrs = body['attrs']
        classes = [name for name in attrs.get('class', '').split() if name != 'calm-site']
        if 'portfolio-article' not in classes:
            classes.append('portfolio-article')
        if 'class' not in attrs or classes != attrs.get('class', '').split():
            opening = re.match(r'<body\b[^>]*>', source[body['start']:body['end']], re.I)
            raw = opening.group(0) if opening else '<body>'
            if re.search(r'\bclass\s*=', raw, re.I):
                raw = re.sub(r'\bclass\s*=\s*(["\'])(.*?)\1', lambda m: f'class={m[1]}{" ".join(classes)}{m[1]}', raw, count=1, flags=re.I)
            else:
                raw = re.sub(r'<body\b', '<body class="' + ' '.join(classes) + '"', raw, count=1, flags=re.I)
            source = source[:body['start']] + raw + source[body['start'] + len(opening.group(0) if opening else '<body>'):]

    nodes = parse(source).nodes
    mastheads = [node for node in nodes if node['tag'] == 'header' and 'masthead' in node['attrs'].get('class', '').split()]
    legacy_brand_links = [node for node in nodes if node['tag'] == 'a' and 'masthead-link' in node['attrs'].get('class', '').split()]
    source = _replace_nodes(source, mastheads[:1] or legacy_brand_links[:1], header)

    nodes = parse(source).nodes
    footers = [node for node in nodes if node['tag'] == 'footer' and set(node['attrs'].get('class', '').split()) & {'platform-footer', 'directory'}]
    if footers:
        source = _replace_nodes(source, footers[:1], footer)
    elif re.search(r'</body\s*>', source, re.I):
        source = re.sub(r'</body\s*>', footer + '\n</body>', source, count=1, flags=re.I)

    # Older readers without a working share control receive the same end actions
    # as newly published articles. The panel sits outside <main>, preserving prose.
    if not re.search(r'data-share(?:-article)?(?:\s|=|>)', source):
        nodes = parse(source).nodes
        has_finish = any('article-finish' in n['attrs'].get('class', '').split() for n in nodes)
        panel_class = 'article-end-tools portfolio-article-share-tools'
        heading = 'Share and continue reading'
        if not has_finish:
            panel_class = 'article-finish portfolio-article-share-tools'
            heading = 'Continue with purpose.'
        panel = (
            '<section class="' + panel_class + '" aria-label="Share and continue reading">'
            '<h2>' + heading + '</h2>'
            '<p>Share this guide or explore more articles in the Knowledge Library.</p>'
            '<div class="portfolio-article-actions"><button type="button" data-share-article>Share article</button>'
            '<a href="/knowledge/index.html">Browse Knowledge</a></div></section>'
        )
        main = next((node for node in nodes if node['tag'] == 'main'), None)
        if main:
            source = source[:main['end']] + panel + source[main['end']:]

    if 'id="page-top"' not in source:
        source = re.sub(r'(<body\b[^>]*>)', r'\1<span id="page-top" aria-hidden="true"></span>', source, count=1, flags=re.I)
    for asset in (SHARED_CSS, ARTICLE_CSS):
        href = re.search(r'href="([^"]+)"', asset)[1]
        if href not in source:
            source = source.replace('</head>', asset + '</head>', 1)
    if re.search(r'<table\b', source, re.I):
        href = re.search(r'href="([^"]+)"', ARTICLE_TABLES_CSS)[1]
        if href not in source:
            source = source.replace('</head>', ARTICLE_TABLES_CSS + '</head>', 1)
        src = re.search(r'src="([^"]+)"', ARTICLE_TABLES_SCRIPT)[1]
        if src not in source:
            source = source.replace('</head>', ARTICLE_TABLES_SCRIPT + '</head>', 1)
    # Keep one predictable reader boot order: the shared reader initializes its
    # navigation and accessibility controls before the portfolio interactions.
    has_reader_script = re.search(r'<script\b(?=[^>]*\bsrc="/assets/js/article-reader\.js(?:\?[^"]*)?")[^>]*>\s*</script>', source, re.I)
    if not has_reader_script:
        portfolio_script = re.search(r'<script\b(?=[^>]*\bsrc="/assets/js/portfolio-article\.js(?:\?[^"]*)?")[^>]*>\s*</script>', source, re.I)
        if portfolio_script:
            source = source[:portfolio_script.start()] + ARTICLE_READER_SCRIPT + portfolio_script.group() + source[portfolio_script.end():]
        else:
            source = source.replace('</head>', ARTICLE_READER_SCRIPT + '</head>', 1)
    for script in (NAV_SCRIPT, ARTICLE_READER_SCRIPT, ARTICLE_SCRIPT):
        src = re.search(r'src="([^"]+)"', script)[1]
        if src not in source:
            source = source.replace('</head>', script + '</head>', 1)
    return source


def _main_markup(source):
    main = next((node for node in parse(source).nodes if node['tag'] == 'main'), None)
    return source[main['start']:main['end']] if main else ''


def apply(root=ROOT, check=False):
    from bundle_page_styles import pack, write_generated

    paths = sorted((root / 'articles').glob('*/index.html'))
    changed = []
    for path in paths:
        original = path.read_text(encoding='utf-8')
        source = original
        from bundle_page_styles import unpack
        source = unpack(source)
        updated = render(source, path, root)
        if _main_markup(original) != _main_markup(updated):
            raise ValueError(f'Article main content changed during shell rendering: {path.relative_to(root)}')
        if updated != source:
            updated = pack(updated, path, root)
            if updated != original:
                changed.append(path.relative_to(root).as_posix())
                if not check:
                    path.write_text(updated, encoding='utf-8')
    write_generated(check=check, root=root)
    if check and changed:
        raise SystemExit('Article shell drift:\n' + '\n'.join(changed))
    return changed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    try:
        changed = apply(check=args.check)
    except (OSError, ValueError) as error:
        parser.exit(1, str(error) + '\n')
    print(f'Portfolio article shell: {len(changed)} routes {"need updates" if args.check else "updated"}.')
