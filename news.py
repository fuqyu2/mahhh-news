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
    """'local' for Massachusetts stories, 'national' for stories from the national feeds."""
    if item.get('region') == 'national' and not is_local(item, cfg):
        return 'national'
    return 'local'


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
        if last and (today - datetime.date.fromisoformat(last)).days < 14:
            continue
        if is_dropped(it, cfg):
            continue
        g = group_of(it, cfg)
        if not g:
            continue
        sg = _sig(clean_title(it['title'], it.get('source', '')))
        if any(len(sg & o) >= 3 for o in sigs):  # same story from another outlet
            continue
        sigs.append(sg)
        keys.add(k)
        keep.append((it, g))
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


def publish(items, cfg, out_path, seen_path, today, minimum=6):
    seen = {}
    if os.path.exists(seen_path):
        seen = json.load(open(seen_path))
    stories = pick(items, seen, cfg, today)
    if len(stories) < minimum:
        print(f'only {len(stories)} stories passed; keeping the last paper')
        return False
    for s in stories:
        seen[s.pop('key')] = today.isoformat()
    seen = {k: v for k, v in seen.items() if (today - datetime.date.fromisoformat(v)).days < 30}
    json.dump({'updated': today.isoformat(), 'stories': stories}, open(out_path, 'w'), indent=1)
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
