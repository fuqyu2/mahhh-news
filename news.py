"""Today's good news for Mom: reads news feeds, keeps happy animal, Massachusetts and national stories,
and writes news.json for happybirthdaymahhh.com. Python standard library only.

Run: python3 news.py            (uses feeds.json, writes news.json + seen.json)
"""
import datetime, hashlib, html, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

HERE = os.path.dirname(os.path.abspath(__file__))
UA = 'Mozilla/5.0 (good-news-for-mom; +https://happybirthdaymahhh.com)'
ET_ZONE = datetime.timezone(datetime.timedelta(hours=-5))  # Eastern (standard); one hour off in summer is fine for a date


# ---------- reading feeds

def fetch_feed(url, group='local', trusted=False, timeout=25, fresh_days=4, region='local'):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    raw = urllib.request.urlopen(req, timeout=timeout).read()
    root = ET.fromstring(raw)
    out = []
    for it in root.iter('item'):
        title = (it.findtext('title') or '').strip()
        link = (it.findtext('link') or '').strip()
        src_el = it.find('source')
        source = (src_el.text or '').strip() if src_el is not None else ''
        src_url = src_el.get('url', '') if src_el is not None else ''
        domain = _domain(src_url or link)
        if not source:
            source = _pretty_source(domain)
        pub = ''
        if it.findtext('pubDate'):
            try:
                pub = parsedate_to_datetime(it.findtext('pubDate')).date().isoformat()
            except Exception:
                pub = ''
        out.append({'title': title, 'link': link, 'source': source, 'domain': domain,
                    'summary': it.findtext('description') or '', 'published': pub,
                    'group': group, 'trusted': trusted, 'fresh_days': fresh_days, 'region': region})
    return out


def _domain(url):
    m = re.match(r'https?://([^/]+)(/[^?#]*)?', url or '')
    if not m:
        return ''
    host = m.group(1).lower()
    host = host[4:] if host.startswith('www.') else host
    return host + (m.group(2) or '')


def _pretty_source(domain):
    names = {'patch.com': 'Patch', 'goodnewsnetwork.org': 'Good News Network'}
    for k, v in names.items():
        if domain.startswith(k):
            return v
    return domain.split('/')[0]


# ---------- cleaning

def clean_title(title, source):
    t = html.unescape(title or '').strip()
    if source and t.endswith(' - ' + source):
        t = t[: -len(' - ' + source)]
    t = re.sub(r'\s+-\s+[^-]{2,40}$', '', t) if ' - ' in t and len(t) > 60 else t
    return re.sub(r'\s+', ' ', t).strip()


def clean_blurb(text, title):
    t = re.sub(r'<[^>]+>', ' ', text or '')
    t = html.unescape(t).replace('\xa0', ' ')
    t = re.sub(r'\s+', ' ', t).strip()
    if not t or (title and t.lower().startswith(title.lower()[:30])):
        return ''
    t = re.sub(r'\[…\]|\[\.\.\.\]|The post .*$', '', t).strip()
    parts = re.split(r'(?<=[.!?])\s+', t)
    out = ' '.join(parts[:2]).strip()
    return out[:240].rsplit(' ', 1)[0] + '…' if len(out) > 240 else out


# ---------- judging

def _has(text, words):
    low = ' ' + re.sub(r'[^a-z0-9.\' ]+', ' ', text.lower()) + ' '
    return any(re.search(r'(?<![a-z0-9])' + re.escape(w.lower()) + r'(?![a-z0-9])', low) for w in words)


def _text(item):
    return item['title'] + ' ' + clean_blurb(item.get('summary', ''), item['title'])


def is_dropped(item, cfg):
    if any(b in item.get('domain', '') for b in cfg['blocked_sites']):
        return True
    text = _text(item)
    if _has(text, cfg['drop']):
        return True
    if not item.get('trusted') and not _has(text, cfg['happy']):
        return True
    return False


def is_local(item, cfg):
    return _has(_text(item), cfg['local_words']) or any(s in item.get('domain', '') for s in cfg['local_sites'])


