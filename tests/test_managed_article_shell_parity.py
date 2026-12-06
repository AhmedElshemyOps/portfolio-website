"""Byte parity with the protected managed article renderer."""
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from publish_article import page, with_inactive_ad_slot


class ManagedArticleShellParity(unittest.TestCase):
    def test_shell_uses_shared_portfolio_templates_and_keeps_canonical(self):
        metadata = dict(
            title='Tourism & <quality> "notes"', slug='shell-parity',
            description='A field guide to Évora and $5 examples', topic='Tourism operations',
            published='2026-01-01', updated='2026-01-02',
        )
        text = '## Arrivals\n\nRead [the guide](/knowledge/index.html).\n\n- One\n- Two'
        actual, record = page(metadata, text)
        header = (ROOT / 'templates/portfolio-article-header.html.in').read_text().strip()
        footer = (ROOT / 'templates/portfolio-article-footer.html.in').read_text().strip()
        self.assertIn(header, actual)
        self.assertIn(footer, actual)
        self.assertIn('<link rel="canonical" href="https://ahmedqualityops.com/articles/shell-parity/index.html">', actual)
        self.assertIn('href="/knowledge/index.html"', actual)
        self.assertEqual(record['url'], '/articles/shell-parity/index.html')
        with self.assertRaisesRegex(ValueError, 'Unsupported link'):
            page(metadata, '## Inputs\n\n[bad](javascript:alert)')

    def test_ad_slot_has_no_loader_and_is_outside_article(self):
        source = '<article class="article-body">Protected wording</article><footer></footer>'
        self.assertEqual(
            with_inactive_ad_slot(source),
            '<article class="article-body">Protected wording</article>'
            '<aside hidden data-article-ad-slot="inactive"></aside><footer></footer>',
        )
