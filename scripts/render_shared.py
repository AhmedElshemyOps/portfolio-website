#!/usr/bin/env python3
"""Render shared components into static pages, without rewriting page content.

Run after template edits. --check reports drift without modifying any files.
Every page uses one header/footer source; demo controls are preserved.
"""
import argparse
import json
from pathlib import Path
import re

from apply_field_manual import parse

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {'.git', 'node_modules', 'docs', 'templates'}
SHARED_CSS = '<link rel="stylesheet" href="/assets/css/site-chrome.css?v=20261008-usability"/>'
NAV_SCRIPT = '<script src="/assets/js/site-navigation.js?v=20261008-navigation"></script>'


def is_google_verification(path, root=ROOT):
    # Google's plain ownership proof is an asset, not a rendered website page.
    return (path.parent == root and re.fullmatch(r'google[0-9a-f]+\.html', path.name)
            and path.read_text().strip() == 'google-site-verification: ' + path.name)


def pages(root=ROOT, include_legacy=False):
    legacy_copies = set()
    compatibility = root / 'maintenance/seo/active-legacy-articles.json'
    if compatibility.exists():
        legacy_copies = {entry['legacy_path'].lstrip('/')
                         for entry in json.loads(compatibility.read_text())}
    return sorted(p for p in root.rglob('*.html')
                  if not set(p.relative_to(root).parts) & EXCLUDED
                  and (include_legacy or p.relative_to(root).as_posix() not in legacy_copies)
                  and not is_google_verification(p, root))


