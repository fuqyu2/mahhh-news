import datetime, json, os, pathlib, tempfile, unittest
import news

CFG = json.loads((pathlib.Path(__file__).parent / 'feeds.json').read_text())
TODAY = datetime.date(2026, 11, 29)


def item(title, domain='patch.com', group='local', summary='', link=None, trusted=False):
    return {'title': title, 'link': link or ('https://' + domain + '/' + str(abs(hash(title)))), 'source': 'Patch',
            'domain': domain, 'summary': summary, 'published': '2026-11-28', 'group': group, 'trusted': trusted}


class Cleaning(unittest.TestCase):
    def test_source_suffix_removed(self):
        self.assertEqual(news.clean_title('Puppy finds a home - Patch', 'Patch'), 'Puppy finds a home')

    def test_blurb_strips_html_and_keeps_two_sentences(self):
        b = news.clean_blurb('<p>One &amp; two.</p> Three is here. Four is long.', 'Title')
        self.assertEqual(b, 'One & two. Three is here.')

    def test_google_list_blurb_dropped(self):
        self.assertEqual(news.clean_blurb('<a href="x">Puppy finds a home</a>&nbsp;&nbsp;<font>Patch</font>', 'Puppy finds a home'), '')


class Filtering(unittest.TestCase):
    def test_fire_story_dropped(self):
        self.assertTrue(news.is_dropped(item('Unconscious resident rescued from high-rise fire'), CFG))

    def test_firefighters_kept(self):
        self.assertFalse(news.is_dropped(item('Firefighters rescue kitten from tree in Salem'), CFG))

    def test_paywall_and_obituary_sites_dropped(self):
        self.assertTrue(news.is_dropped(item('Zoo welcomes baby otter', domain='www.bostonglobe.com'), CFG))
        self.assertTrue(news.is_dropped(item('James Cleary remembered', domain='www.tributearchive.com'), CFG))

    def test_needs_a_happy_word_unless_trusted(self):
        self.assertTrue(news.is_dropped(item('Select board meets on Tuesday'), CFG))
        self.assertFalse(news.is_dropped(item('A quiet morning with the goats', group='animal', trusted=True), CFG))


class Grouping(unittest.TestCase):
    def test_shark_is_animal(self):
        self.assertEqual(news.group_of(item('Basking shark spotted in Massachusetts harbor'), CFG), 'animal')

    def test_parade_is_local_and_first(self):
        it = item('North Andover Santa Parade adds sensory-friendly viewing zone')
        self.assertEqual(news.group_of(it, CFG), 'local')
        self.assertTrue(news.is_hometown(it, CFG))

    def test_doodles(self):
        self.assertEqual(news.doodle_for(item('Kitten adopted after 100 days')), 'cat')
        self.assertEqual(news.doodle_for(item('Town celebrates with holiday parade')), 'star')


class Tuning(unittest.TestCase):
    def test_out_of_state_parade_is_not_local(self):
        self.assertIsNone(news.group_of(item("Parade balloons line up for the Macy's Thanksgiving parade", domain='wsaz.com'), CFG))

    def test_gloomy_holiday_story_dropped(self):
        self.assertTrue(news.is_dropped(item('Not-so-joyful pressures of the season in Salem'), CFG))

    def test_same_story_from_two_outlets_kept_once(self):
        a = item('VIDEO: Massive basking shark spotted in a Massachusetts harbor, surprising residents', domain='wpbf.com', group='animal')
        b = item('Basking Shark Spotted in Quincy, Massachusetts Waters', domain='hoodline.com', group='animal')
        self.assertEqual(len(news.pick([a, b], {}, CFG, TODAY)), 1)

    def test_tribute_stories_dropped(self):
        self.assertTrue(news.is_dropped(item('Balloon pays tribute to beloved hippo at parade'), CFG))

    def test_trusted_feed_stays_fresh_two_weeks(self):
        it = dict(item('Orphaned seal pup carried to safety', group='animal', trusted=True), published='2026-11-20', fresh_days=14)
        self.assertEqual(len(news.pick([it], {}, CFG, TODAY)), 1)