def region_of(item, cfg):
    """'local' only for Massachusetts stories; everything else is national."""
    return 'local' if (is_local(item, cfg) or is_hometown(item, cfg)) else 'national'


def group_of(item, cfg):
    text = _text(item)
    if _has(text, cfg['animal_words']):
        return 'animal'
    if is_local(item, cfg):
        return 'local'
    if item.get('region') == 'national':
        return 'national'
    return None


def is_hometown(item, cfg):
    return _has(item['title'] + ' ' + item.get('summary', ''), cfg['towns'])


DOODLES = [
    ('dog', ['dog', 'dogs', 'puppy', 'puppies']), ('cat', ['cat', 'cats', 'kitten', 'kittens']),
    ('bird', ['bird', 'birds', 'owl', 'owls', 'eagle', 'hawk', 'duck', 'ducks', 'ducklings', 'goose', 'geese', 'chicken', 'chickens', 'penguin', 'penguins', 'puffin', 'flamingo']),
    ('horse', ['horse', 'horses', 'pony', 'donkey']),
    ('sea', ['seal', 'seals', 'whale', 'whales', 'shark', 'sharks', 'dolphin', 'dolphins', 'turtle', 'turtles', 'otter', 'otters', 'fish', 'lobster', 'crab', 'aquarium']),
    ('farm', ['cow', 'cows', 'calf', 'goat', 'goats', 'pig', 'pigs', 'sheep', 'lamb', 'alpaca', 'llama']),
    ('wild', ['bear', 'bears', 'moose', 'deer', 'fox', 'foxes', 'beaver', 'rabbit', 'bunny', 'squirrel', 'zoo', 'lion', 'tiger', 'elephant', 'giraffe', 'gorilla', 'monkey', 'panda', 'frog', 'wildlife', 'bee', 'bees', 'butterfly']),
    ('music', ['concert', 'music', 'band', 'choir', 'song', 'sing', 'singers']),
    ('book', ['library', 'book', 'books', 'reading', 'author']),
    ('star', ['festival', 'parade', 'celebrates', 'celebration', 'santa', 'holiday', 'lights', 'tree lighting', 'birthday', 'anniversary']),
    ('food', ['pie', 'bakery', 'apple', 'pumpkin', 'food', 'restaurant', 'ice cream', 'cookies', 'pancake', 'diner']),
    ('tree', ['tree', 'park', 'garden', 'flower', 'flowers', 'farm', 'trail']),
    ('school', ['school', 'students', 'kids', 'children', 'class', 'teacher']),
]


def doodle_for(item):
    text = _text(item)
    for name, words in DOODLES:
        if _has(text, words):
            return name
    return {'animal': 'heart', 'national': 'star'}.get(item.get('group'), 'house')


# ---------- choosing ten

def story_key(item):
    words = re.findall(r'[a-z0-9]+', clean_title(item['title'], item.get('source', '')).lower())
    return hashlib.sha1(' '.join(words[:8]).encode()).hexdigest()[:16]


STOP = set('that this with from have will into your about after their they them were what when where which while more most over than then there these those just like been being also very much only some such into onto upon here year years new news video watch says said look'.split())


def _sig(title):
    return {w for w in re.findall(r'[a-z]+', title.lower()) if len(w) >= 4 and w not in STOP}


def _choose(pool, groups, n, per_group, cfg):
    """Up to n stories from pool: hometown first (max 3), then turns between the groups."""
    home = [x for x in pool if is_hometown(x[0], cfg)]
    rest = [x for x in pool if x not in home]
    out = home[:3]
    counts = {g: 0 for g in groups}
    for it, g in out:
        counts[g] = counts.get(g, 0) + 1
    for want in groups:
        for x in rest:
            if len(out) >= n:
                break
            if x[1] == want and counts[want] < per_group and x not in out:
                out.append(x)
                counts[want] += 1
    for x in rest + home:  # fill from whichever group still has stories
        if len(out) >= n:
            break
        if x not in out:
            out.append(x)
    out = out[:n]
    head = [x for x in out if is_hometown(x[0], cfg)]
    lanes = [[x for x in out if x not in head and (x[1] == g or (g == groups[-1] and x[1] not in groups))] for g in groups]
    mixed = head[:]
    while any(lanes):
        for lane in lanes:
            if lane:
                mixed.append(lane.pop(0))
    return mixed


