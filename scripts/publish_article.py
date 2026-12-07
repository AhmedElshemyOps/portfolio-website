"""Publish finished Markdown through the shared article design. No external dependencies.
Preview: python3 scripts/publish_article.py draft.md --preview /tmp/article-preview.html
Publish: python3 scripts/publish_article.py draft.md --publish
Updating an existing managed article additionally requires --replace.
"""
import argparse
from datetime import date
from html import escape
import json, math, re
from pathlib import Path
from string import Template
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://ahmedqualityops.com'
MARKER = '<!-- managed-finished-article:v1 -->'

def inline(text):
    # Escape all authored HTML. Only explicit, safe Markdown links become links.
    text = escape(text)
    def link(m):
        url = m[2]
        if urlsplit(url).scheme not in ('', 'https', 'http', 'mailto', 'tel') or url.startswith('//'):
            raise ValueError('Unsupported link: '+url)
        return '<a href="'+url+'">'+m[1]+'</a>'
    text = re.sub(r'\[([^\]\n]+)\]\(([^\s)]+)\)', link, text)
    text = re.sub(r'`([^`]+)`', r'<code>\1</code>', text)
    return re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', text)

def body_html(text):
    out, headings, ids, paragraph = [], [], set(), []
    code_number = 0
    lines = text.splitlines(); i = 0
    def flush():
        if paragraph:
            out.append('<p>'+inline(' '.join(paragraph))+'</p>'); paragraph.clear()
    while i < len(lines):
        line = lines[i]; i += 1
        if line.startswith('```'):
            flush(); code = []
            while i < len(lines) and not lines[i].startswith('```'):
                code.append(lines[i]); i += 1
            if i == len(lines): raise ValueError('Unclosed code block')
            i += 1; code_number += 1; code_id = f'article-code-{code_number}'
            out.append('<div class="prompt-card"><div class="prompt-card-top"><h3>Copy this block</h3><button type="button" class="copy-prompt" data-copy-prompt="'+code_id+'">Copy</button><span class="copy-status" aria-live="polite"></span></div><pre><code id="'+code_id+'">'+escape('\n'.join(code))+'</code></pre></div>')
        elif re.match(r'^#{2,4} ', line):
            flush(); level = len(line.split(' ')[0]); title = line[level+1:]
            base = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-') or 'section'
            ident = base; n = 2
            while ident in ids: ident = base+'-'+str(n); n += 1
            ids.add(ident); out.append(f'<h{level} id="{ident}">'+inline(title)+f'</h{level}>')
            if level == 2: headings.append((ident,title))
        elif re.match(r'^(?:- |\d+\. )',line):
            flush(); ordered = not line.startswith('- '); tag = 'ol' if ordered else 'ul'; items = []
            while True:
                items.append('<li>'+inline(re.sub(r'^(?:- |\d+\. )','',line))+'</li>')
                if i >= len(lines) or not re.match(r'^\d+\. ' if ordered else r'^- ',lines[i]): break
                line = lines[i]; i += 1
            out.append('<'+tag+'>'+''.join(items)+'</'+tag+'>')
        elif not line.strip(): flush()
        elif line.startswith('!['):
            flush(); m = re.fullmatch(r'!\[([^\]]+)\]\(([^\s)]+)(?:\s+"([^"]*)")?\)', line)
            if not m: raise ValueError('Use Markdown image syntax with descriptive alt text and an optional caption.')
            alt, url, caption = m.groups(); parts = urlsplit(url)
            if parts.scheme not in ('', 'https') or url.startswith('//') or (not parts.scheme and not url.startswith('/')):
                raise ValueError('Article images must use a site-root path or HTTPS URL.')
            caption_html = '<figcaption>'+escape(caption or alt)+'</figcaption>'
            out.append('<figure class="article-visual"><img src="'+escape(url,quote=True)+'" alt="'+escape(alt,quote=True)+'" loading="lazy">'+caption_html+'</figure>')
        elif line.startswith('# ') or line.startswith('|'):
            raise ValueError('Use title metadata, paragraphs, ## headings, lists, links and descriptive Markdown images. Tables require an editorial review.')
        else: paragraph.append(line)
    flush()
    if not headings: raise ValueError('Add at least one ## section heading')
    return '\n'.join(out), headings