class Picking(unittest.TestCase):
    A = ['Puppy', 'Kitten', 'Goat', 'Owl', 'Otter', 'Seal', 'Horse', 'Penguin', 'Rabbit', 'Turtle', 'Alpaca', 'Duckling']
    P = ['Beverly', 'Lowell', 'Salem', 'Gloucester', 'Quincy', 'Plymouth', 'Worcester', 'Springfield', 'Haverhill', 'Methuen', 'Lynn', 'Newburyport']
    V = ['adopted', 'rescued', 'reunited', 'welcomes', 'celebrates', 'wins']
    X = ['quilts', 'banjos', 'tulips', 'kites', 'pianos', 'muffins', 'sailboats', 'lanterns', 'scarves', 'mittens', 'teapots', 'violins']

    def pool(self, n_animal, n_local):
        a = [item(f'{self.A[i]} {self.V[i % 3]} in {self.P[i]} after {self.X[i]}', group='animal') for i in range(n_animal)]
        l = [item(f'{self.P[-1 - i]} celebrates {self.X[(17 - i) % 12]}') for i in range(n_local)]
        return a + l

    def test_five_and_five(self):
        got = news.pick(self.pool(8, 8), {}, CFG, TODAY)
        self.assertEqual(len(got), 10)
        self.assertEqual(sum(s['group'] == 'animal' for s in got), 5)

    def test_short_group_is_filled(self):
        got = news.pick(self.pool(2, 12), {}, CFG, TODAY)
        self.assertEqual(len(got), 10)
        self.assertEqual(sum(s['group'] == 'animal' for s in got), 2)

    N = ['Teacher', 'Firefighter', 'Grandma', 'Mail carrier', 'Bus driver', 'Librarian', 'Nurse', 'Farmer']
    S = ['Ohio', 'Texas', 'Oregon', 'Georgia', 'Iowa', 'Utah', 'Maine', 'Idaho']

    def national(self, n):
        return [dict(item(f'{self.N[i]} of {self.S[i]} {self.X[i]}, heartwarming', domain='example.com', group='national'), region='national') for i in range(n)]

    def test_half_national(self):
        got = news.pick(self.pool(6, 6) + self.national(8), {}, CFG, TODAY)
        self.assertEqual(len(got), 10)
        self.assertEqual(sum(s['region'] == 'national' for s in got), 5)
        self.assertEqual(got[0]['region'], 'local')       # Massachusetts leads
        self.assertEqual(got[1]['region'], 'national')    # then they take turns

    def test_massachusetts_story_from_national_feed_counts_as_local(self):
        it = dict(item('Salem volunteers celebrate a heartwarming reunion', domain='example.com', group='national'), region='national')
        self.assertEqual(news.region_of(it, CFG), 'local')

    def test_no_national_feeds_still_fills_paper(self):
        got = news.pick(self.pool(8, 8), {}, CFG, TODAY)
        self.assertTrue(all(s['region'] == 'local' for s in got))

    def test_non_massachusetts_story_from_local_feed_is_national(self):
        it = item('Whale moms with calves spotted in Chesapeake Bay, rescued', domain='pilotonline.com', group='animal')
        self.assertEqual(news.region_of(it, CFG), 'national')

    def test_same_topic_kept_once(self):
        a = item('Rare shark spotted off coast of Gloucester', domain='abc.com', group='animal')
        b = item('Massive shark spotted swimming through a Salem marsh', domain='parade.com', group='animal')
        self.assertEqual(len(news.pick([a, b], {}, CFG, TODAY)), 1)

    def test_short_on_local_national_fills(self):
        got = news.pick(self.pool(1, 1) + self.national(8), {}, CFG, TODAY)
        self.assertEqual(len(got), 10)

    def test_hometown_goes_first(self):
        pool = self.pool(5, 5) + [item('North Andover library celebrates 100 years')]
        self.assertIn('North Andover', news.pick(pool, {}, CFG, TODAY)[0]['title'])

    def test_seen_stories_skipped(self):
        pool = self.pool(6, 6)
        seen = {news.story_key(pool[0]): '2026-11-25'}
        self.assertNotIn(pool[0]['title'], [s['title'] for s in news.pick(pool, seen, CFG, TODAY)])

    def test_too_few_keeps_old_paper(self):
        d = tempfile.mkdtemp()
        out = os.path.join(d, 'news.json')
        pathlib.Path(out).write_text('{"updated": "2026-11-28", "stories": []}')
        wrote = news.publish(self.pool(2, 2), CFG, out, os.path.join(d, 'seen.json'), TODAY, more=False)
        self.assertFalse(wrote)
        self.assertIn('2026-11-28', pathlib.Path(out).read_text())


if __name__ == '__main__':
    unittest.main()
