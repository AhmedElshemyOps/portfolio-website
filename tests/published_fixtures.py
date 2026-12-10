"""Scope historical tests without replacing their original Git references."""
from functools import lru_cache
import json
from pathlib import Path
import re
import subprocess

from historical_inventory import LATER_ARTICLES

ROOT = Path(__file__).resolve().parents[1]
PRODUCTION = 'd62c23dcefb251592dfbdfed4632d15a94b99217'
VIDEO_AUDIT = 'e68a59f31de2245a6a08c206e9102e6484ee2ab4'
AUDIT_ADDITIONS = {
    'articles/article-abu-dhabi-mice-movement-control-room/index.html': 'bfQ-9PctjKA',
    'articles/hotel-lean-six-sigma-ai-toolkit/index.html': 'AA676Jb4ORs',
    'articles/tourism-operational-excellence-management-system/index.html': 'De_ZCkC9cGk',
}


@lru_cache(maxsize=64)
def snapshot(revision, route):
    return subprocess.check_output(['git', 'show', f'{revision}:{route}'], cwd=ROOT).decode()


def region(source, class_name):
    from apply_field_manual import parse
    return [source[n['start']:n['end']] for n in parse(source).nodes
            if class_name in parse_class(n)]


def parse_class(node):
    return node['attrs'].get('class', '').split()


def assert_custom_guide(test, path, source, *classes):
    route = path.relative_to(ROOT).as_posix()
    if route not in LATER_ARTICLES:
        return False
    original = snapshot(PRODUCTION, route)
    for css_class in ('article-body', *classes):
        test.assertEqual(region(source, css_class), region(original, css_class), route)
    return True


def assert_video_article_content_unchanged(test, path, source):
    """Protect article prose while allowing reviewed embeds and generated reader anchors."""
    route = path.relative_to(ROOT).as_posix()
    if route not in LATER_ARTICLES:
        return False
    from apply_field_manual import parse

    def normalized_body(value):
        body, = region(value, 'article-body')
        nodes = parse(body).nodes
        video_blocks = {}
        for node in nodes:
            if node['tag'] != 'iframe' or 'youtube' not in node['attrs'].get('src', ''):
                continue
            parent = node['parent']
            target = None
            nearest_div = None
            while parent and not (parent['tag'] == 'div' and 'article-body' in parent['attrs'].get('class', '').split()):
                if parent['tag'] == 'div' and nearest_div is None:
                    nearest_div = parent
                if parent['tag'] == 'figure':
                    target = parent
                    break
                parent = parent['parent']
            target = target or nearest_div
            if target:
                video_blocks[(target['start'], target['end'])] = True
                for sibling in nodes:
                    if (sibling['tag'] in {'h2', 'h3', 'h4', 'h5', 'h6'}
                            and sibling['parent'] is target['parent']
                            and sibling['end'] <= target['start']
                            and not body[sibling['end']:target['start']].strip()):
                        heading = re.sub(r'<[^>]+>', '', body[sibling['start']:sibling['end']])
                        if heading.strip().casefold().startswith(('watch:', 'watch the lesson:', 'watch from')):
                            video_blocks[(sibling['start'], sibling['end'])] = True
        for start, end in sorted(video_blocks, reverse=True):
            body = body[:start] + body[end:]
        return re.sub(r'\s+id=["\']reader-[^"\']+["\']', '', body)

    original = snapshot(PRODUCTION, route)
    test.assertEqual(normalized_body(source), normalized_body(original), route)
    return True


def before_supplement(source, route):
    """Undo only the exact insertion attested by both sides of the audit commit."""
    if route not in AUDIT_ADDITIONS:
        return source
    from apply_field_manual import parse
    published = snapshot(VIDEO_AUDIT, route)
    older = snapshot(VIDEO_AUDIT + '^', route)
    vid = AUDIT_ADDITIONS[route]
    figure, = [n for n in parse(published).nodes if n['tag'] == 'figure'
               and n['attrs'].get('data-youtube-id') == vid]
    candidates = [
        published[figure['start'] - left:figure['end'] + right]
        for left, right in ((1, 1), (1, 0), (0, 1), (0, 0))
    ]
    current_body, = region(source, 'article-body')
    published_body, = region(published, 'article-body')
    older_body, = region(older, 'article-body')
    if current_body != published_body:
        raise AssertionError(f'{route}: protected video placement or article body changed')
    for addition in candidates:
        if published_body.replace(addition, '', 1) == older_body:
            return source.replace(current_body, older_body, 1)
    raise AssertionError(f'{route}: video audit changed more than the exact inserted figure')


@lru_cache(maxsize=1)
def prior_video_matches():
    return json.loads(snapshot(VIDEO_AUDIT+'^', 'content/article-video-matches.json'))