def read_draft(path):
    source = path.read_text(encoding='utf-8')
    parts = source.split('---',2)
    if len(parts)!=3 or parts[0].strip(): raise ValueError('Start with --- JSON metadata ---')
    meta = json.loads(parts[1]); text = parts[2].strip()
    for key in ('title','slug','description','topic','published','updated'):
        if not isinstance(meta.get(key),str) or not meta[key].strip(): raise ValueError('Missing '+key)
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',meta['slug']): raise ValueError('Use a lowercase slug with hyphens')
    published, updated = date.fromisoformat(meta['published']),date.fromisoformat(meta['updated'])
    if updated < published: raise ValueError('Updated date precedes publication')
    if not text: raise ValueError('Article text is empty')
    if not isinstance(meta.get('tags',[]),list) or any(not isinstance(x,str) for x in meta.get('tags',[])): raise ValueError('Tags must be a list of text labels')
    return meta,text

def page(meta,text):
    body,headings = body_html(text); e = escape; url = '/articles/'+meta['slug']+'/index.html'
    minutes = max(1,math.ceil(len(text.split())/220))
    schema = {'@context':'https://schema.org','@type':'Article','headline':meta['title'],'description':meta['description'],'url':BASE+url,'datePublished':meta['published'],'dateModified':meta['updated'],'author':{'@type':'Person','name':'Ahmed Mahmoud','url':BASE+'/profile/index.html'}}
    schema_json = json.dumps(schema,ensure_ascii=False).replace('<', chr(92)+'u003c')
    toc = ''.join('<li><a href="#'+ident+'">'+e(title)+'</a></li>' for ident,title in headings)
    series_banner = ''
    if meta.get('series_id'):
        manifest = json.loads((ROOT / 'content/series-banners.json').read_text())
        design = manifest['designs'].get(meta['series_id'])
        if design:
            image = design['background']
            series_banner = '<figure class="article-series-banner"><img src="'+e(image,quote=True)+'" alt="'+e(design['label'],quote=True)+' series banner" loading="eager"><figcaption>Part '+str(meta.get('series_number',''))+' · '+e(design['label'])+'</figcaption></figure>'
    video_module = ''
    video_id = meta.get('youtube_id','')
    if video_id:
        if not re.fullmatch(r'[\w-]{11}',video_id): raise ValueError('youtube_id must be an 11-character YouTube video ID')
        video_title = e(meta.get('youtube_title') or (meta['title']+' video briefing'),quote=True)
        video_module = '<section class="video-briefing" data-video-module aria-label="Video briefing"><h2>Watch the briefing</h2><button type="button" data-youtube-id="'+e(video_id,quote=True)+'" data-video-title="'+video_title+'">Play video</button></section>'
    related_articles = ''
    related_urls = meta.get('relatedArticles', [])
    if related_urls:
        registry = json.loads((ROOT / 'content/article-registry.json').read_text())
        by_url = {row['url']:row for row in registry}
        cards = []
        for related_url in related_urls:
            row = by_url.get(related_url)
            if row and row['url'] != url:
                cards.append('<article><span>RELATED READING</span><h3><a href="'+e(row['url'],quote=True)+'">'+e(row['title'])+'</a></h3><p>'+e(row.get('description',''))+'</p></article>')
        if cards: related_articles = '<div class="next-reading">'+''.join(cards)+'</div>'
    template = Template((ROOT / 'templates/finished-article-reader.html.in').read_text(encoding='utf-8').removesuffix('\n'))
    html = template.substitute(
        title=e(meta['title']), title_attr=e(meta['title'], quote=True),
        description=e(meta['description']), description_attr=e(meta['description'], quote=True),
        canonical=BASE+url, schema_json=schema_json,
        marker=MARKER, topic=e(meta['topic']), minutes=minutes,
        published=e(meta['published']), updated=e(meta['updated']), toc=toc, body=body,
        series_banner=series_banner, video_module=video_module, related_articles=related_articles,
        portfolio_header=(ROOT / 'templates/portfolio-article-header.html.in').read_text(encoding='utf-8').strip(),
        portfolio_footer=(ROOT / 'templates/portfolio-article-footer.html.in').read_text(encoding='utf-8').strip(),
    )
    return html, dict(id=meta['slug'],title=meta['title'],url=url,description=meta['description'],category=meta['topic'],pillar=meta['topic'],series=meta.get('series',meta['topic']),type='Article',contentType='Field guide',readingTime=minutes,wordCount=len(text.split()),headings=[x[1] for x in headings],tags=meta.get('tags',[]),learningPaths=[],updated=meta['updated'])

def with_inactive_ad_slot(source):
    """A managed-shell hook for separately approved future monetization."""
    slot = '<aside hidden data-article-ad-slot="inactive"></aside>'
    return source.replace('</article>', '</article>' + slot, 1)