def render(source, path, root=ROOT):
    article_page = path.relative_to(root).parts[0] == 'articles'
    # Legacy copies use their canonical article's rendering context.
    import json
    compatibility = root / 'maintenance/seo/active-legacy-articles.json'
    if compatibility.exists():
        legacy = '/' + path.relative_to(root).as_posix()
        match = next((entry for entry in json.loads(compatibility.read_text()) if entry['legacy_path'] == legacy), None)
        if match:
            path = root / match['canonical_path'].lstrip('/')
    if '<head' not in source:
        return source
    from bundle_page_styles import unpack, pack
    source = unpack(source)
    from render_career_routes import render as render_career_routes
    source = render_career_routes(source, path, root)
    from render_video_library import render as render_video_library
    source = render_video_library(source, path, root)
    from render_article_videos import render as render_article_videos
    source = render_article_videos(source, path, root)
    from render_project_summaries import render as render_project_summaries
    from render_reader_starts import render as render_reader_starts, styles as reader_start_styles
    source = render_reader_starts(render_project_summaries(source,path,root),path,root)
    if 'class="project-summary"' in source or 'class="reader-starts"' in source or 'class="reader-start-links"' in source:source=reader_start_styles(source)
    from remove_subscription_ui import render as remove_subscription_ui
    source = remove_subscription_ui(source)
    from remove_contact_sections import render as remove_contact_sections
    source = remove_contact_sections(source)
    homepage = path == root / 'index.html'
    if homepage:
        # The shared header exposes Search on the homepage too. Keep its
        # behaviour and styles present, once, ahead of homepage overrides.
        source = re.sub(r'<link\b[^>]*href="/assets/css/homepage-search\.css[^\"]*"[^>]*>', '', source)
        source = re.sub(r'<script\b[^>]*src="/assets/js/discovery\.js[^\"]*"[^>]*>\s*</script>', '', source)
        search_assets = '<link rel="stylesheet" href="/assets/css/homepage-search.css"/><script defer src="/assets/js/discovery.js"></script>'
        first_style = re.search(r'<link\b[^>]*rel="stylesheet"[^>]*>', source)
        if first_style:
            source = source[:first_style.start()] + search_assets + source[first_style.start():]
        else:
            source = source.replace('</head>', search_assets + '</head>', 1)
    nodes = parse(source).nodes
    replacements = []
    reader_assets = set()
    shared_header = False
    shared_footer = False
    for node in nodes:
        # Reader assets are single-entry enhancements: repeated script tags run
        # the collection/filter setup again even when the response is cached.
        asset = node['attrs'].get('src' if node['tag'] == 'script' else 'href', '')
        is_reader_load = node['tag'] == 'script' or (node['tag'] == 'link' and node['attrs'].get('rel') == 'stylesheet')
        if is_reader_load and asset.split('?')[0] in {
            '/assets/css/reader-experience.css', '/assets/js/reader-experience.js'
        }:
            key = (node['tag'], asset)
            if key in reader_assets:
                replacements.append((node['start'], node['end'], ''))
                continue
            reader_assets.add(key)
        classes = set(node['attrs'].get('class', '').split())
        name = None
        if node['tag'] == 'header':
            if homepage and 'editorial-masthead' in classes:
                name = 'header'
                shared_header = True
            elif 'site-header' in classes and path.relative_to(root).as_posix() in {'live-demos/infradispatch/index.html','live-demos/infrasky.html','live-demos/infraquote.html','live-demos/infracluster.html'} and 'id="siteNav"' in source:
                name = 'header'
                shared_header = True
            elif 'masthead' in classes:
                name = 'header'
                shared_header = True
        elif node['tag'] == 'footer':
            if homepage and 'footer' in classes:
                name = 'footer'
                shared_footer = True
            elif 'platform-footer' in classes:
                name = 'footer'
                shared_footer = True
        if name:
            html = (root / 'templates' / f'{name}.html').read_text().strip()
            if node['tag'] == 'header':
                # Active section derives from the existing page path; no routes change.
                group = path.relative_to(root).parts[0]
                section = '/projects/index.html' if group == 'live-demos' else '/knowledge/index.html' if group in {'articles', 'series'} else '/' + group + '/index.html'
                active = '/#top' if homepage else section
                html = html.replace(f'<a href="{active}"', f'<a href="{active}" aria-current="page"')
            replacements.append((node['start'], node['end'], html))
    for start, end, html in sorted(replacements, reverse=True):
        source = source[:start] + html + source[end:]
    # All shared assets are explicit, single references. Remove legacy entry points.
    source = re.sub(r'<link\b[^>]*href="/assets/css/(?:site-navigation|site-chrome)\.css[^\"]*"[^>]*>', '', source)
    if 'knowledge-masthead' not in source:
        source = re.sub(r'<script\b[^>]*src="/assets/js/site-navigation\.js[^\"]*"[^>]*>\s*</script>', '', source)
    source = re.sub(r'<link\b[^>]*href="/assets/css/footer\.css[^\"]*"[^>]*>', '', source)
    assets = SHARED_CSS if shared_footer or shared_header else ''
    if shared_footer:
        assets += '<link rel="stylesheet" href="/assets/css/footer.css"/>'
        # A local, zero-height target preserves existing body IDs and works without JS.
        if 'id="page-top"' not in source:
            source = re.sub(r'(<body\b[^>]*>)', r'\1<span id="page-top" aria-hidden="true"></span>', source, count=1)
    if shared_header:
        # Initialise the compact menu before the following main content is parsed.
        # Without JavaScript the navigation links remain visible.
        masthead = next(n for n in parse(source).nodes if n['tag'] == 'header' and set(n['attrs'].get('class', '').split()) & {'masthead','editorial-masthead'})
        source = source[:masthead['end']] + NAV_SCRIPT + source[masthead['end']:]
    if assets:
        source = source.replace('</head>', assets + '</head>', 1)
    # Start imported shared styles in parallel rather than waiting for nested CSS discovery.
    for name in ['fonts', 'design-tokens']:
        source = re.sub(r'<link\b[^>]*rel="preload"[^>]*href="/assets/css/'+name+r'\.css[^\"]*"[^>]*>', '', source)
    hints = '<link rel="preload" href="/assets/css/fonts.css?v=20261008-polish" as="style"/>' if '/assets/css/launch-pages.css' in source or '/assets/css/homepage-editorial.css' in source else ''
    if '/assets/css/launch-pages.css' in source:
        hints += '<link rel="preload" href="/assets/css/design-tokens.css?v=20261008-polish" as="style"/>'
    source = source.replace('</head>', hints + '</head>', 1)
    # Native contents starts compact; desktop enhancement opens the rail without moving article text.
    source = re.sub(r'(<details\b[^>]*data-reader-toc[^>]*)\sopen(?=[\s>])', r'\1', source)
    from render_reader_enhancements import render as render_reader_enhancements
    source = render_reader_enhancements(source, path, root)
    # Table controls create a dialog outside the article body at runtime.
    # Keep their styles independent of the retired article-page stylesheet.
    source = re.sub(r'<link\b[^>]*href="/assets/css/article-tables\.css[^\"]*"[^>]*>', '', source)
    if 'article-tables.js' in source and '<table' in source:
        source = source.replace('</head>', '<link rel="stylesheet" href="/assets/css/article-tables.css"/></head>', 1)
    # Version changed interaction assets so an offline cache cannot serve old controls.
    source = re.sub(r'(/assets/js/(?:discovery|article-reader)\.js)(?:\?[^"\s]*)?(?=")', r'\1?v=20261009-phase2', source)
    source = re.sub(r'(/assets/css/infraquote-bundle\.css)(?:\?[^"\s]*)?(?=")', r'\1?v=20261009-phase2', source)
    import hashlib
    def revision(match):
        asset=root/match[1].lstrip('/')
        return match[1]+'?v='+hashlib.sha256(asset.read_bytes()).hexdigest()[:12] if asset.is_file() else match[0]
    source=re.sub(r'(/assets/(?:css|js)/[^"?\s]+\.(?:css|js))(?:\?[^"\s]*)?(?=")',revision,source)
    # Keep ownership verification on future rendered pages without loading ads.
    config_path = root / 'assets/js/site-config.js'
    config = config_path.read_text() if config_path.is_file() else ''
    publisher = re.search(r'adsensePublisherId:\s*"(ca-pub-\d+)"', config)
    custom_reader = (
        path.relative_to(root).as_posix() in {
            'articles/heijunka-tourism-operations/index.html',
            'articles/yamazumi-chart-tourism-operations/index.html',
        }
        and publisher
        and source.count('<meta name="google-adsense-account" content="'+publisher[1]+'"/>') == 1
    )
    if publisher and not custom_reader:
        source = re.sub(r'<meta\b[^>]*name="google-adsense-account"[^>]*>', '', source)
        source = source.replace('</head>', '<meta name="google-adsense-account" content="'+publisher[1]+'"/></head>', 1)
    from apply_library_navigation import render as render_library_navigation
    from render_projects import render as render_projects
    source = render_projects(source, path, root) if path.relative_to(root).as_posix() in {"index.html", "projects/index.html"} and 'class="project' in source else source
    from render_series_banners import render as render_series_banners
    from render_calm_design import render as render_calm_design
    from render_discovery_metadata import render as render_discovery_metadata
    source = render_calm_design(render_series_banners(render_library_navigation(source, path, root), path, root),path,root)
    source = render_discovery_metadata(source, path, root)
    if article_page:
        from render_portfolio_article_shell import render as render_portfolio_article_shell
        source = render_portfolio_article_shell(source, path, root)
    source = pack(source, path, root)
    from build_field_atlas import STYLE as ATLAS_STYLE, stylesheet
    return stylesheet(source) if ATLAS_STYLE in source else source


def apply(root=ROOT, check=False, articles_only=False):
    changed = []
    page_list = pages(root)
    if articles_only:
        page_list = [path for path in page_list if path.relative_to(root).parts[0] == 'articles']
    for path in page_list:
        original = path.read_text()
        updated = render(original, path, root)
        if updated != original:
            changed.append(str(path.relative_to(root)))
            if not check:
                path.write_text(updated)
    from bundle_page_styles import write_generated
    write_generated(check=check,root=root)
    if (root / 'maintenance/seo/active-legacy-articles.json').exists():
        from sync_legacy_articles import sync
        sync(root=root, check=check)
    return changed


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--articles-only', action='store_true', help='render only the existing article routes')
    args = parser.parse_args()
    from build_infraquote_styles import build
    build(check=args.check)
    changed = apply(check=args.check, articles_only=args.articles_only)
    if args.check and changed:
        raise SystemExit('Shared component drift:\n' + '\n'.join(changed))
    print(f'Shared components: {len(changed)} pages {"need updates" if args.check else "updated"}.')
