# Today's good news

Ten happy stories every morning for the "Today's good news" page on happybirthdaymahhh.com: animals and Massachusetts, with Andover and North Andover first.

- `news.py` reads the feeds in `feeds.json`, keeps stories with happy words, drops anything with words on the drop list or from paywalled sites, and writes `news.json`.
- `.github/workflows/daily-news.yml` runs it every morning at 9:17 UTC. It costs nothing on a public project.
- If fewer than 6 stories pass, yesterday's paper stays up.
- To keep a kind of story out, add a word to `"drop"` in `feeds.json`.
