# Renders og.png (1200x630) from the page itself. Usage: python scripts/og.py <bundled page.html from proto/preview.mjs>
import sys, os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    g = p.chromium.launch().new_page(viewport=dict(width=1200, height=630), reduced_motion='reduce')
    g.goto('file://' + os.path.abspath(sys.argv[1])); g.wait_for_selector('[data-widget=evening] .sw')
    g.add_style_tag(content='.evening .tabs,.evening .say,.evening .left .controls{display:none!important}.scene{height:630px;padding-top:4.2rem!important}.evening .plate{width:235px!important;margin-top:0!important}.scene .dek{margin-bottom:.6rem!important}')
    for i in (0, 2): g.query_selector_all('[data-widget=evening] .sw')[i].evaluate('b=>b.click()')
    g.wait_for_timeout(500); g.screenshot(path='og.png')
