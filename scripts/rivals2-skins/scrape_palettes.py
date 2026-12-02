"""Scrape every RoA2 character's skins and color palettes from dragdown.wiki.

Writes rivals/palettes/palettes.json, which the Alt Palette Tracker page
(rivals/palettes/index.md) reads. Pages are cached in ./cache so re-runs don't hit
the wiki; pass --refresh to fetch them again.

    .venv/bin/python scripts/rivals2-skins/scrape_palettes.py [--refresh] [--summary FILE]

Runs weekly unattended (weekly-refresh.sh, on a Mac: the wiki blocks GitHub's
servers), so it's careful about what it writes:
- When only the date would change, the file is left as it is, so `git diff`
  stays empty and nothing is committed.
- If characters or skins disappear, it stops without writing: that is far more
  likely a wiki layout change breaking the scrape than the game removing them.
  Pass --force to write anyway.
"""

import argparse
import json
import re
import sys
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

# Wiki skin names that differ from what the game shows, (character, wiki
# name) -> in-game name. Saved progress is keyed by the name written here, so renaming a skin
# un-ticks it for anyone who ticked it under the old name.
DISPLAY_NAMES = {('Ranno', 'Solid'): 'Pond Frog'}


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


def stock_icon(soup, slug):
    # The character's stock icon, e.g. RoA2_La_Reina_Stock.png. Prefer the 2x
    # thumbnail so it stays sharp on high-DPI screens.
    img = soup.find('img', src=re.compile(rf'/RoA2_{re.escape(slug)}_Stock\.png'))
    if not img:
        print(f'WARNING: no stock icon for {slug}')
        return ''
    hi = re.search(r'(\S+) 2x', img.get('srcset', ''))
    src = hi.group(1) if hi else img['src']
    return 'https:' + src if src.startswith('//') else src


def parse_skin(character, h3, desc_p, table, page_url):
    wiki_name = h3.get_text(strip=True)
    name = DISPLAY_NAMES.get((character, wiki_name), wiki_name)
    description = re.sub(r'\s+', ' ', desc_p.get_text(' ', strip=True)) if desc_p else ''
    rarity_span = desc_p.find('span', style=re.compile('font-weight')) if desc_p else None
    rarity = rarity_span.get_text(strip=True) if rarity_span else None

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
    slug = unquote(url.rsplit('/', 1)[-1])
    name = slug.replace('_', ' ')
    icon = stock_icon(soup, slug)
    cosmetics = soup.find('h2', id='Cosmetics')
    if not cosmetics:
        print(f'WARNING: no Cosmetics section for {name}')
        return {'name': name, 'wiki': url, 'icon': icon, 'skins': []}
    # Walk the headings in page order rather than trusting the section nesting:
    # an unclosed <div> in the wikitext can swallow later skins into one
    # section (Loxodont's Gardener through Plushie sit inside Primal's). Each
    # skin is its h3, the first paragraph after it, and the first table.
    found = []
    for el in cosmetics.find_parent('section').find_all(['h3', 'p', 'table']):
        if el.name == 'h3':
            found.append({'h3': el, 'p': None, 'table': None})
        elif found and not el.find_parent('table') and not found[-1][el.name]:
            found[-1][el.name] = el
    skins = [parse_skin(name, f['h3'], f['p'], f['table'], url) for f in found if f['table']]
    return {'name': name, 'wiki': url, 'icon': icon, 'skins': skins}


def keys(data):
    """Skin and palette keys, matching the page's saved-progress keys."""
    skins, palettes = set(), set()
    for c in data['characters']:
        for s in c['skins']:
            skins.add(f"{c['name']}/{s['name']}")
            palettes.update(f"{c['name']}/{s['name']}/{p['name']}" for p in s['palettes'])
    return skins, palettes


def summarize(old, new):
    """Lines describing added and removed skins and palettes."""
    (old_s, old_p), (new_s, new_p) = keys(old), keys(new)
    lines = []
    for label, items in [
        ('New skins', new_s - old_s),
        ('New palettes', {p for p in new_p - old_p if p.rsplit('/', 1)[0] not in new_s - old_s}),
        ('Removed skins', old_s - new_s),
        ('Removed palettes', old_p - new_p),
    ]:
        if items:
            lines.append(f'{label}:')
            lines.extend(f'- {k}' for k in sorted(items))
    return lines


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--refresh', action='store_true', help='re-fetch pages instead of using the cache')
    ap.add_argument('--summary', type=Path, help='write a summary of what changed to this file')
    ap.add_argument('--force', action='store_true', help='write even if characters or skins went missing')
    args = ap.parse_args()

    urls = character_urls(get_soup(INDEX_URL, args.refresh))
    chars = [scrape_character(u, args.refresh) for u in urls]
    chars.sort(key=lambda c: c['name'])
    data = {'source': INDEX_URL, 'scraped': date.today().isoformat(), 'characters': chars}

    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else None
    if old:
        lost_chars = len(old['characters']) - len(chars)
        lost_skins = len(keys(old)[0]) - len(keys(data)[0])
        if (lost_chars > 0 or lost_skins > 0) and not args.force:
            sys.exit(
                f'Refusing to write: {max(lost_chars, 0)} characters and {max(lost_skins, 0)} skins '
                'fewer than before, which usually means the wiki layout changed. '
                'Check the scrape, then re-run with --force if it is right.'
            )
        if {**old, 'scraped': None} == {**data, 'scraped': None}:
            data['scraped'] = old['scraped']  # nothing changed, so leave the file alone

    if args.summary:
        args.summary.write_text('\n'.join(summarize(old, data) if old else []) + '\n', encoding='utf-8')
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n', encoding='utf-8')
    n_skins = sum(len(c['skins']) for c in chars)
    n_pal = sum(len(s['palettes']) for c in chars for s in c['skins'])
    print(f'wrote {OUT}: {len(chars)} characters, {n_skins} skins, {n_pal} palettes')


if __name__ == '__main__':
    main()
