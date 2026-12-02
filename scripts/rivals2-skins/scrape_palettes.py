"""Scrape every RoA2 character's skins and colour palettes from dragdown.wiki.

Writes rivals/palettes/palettes.json, which the Alt Palette Tracker page
(rivals/palettes/index.md) reads. Pages are cached in ./cache so re-runs don't hit
the wiki; pass --refresh to fetch them again.

    .venv/bin/python scripts/rivals2-skins/scrape_palettes.py [--refresh]
"""

import argparse
import json
import re
import time
from datetime import date
from pathlib import Path
from urllib.parse import unquote, urljoin

import requests
from bs4 import BeautifulSoup

INDEX_URL = 'https://dragdown.wiki/wiki/RoA2'
HERE = Path(__file__).resolve().parent
CACHE = HERE / 'cache' / 'palettes'
OUT = HERE.parent.parent / 'rivals' / 'palettes' / 'palettes.json'
HEADERS = {'User-Agent': 'Mozilla/5.0 (compatible; roa2-palette-tracker)'}


def get_soup(url, refresh):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / (url.rsplit('/', 1)[-1] + '.html')
    if refresh or not path.exists():
        resp = requests.get(url, headers=HEADERS, timeout=30)
        resp.raise_for_status()
        path.write_text(resp.text, encoding='utf-8')
        print(f'fetched {url}')
        time.sleep(1)  # be polite to the wiki
    return BeautifulSoup(path.read_text(encoding='utf-8'), 'html.parser')


def character_urls(soup):
    # The character select grid; the page has a few copies in different orders.
    seen = {}
    for a in soup.select('.charselect a[href^="/wiki/RoA2/"]'):
        seen.setdefault(a['href'], urljoin(INDEX_URL, a['href']))
    return list(seen.values())


def img_url(img):
    src = img.get('src', '')
    return 'https:' + src if src.startswith('//') else src


def parse_skin(section, page_url):
    h3 = section.find('h3')
    name = h3.get_text(strip=True)
    desc_p = section.find('p', recursive=False) or section.select_one('.citizen-section-body > p')
    description = re.sub(r'\s+', ' ', desc_p.get_text(' ', strip=True)) if desc_p else ''
    rarity_span = desc_p.find('span', style=re.compile('font-weight')) if desc_p else None
    rarity = rarity_span.get_text(strip=True) if rarity_span else None

    table = section.find('table')
    palettes = []
    if table:
        rows = table.find_all('tr')
        names = [th.get_text(strip=True) for th in rows[0].find_all('th')]
        cells = rows[1].find_all('td') if len(rows) > 1 else []
        unlocks = [td.get_text(' ', strip=True) for td in rows[2].find_all('td')] if len(rows) > 2 else []
        for i, pname in enumerate(names):
            img = cells[i].find('img') if i < len(cells) else None
            palettes.append({
                'name': pname,
                'unlock': unlocks[i] if i < len(unlocks) else '',
                'image': img_url(img) if img else '',
            })

    return {
        'name': name,
        'rarity': rarity,
        'description': description,
        'wiki': f'{page_url}#{h3.get("id", "")}',
        'palettes': palettes,
    }


def scrape_character(url, refresh):
    soup = get_soup(url, refresh)
    name = unquote(url.rsplit('/', 1)[-1]).replace('_', ' ')
    cosmetics = soup.find('h2', id='Cosmetics')
    if not cosmetics:
        print(f'WARNING: no Cosmetics section for {name}')
        return {'name': name, 'wiki': url, 'skins': []}
    skins = []
    for section in cosmetics.find_parent('section').select('section'):
        if section.find('h3') and section.find('table'):
            skins.append(parse_skin(section, url))
    return {'name': name, 'wiki': url, 'skins': skins}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--refresh', action='store_true', help='re-fetch pages instead of using the cache')
    args = ap.parse_args()

    urls = character_urls(get_soup(INDEX_URL, args.refresh))
    chars = [scrape_character(u, args.refresh) for u in urls]
    chars.sort(key=lambda c: c['name'])

    data = {'source': INDEX_URL, 'scraped': date.today().isoformat(), 'characters': chars}
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
    n_skins = sum(len(c['skins']) for c in chars)
    n_pal = sum(len(s['palettes']) for c in chars for s in c['skins'])
    print(f'wrote {OUT}: {len(chars)} characters, {n_skins} skins, {n_pal} palettes')


if __name__ == '__main__':
    main()
