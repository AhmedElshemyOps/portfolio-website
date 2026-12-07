"""The archive shell is shared without rewriting article content."""
import sys
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from render_portfolio_article_shell import render


class PortfolioArticleShellTests(unittest.TestCase):
    def test_existing_article_markup_and_metadata_are_preserved(self):
        path = ROOT / 'articles' / 'legacy-example' / 'index.html'
        main = '<main id="article"><h1>Original wording</h1><a href="/articles/kept/index.html">Existing link</a></main>'
        source = (
            '<!doctype html><html lang="en"><head><title>Original title</title>'
            '<meta name="description" content="Original description">'
            '<link rel="canonical" href="https://ahmedqualityops.com/articles/legacy-example/index.html">'
            '</head><body class="article-reader-page field-manual">'
            '<header class="masthead"><a href="/projects/index.html">Old frame</a></header>'
            + main
            + '<footer class="platform-footer"><a href="/saved/index.html">Old footer</a></footer>'
            + '</body></html>'
        )

        updated = render(source, path, ROOT)

        self.assertIn(main, updated)
        self.assertIn('<title>Original title</title>', updated)
        self.assertIn('content="Original description"', updated)
        self.assertIn('href="https://ahmedqualityops.com/articles/legacy-example/index.html"', updated)
        self.assertIn('href="/articles/kept/index.html"', updated)
        self.assertIn('class="article-reader-page field-manual portfolio-article"', updated)
        self.assertIn('id="article-primary-navigation"', updated)
        self.assertIn('class="directory portfolio-article-footer"', updated)
        self.assertEqual(updated, render(updated, path, ROOT))

    def test_legacy_cruise_shell_gets_portfolio_navigation_and_footer(self):
        path = ROOT / 'articles' / 'understanding-cruise-lines' / 'index.html'
        main = '<main><h1>Original cruise guide</h1></main>'
        source = (
            '<html><head><title>Cruise guide</title></head><body>'
            '<a class="masthead-link" href="/">Old knowledge link</a>'
            + main
            + '</body></html>'
        )

        updated = render(source, path, ROOT)

        self.assertIn(main, updated)
        self.assertIn('class="portfolio-article"', updated)
        self.assertIn('id="article-primary-navigation"', updated)
        self.assertIn('class="directory portfolio-article-footer"', updated)
        self.assertIn('href="/assets/css/portfolio-article.css"', updated)


if __name__ == '__main__':
    unittest.main()