def publish(root,meta,text,replace=False):
    from article_catalogue import refresh
    from build_field_atlas import stylesheet
    from render_shared import render
    import build_search_feeds
    target = root/'articles'/meta['slug']/'index.html'
    if target.exists() and (not replace or MARKER not in target.read_text()):
        raise ValueError('Existing article protected. Only managed articles can be updated with --replace.')
    if target.exists():
        from audit_seo import schema_nodes
        nodes,_ = schema_nodes(target.read_text())
        original_date = next((n.get('datePublished') for n in nodes if n.get('@type')=='Article'),None)
        if meta['published'] != original_date: raise ValueError('Keep the original publication date when updating')
    from article_series import register
    banners,banner_row = register(root,meta)
    meta = dict(meta,series=banner_row['series'])
    source,record = page(meta,text)
    # Taxonomy is authored, never guessed from keywords or silently defaulted.
    for key in ('primaryCategory','subcategory','relatedArticles'):
        if not meta.get(key): raise ValueError('Missing article taxonomy: '+key)
    record.update({k:meta[k] for k in ('primaryCategory','subcategory','relatedArticles')})
    record.update(summary=record['description'],status='Published',seriesId=banner_row['design'],seriesTitle=banners['designs'][banner_row['design']]['label'],seriesPosition=banner_row['number'],seriesKind=banner_row['kind'])
    registry = json.loads((root/'content/article-registry.json').read_text())
    registry = [x for x in registry if x['url']!=record['url']]+[record]
    # Back up every generated consumer; restore the complete transaction on error.
    paths = list((root/'content').glob('*.json'))+[root/'knowledge/index.html',root/'index.html',root/'sitemap.xml',root/'feed.xml',root/'maintenance/seo/sitemap-date-provenance.json',target]
    paths += [root/r['url'].lstrip('/') for r in banners['articles'] if r['design']==banner_row['design']]
    backups = {p:p.read_bytes() if p.exists() else None for p in paths}
    try:
        (root/'content/series-banners.json').write_text(json.dumps(banners,ensure_ascii=False,indent=2)+'\n')
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(source,encoding='utf-8'); refresh(root,registry)
        target.write_text(stylesheet(with_inactive_ad_slot(render(source,target,root))),encoding='utf-8')
        # Update totals and previous/next links for the entire affected series.
        for row in banners['articles']:
            if row['design']==banner_row['design'] and row['url']!=record['url']:
                sibling=root/row['url'].lstrip('/');sibling.write_text(render(sibling.read_text(),sibling,root))
        home = root/'index.html'; html = home.read_text()
        match = re.search(r'(<script type="application/json" id="homepage-article-data">)(.*?)(</script>)',html,re.S)
        # Portfolio homepages may intentionally omit an article feed. Knowledge
        # remains discoverable through its dedicated, registered library route.
        if match:
            entries = json.loads(match[2]); entries = [x for x in entries if x['url']!=record['url']]
            entries.append({k:record[k] for k in ('url','title','description','pillar')})
            home.write_text(html[:match.start(2)]+json.dumps(entries,ensure_ascii=False).replace('<','\\u003c')+html[match.end(2):])
        original_root = build_search_feeds.ROOT
        try: build_search_feeds.ROOT=root; build_search_feeds.build()
        finally: build_search_feeds.ROOT=original_root
        from bundle_page_styles import write_generated
        write_generated(root=root)
    except Exception:
        for p,data in backups.items():
            if data is None: p.unlink(missing_ok=True)
            else: p.write_bytes(data)
        raise
    return target

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('draft',type=Path)
    group=parser.add_mutually_exclusive_group(required=True);group.add_argument('--preview',type=Path);group.add_argument('--publish',action='store_true')
    parser.add_argument('--replace',action='store_true');args=parser.parse_args()
    try:
        meta,text=read_draft(args.draft)
        if args.preview:
            from build_field_atlas import stylesheet
            from render_shared import render
            from article_series import register
            from render_series_banners import render as banner_render
            banners,_=register(ROOT,meta)
            source,_=page(meta,text);path=ROOT/'articles'/meta['slug']/'index.html'
            args.preview.write_text(stylesheet(with_inactive_ad_slot(banner_render(render(source,path,ROOT),path,ROOT,manifest_data=banners))));print('Preview saved:',args.preview)
            from bundle_page_styles import write_generated
            write_generated(root=ROOT)
        else:
            if date.fromisoformat(meta['published'])>date.today(): raise ValueError('Future articles must remain previews')
            print('Published locally:',publish(ROOT,meta,text,args.replace));print('Review and deploy the GitHub Pages release to make this live.')
    except (ValueError,json.JSONDecodeError) as error: parser.exit(1,str(error)+'\n')