def pick(items, seen, cfg, today, n=10, per_group=5, fresh_days=4):
    keep, keys, sigs = [], set(), []
    for it in items:
        if it.get('published'):
            try:
                if (today - datetime.date.fromisoformat(it['published'])).days > it.get('fresh_days', fresh_days):
                    continue
            except ValueError:
                pass
        k = story_key(it)
        if k in keys:
            continue
        last = seen.get(k)
        if last and 0 < (today - datetime.date.fromisoformat(last)).days < 14:   # a rerun the same day may reuse today's stories
            continue
        if is_dropped(it, cfg):
            continue
        g = group_of(it, cfg)
        if not g:
            continue
        if region_of(it, cfg) == 'national' and _has(_text(it), cfg.get('foreign', [])):   # 'Around the Country' means the US
            continue
        sg = _sig(clean_title(it['title'], it.get('source', '')))
        if any(len(sg & o) >= 2 for o in sigs):  # same story (or same topic) from another outlet
            continue
        sigs.append(sg)
        keys.add(k)
        keep.append((it, g))
    keep.sort(key=lambda x: 0 if clean_blurb(x[0].get('summary', ''), x[0]['title']) else 1)
    loc = [x for x in keep if region_of(x[0], cfg) == 'local']
    nat = [x for x in keep if region_of(x[0], cfg) == 'national']
    n_nat = min(n // 2, len(nat))           # half the paper is national when there is enough
    n_loc = min(n - n_nat, len(loc))
    n_nat = min(n - n_loc, len(nat))        # short on local stories: national fills the gap
    local_out = _choose(loc, ('animal', 'local'), n_loc, per_group, cfg)
    nat_out = _choose(nat, ('animal', 'national'), n_nat, (n_nat + 1) // 2, cfg)
    mixed = []
    if local_out:
        mixed.append((local_out.pop(0), 'local'))   # a Massachusetts story leads
    while local_out or nat_out:
        if nat_out:
            mixed.append((nat_out.pop(0), 'national'))
        if local_out:
            mixed.append((local_out.pop(0), 'local'))
    stories = []
    for (it, g), region in mixed:
        title = clean_title(it['title'], it.get('source', ''))
        stories.append({'title': title, 'blurb': clean_blurb(it.get('summary', ''), title), 'source': it.get('source', ''),
                        'url': it['link'], 'group': g, 'region': region, 'doodle': doodle_for(dict(it, group=g)), 'key': story_key(it)})
    return stories


# ---------- the rest of the paper: summaries, almanac, word, sports, tides, library, Matt's note

def _get(url, timeout=25):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 good-news-for-mom', 'Accept': '*/*'})
    return urllib.request.urlopen(req, timeout=timeout).read()


def _strip(t):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t or ''))).strip()


def fill_summaries(stories, limit=12):
    """Stories without a summary: borrow the article's own description (og:description)."""
    for s in stories:
        if s['blurb'] or limit <= 0 or 'news.google.com' in s['url']:
            continue
        limit -= 1
        try:
            page = _get(s['url'], timeout=12)[:200000].decode('utf-8', 'ignore')
            m = re.search(r'<meta[^>]+(?:property|name)=["\'](?:og:description|description)["\'][^>]+content=["\']([^"\']{40,400})', page, re.I) or \
                re.search(r'<meta[^>]+content=["\']([^"\']{40,400})["\'][^>]+(?:property|name)=["\'](?:og:description|description)', page, re.I)
            if m:
                s['blurb'] = clean_blurb(html.unescape(m.group(1)), s['title'])
        except Exception:
            pass


GLOOM = ['war', 'battle', 'killed', 'kills', 'dies', 'died', 'death', 'deaths', 'massacre', 'bomb', 'bombing', 'attack', 'shooting', 'shot',
         'murder', 'assassinat', 'executed', 'execution', 'crash', 'disaster', 'earthquake', 'fire', 'flood', 'hurricane', 'terror', 'invasion',
         'invade', 'genocide', 'riot', 'coup', 'sinks', 'sank', 'explosion', 'collapse', 'plague', 'epidemic', 'slave', 'arrested', 'prison', 'rebellion', 'revolt', 'revolution', 'protest', 'demonstrat', 'palestin', 'israel', 'resolution', 'voted', 'election', 'government', 'treaty', 'independence', 'military', 'army', 'navy', 'soviet', 'nazi', 'nuclear', 'mutin', 'soldier', 'trial', 'seized', 'legislature', 'parliament', 'football', 'soccer', 'club', 'league']


def _gloomy(t):
    low = t.lower()
    return any(re.search(r'\b' + g, low) for g in GLOOM)


def almanac(today):
    d = json.loads(_get(f'https://en.wikipedia.org/api/rest_v1/feed/onthisday/all/{today.month:02d}/{today.day:02d}'))
    pool = [e for e in d.get('selected', []) if e.get('year') and 1700 <= e['year'] <= today.year - 5 and not _gloomy(e.get('text', ''))]
    if len(pool) < 3:
        pool += [e for e in d.get('events', []) if e.get('year') and 1700 <= e['year'] <= today.year - 5 and not _gloomy(e.get('text', '')) and e not in pool]
    pool.sort(key=lambda e: e['year'])
    if len(pool) > 3:
        pool = [pool[0], pool[len(pool) // 2], pool[-1]]
    events = [{'year': e['year'], 'text': e['text']} for e in pool[:3]]
    KNOWN = ('actor', 'actress', 'singer', 'musician', 'comedian', 'author', 'novelist', 'writer', 'television', 'film director', 'songwriter', 'host', 'chef', 'artist')
    births = []
    for b in d.get('births', []):
        pg = (b.get('pages') or [{}])[0]
        what = pg.get('description') or ''
        if not b.get('year') or not 1920 <= b['year'] <= 1985 or not pg.get('thumbnail') or _gloomy(what):
            continue
        if not any(k in what.lower() for k in KNOWN):
            continue
        births.append({'year': b['year'], 'name': pg.get('normalizedtitle') or pg.get('title', '').replace('_', ' '), 'what': what,
                       'size': len(pg.get('extract') or '')})
    births.sort(key=lambda b: -b['size'])
    births = sorted(births[:4], key=lambda b: b['year'])
    for b in births:
        b.pop('size')
    return events, births


def word_of_day():
    root = ET.fromstring(_get('https://www.merriam-webster.com/wotd/feed/rss2'))
    it = root.find('.//item')
    word = (it.findtext('title') or '').strip()
    text = _strip(it.findtext('description') or '')
    m = re.search(r'\b(?:noun|verb|adjective|adverb|preposition|conjunction|interjection|pronoun)\b\s+(.*?)\s*//', text)
    means = (m.group(1) if m else text).strip()
    if len(means) > 260:
        means = means[:260].rsplit(' ', 1)[0] + '…'
    return {'word': word, 'means': means}


TEAMS = [('football', 'nfl', 'NE', 'Patriots'), ('basketball', 'nba', 'BOS', 'Celtics'), ('hockey', 'nhl', 'BOS', 'Bruins'), ('baseball', 'mlb', 'BOS', 'Red Sox')]


def sports(today, back=2):
    out = []
    for sport, league, ab, nick in TEAMS:
        for k in range(0, back + 1):
            day = today - datetime.timedelta(days=k)
            try:
                d = json.loads(_get(f'https://site.api.espn.com/apis/site/v2/sports/{sport}/{league}/scoreboard?dates={day:%Y%m%d}'))
            except Exception:
                continue
            hit = None
            for ev in d.get('events', []):
                comp = ev['competitions'][0]
                if not comp.get('status', {}).get('type', {}).get('completed'):
                    continue
                teams = comp['competitors']
                if any(t['team']['abbreviation'] == ab for t in teams):
                    us = next(t for t in teams if t['team']['abbreviation'] == ab)
                    them = next(t for t in teams if t is not us)
                    hit = {'team': nick, 'us': int(us['score']), 'them': int(them['score']), 'opp': them['team'].get('shortDisplayName') or them['team']['name'],
                           'won': bool(us.get('winner')), 'day': day.isoformat()}
            if hit:
                out.append(hit)
                break
    return out


def tides(today, station='8429489'):
    d = json.loads(_get('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=good-news-for-mom'
                        f'&begin_date={today:%Y%m%d}&end_date={today:%Y%m%d}&datum=MLLW&station={station}&time_zone=lst_ldt&units=english&interval=hilo&format=json'))
    return [{'time': p['t'][11:16], 'high': p['type'] == 'H'} for p in d.get('predictions', [])]


def library(today):
    root = ET.fromstring(_get('https://mhl.libcal.com/rss.php?cid=23561&m=month'))
    ns = lambda el, tag: next((c.text for c in el if c.tag.split('}')[-1] == tag), '')
    out = []
    for it in root.iter('item'):
        dt = ns(it, 'date')
        try:
            day = datetime.date.fromisoformat(dt)
        except ValueError:
            continue
        if day < today or (day - today).days > 7:
            continue
        out.append({'title': _strip(ns(it, 'title')), 'date': dt, 'start': (ns(it, 'start') or '')[:5], 'url': ns(it, 'link')})
    out.sort(key=lambda e: (e['date'], e['start']))
    return out[:5]


def todays_note(today):
    p = os.path.join(HERE, 'note.json')
    if not os.path.exists(p):
        return None
    n = json.load(open(p))
    return n.get('text') if n.get('date') == today.isoformat() and n.get('text') else None


def extras(today):
    out = {}
    for key, fn in [('almanac', lambda: almanac(today)), ('word', word_of_day), ('sports', lambda: sports(today)),
                    ('tides', lambda: tides(today)), ('library', lambda: library(today)), ('note', lambda: todays_note(today))]:
        try:
            v = fn()
            if key == 'almanac':
                out['onthisday'], out['born'] = v
            elif v:
                out[key] = v
        except Exception as e:  # one broken extra never stops the paper
            print(f'{key}: failed ({e})')
    return out


def publish(items, cfg, out_path, seen_path, today, minimum=6, n=24, more=True):
    seen = {}
    if os.path.exists(seen_path):
        seen = json.load(open(seen_path))
    stories = pick(items, seen, cfg, today, n=n, per_group=n // 2)
    if len(stories) < minimum:
        print(f'only {len(stories)} stories passed; keeping the last paper')
        return False
    for s in stories:
        seen[s.pop('key')] = today.isoformat()
    seen = {k: v for k, v in seen.items() if (today - datetime.date.fromisoformat(v)).days < 30}
    paper = {'updated': today.isoformat(), 'stories': stories, 'counts': {'read': len(items), 'kept': len(stories)}}
    if more:
        fill_summaries(stories)
        paper.update(extras(today))
    json.dump(paper, open(out_path, 'w'), indent=1)
    json.dump(seen, open(seen_path, 'w'), indent=0, sort_keys=True)
    print(f'wrote {len(stories)} stories')
    return True


def main():
    cfg = json.load(open(os.path.join(HERE, 'feeds.json')))
    items = []
    for f in cfg['feeds']:
        try:
            got = fetch_feed(f['url'], f.get('group', 'local'), f.get('trusted', False), fresh_days=f.get('fresh_days', 4), region=f.get('region', 'local'))
            print(f"{f['name']}: {len(got)}")
            items += got
        except Exception as e:  # one broken feed never stops the paper
            print(f"{f['name']}: failed ({e})")
    today = datetime.datetime.now(ET_ZONE).date()
    publish(items, cfg, os.path.join(HERE, 'news.json'), os.path.join(HERE, 'seen.json'), today)


if __name__ == '__main__':
    main()
