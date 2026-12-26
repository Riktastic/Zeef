"""Small copies of the page structures Zeef works on. They contain no text from the real sites."""

import re

ID = 'UC' + 'abcde12345-_ABCDEFG12Z'
vid = lambda ch, t: (
    f'<ytd-rich-item-renderer style="display:block;height:200px"><a href="/watch?v={t}">{t}</a><a href="{ch}">x</a></ytd-rich-item-renderer>'
)
P = {
    'www.youtube.com/': '<div id=g>'
    + vid('/@SlopFarm', 'bad')
    + vid('/@RealPerson', 'good')
    + vid(f'/channel/{ID}', 'badid')
    + vid('/@Mine', 'mine')
    + '</div>',
    'm.youtube.com/': '<ytm-rich-item-renderer style="display:block"><a href="/@SlopFarm">bad</a></ytm-rich-item-renderer><ytm-rich-item-renderer style="display:block"><a href="/@RealPerson">good</a></ytm-rich-item-renderer>',
    'www.facebook.com/': '<div role=feed><div aria-posinset=1 id=a><div role=article>Look at this <span>AI info</span></div></div><div aria-posinset=2 id=b><div role=article>I dislike AI info labels<div role=article aria-label="Comment by X"><span>AI info</span></div></div></div></div>',
    'www.instagram.com/': '<article id=a><span>AI info</span><p>pic</p></article><article id=b>sunset #travel</article><article id=c>wow #AIart</article>',
    'x.com/': '<article id=a data-testid=tweet><div data-testid=User-Name><a href="/grok">Grok</a></div>hi</article><article id=b data-testid=tweet><div data-testid=User-Name><a href="/jan">Jan</a></div>Grok is made with AI</article>',
    'www.reddit.com/': '<shreddit-post id=a><p>new #midjourney</p></shreddit-post><shreddit-post id=b><p>my dog</p></shreddit-post><script>for(const e of document.querySelectorAll("shreddit-post"))e.attachShadow({mode:"open"}).innerHTML="<div style=height:150px><slot></slot></div>"</script>',
    'www.linkedin.com/feed/': '<div id=a data-id="urn:li:activity:1"><span aria-label="Made with AI"></span>post</div><div id=b data-id="urn:li:activity:2">Ordinary post</div>',
    'www.google.com/search': '<div id=rcnt><div id=center_col><div id=aio><div><div role=heading>AI-overzicht</div><p>made up</p></div></div><div id=rso><div id=r1><a href="https://a.example"><h3>AI Overview</h3></a></div><div id=r2><h2>AI Overview</h2><a href="https://b.example"><h3>Result</h3></a></div></div></div></div>',
}
# Search engines. The names are those of the real websites, see src/sites/search/rules.js.
RESULT = '<li id=r1><h2><a href="https://a.example">Copilot, AI Summary and Search Assist explained</a></h2></li>'
P['www.bing.com/search'] = (
    f'<ol id=b_results><li class="b_ans b_top" id=ai><div id=copans_container>made up</div></li><li class=b_ans id=sum>12 x 12 = 144</li>{RESULT}</ol>'
)
P['duckduckgo.com/'] = f'<ol><li id=ai><div><div data-testid=duckassist-answer-content>made up</div></div></li>{RESULT}</ol>'
P['search.brave.com/search'] = f'<main><div id=llm-snippet><p id=ai>made up</p></div>{RESULT}</main>'
P['search.yahoo.com/search'] = (
    f'<div id=web><ol><li id=ai><div class=genAiDD>made up</div></li>{RESULT}<li><div id=asked><b>Why?</b><div class=summary-container id=ai2><p class=ai-summary>AI</p>made up</div></div></li></ol></div>'
)
P['www.ecosia.org/search'] = (
    f'<section><article data-test-id=ai-overview><div class=ai-overview__card id=ai>made up</div></article>{RESULT}</section>'
)
P['news.example/ai'] = '<nav>ChatGPT</nav><article><h1>Ten facts</h1><p>This article was generated with the help of ChatGPT.</p></article>'
P['news.example/human'] = (
    '<article><h1>AI and me</h1><p>I wrote every word.</p><blockquote>As an AI language model, I cannot do that.</blockquote></article><section class=comments>This post was written by AI!</section><footer>Built with an AI website builder</footer>'
)
WATCH = '''<title>w</title><div id=movie_player><video class=html5-main-video src="/clip.webm" width=640 height=360 loop></video></div>
<ytd-watch-metadata style="display:block"><div id=owner><a href="/@Narrator">Narrator</a></div></ytd-watch-metadata>'''
# YouTube's own label, as it was on the page of an AI music video on 25 December 2026
AI_LABEL = '''<span class="ytAttributedStringHost ytListItemViewModelTrailingLabel ytListItemViewModelTrailing"><span class="ytAttributedStringLinkInheritColor">
<a class="ytAttributedStringLink" role="button" tabindex="0">Made with AI<span class="ytAttributedStringInlineBlockMod"><span class="ytIconWrapperHost" role="img" aria-label="" aria-hidden="true"></span></span></a></span></span>'''
LIST = '# header\n@SlopFarm\n' + ''.join(f'@filler{i}\n' for i in range(150))
LIST_IDS = ID + '\n'
# A search for pictures, as on 26 December 2026. The third picture has only a link to its larger version.
P['www.google.com/imagesearch'] = (
    '<div id=rcnt><div id=center_col>'
    + ''.join(
        f'<div id={i} {a} style="width:200px;height:150px"><h3>castle</h3>{b}</div>'
        for i, a, b in (
            ('ai', 'data-lpage="https://www.midjourney.com/jobs/1"', ''),
            ('human', 'data-lpage="https://en.wikipedia.org/wiki/Castle"', ''),
            ('about', 'data-lpage="https://news.example/midjourney.com-review"', ''),
        )
    )
    + '</div></div>'
)
bing = lambda i, page, picture: (
    f"""<li><div class=iuscp id={i} style="position:absolute;top:0;width:200px;height:150px"><div class=imgpt><a class=iusc m='{{"purl":"{page}"}}' href="/images/search?view=detailV2&mediaurl={picture}">castle</a></div></div></li>"""
)
P['www.bing.com/images/search'] = (
    '<ul class=dgControl_list>'
    + bing('ai', 'https://civitai.com/images/1', 'https://image.example/1.jpg')
    + bing('ai2', 'https://a.example', 'https://assets.promptbase.com/1.webp')
    + bing('human', 'https://a.example', 'https://a.example/1.jpg')
    + '</ul>'
)
# Web shops. "say" is the sentence below the summary; around it is what must stay.
SUMMARY = 'Customers find the fryer easy to clean and quick. Many mention its size, and some disagree about the noise it makes.'
shop = lambda say: (
    f"""<main><h1 id=productTitle>Air fryer</h1><div id=price>€ 99</div>
<div id=medley><h2>Customer reviews</h2><div data-hook=rating-out-of-text>4.5 out of 5</div>
<div id=wrap><div id=summary><h3>Customers say</h3><p id=ai>{SUMMARY}</p><span id=says>{say}</span></div><div id=topics><button>Quality</button></div></div>
<div><h3>Reviews with images</h3><img width=200 height=100></div>
<div data-hook=review id=human>The reviews here look AI-generated, but I wrote this customer review myself after a month of use.</div></div></main>"""
)
P['www.amazon.com/dp/1'] = shop('AI Generated from the text of customer reviews')
P['www.amazon.de/dp/1'] = shop('KI-generiert aus dem Text von Kundenrezensionen')
P['www.amazon.nl/dp/1'] = shop('Door AI gegenereerd uit de tekst van klantbeoordelingen')  # we have not seen the real sentence
P['www.amazon.com/dp/2'] = shop('').replace(f'<p id=ai>{SUMMARY}</p>', '').replace('<h3>Customers say</h3>', '')  # no summary
P[
    'www.ebay.com/itm/1'
] = f"""<main><h1 class=x-item-title>Lamp</h1><div class=x-price-primary>$ 9</div><div id=wrap><h2>Item highlights</h2><p id=ai>{SUMMARY}</p>
<span>Generated with eBay.ai</span></div><div id=human><h2>Description from the seller</h2><p>I made this lamp by hand.</p></div></main>"""
KNOWN = re.search(r'`(.*?)`', open('src/sites/music/known-artists.js', encoding='utf8').read(), re.S)[1].split()
# Music. The first artist is on the list of loved.music, the second in the list that comes with Zeef, the third is a person.
AI_ARTIST, SAYS_SO, PERSON = '0aAbBcCdDeEfFgGhHiIjJk', next(k[8:] for k in KNOWN if k.startswith('spotify:')), '1zZyYxXwWvVuUtTsSrRqQp'
song = lambda i, a: (
    f'<div role=row id={i} style="height:56px"><div data-testid=tracklist-row><a href="/track/1">Song</a> <a href="/artist/{a}">Name</a></div></div>'
)
P['open.spotify.com/playlist/1'] = (
    '<nav><div role=row id=library><a href="/artist/'
    + AI_ARTIST
    + '">In my library</a></div></nav><main><div role=grid><div role=row id=head>Title</div>'
    + song('ai', AI_ARTIST)
    + song('ai2', SAYS_SO)
    + song('human', PERSON)
    + '</div><h2 id=title><a href="/artist/'
    + AI_ARTIST
    + '/related">Fans also like</a></h2><div data-encore-id=card id=card style="width:180px;height:220px"><a href="/artist/'
    + AI_ARTIST
    + '">Name</a></div></main>'
    + '<aside data-testid=now-playing-widget><a href="/artist/'
    + AI_ARTIST
    + '">The Prompts</a></aside>'
)
P['open.spotify.com/artist/' + AI_ARTIST] = '<main><h1>The Prompts</h1></main>'
P['music.youtube.com/search'] = '<base href="/">' + ''.join(
    f'<ytmusic-responsive-list-item-renderer id={i} style="display:block;height:60px"><a href="channel/{a}">Name</a></ytmusic-responsive-list-item-renderer>'
    for i, a in (('ai', ID), ('ai2', next(k for k in KNOWN if k.startswith('UC'))), ('human', 'UC' + 'z' * 22))
)
ARTISTS = f'artist,id\nThe Prompts,{AI_ARTIST}\n' + ''.join(f'Filler {i},{str(i).rjust(22, "x")}\n' for i in range(600))

# YouTube's home page with the layout of the real one: three videos in a row, and Shorts over the full width after the first row.
GRID = """<style>body{margin:0}ytd-rich-grid-renderer{display:block;--ytd-rich-grid-items-per-row:3;--ytd-rich-grid-item-margin:16px;--ytd-rich-grid-gutter-margin:24px}
#contents{display:flex;flex-wrap:wrap}ytd-rich-item-renderer{display:block;height:150px;margin:0 8px 40px;width:calc((100% - 48px)/3 - 16px - .01px);background:#ccd}
ytd-rich-item-renderer[is-in-first-column]{margin-left:32px}ytd-rich-section-renderer{display:block;width:100%}ytd-rich-shelf-renderer{display:block;margin:0 32px 40px;height:120px;background:#dcc}
ytd-continuation-item-renderer{display:block;width:100%;height:20px}ytd-rich-shelf-renderer ytd-rich-item-renderer{width:90px;height:90px;margin:0;display:inline-block}</style>"""


def grid(channels, shorts):
    """A home page. "bad" is a channel on the list."""
    video = lambda i, bad, first: (
        f'<ytd-rich-item-renderer id=v{i}{" is-in-first-column" if first else ""}><a href="/watch?v=video{i:06}">v{i}</a><a href="/@{"SlopFarm" if bad else "RealPerson"}">x</a></ytd-rich-item-renderer>'
    )
    videos = [video(i, c == 'bad', i % 3 == 0) for i, c in enumerate(channels)]
    shelf = '<ytd-rich-section-renderer id=shelf><ytd-rich-shelf-renderer>Shorts' + ''.join(
        video(100 + i, c == 'bad', False) for i, c in enumerate(shorts)
    )
    shelf += '</ytd-rich-shelf-renderer></ytd-rich-section-renderer>'
    inside = ''.join(videos[:3]) + shelf + ''.join(videos[3:]) + '<ytd-continuation-item-renderer id=end></ytd-continuation-item-renderer>'
    return f'{GRID}<ytd-rich-grid-renderer><div id=contents>{inside}</div></ytd-rich-grid-renderer>'


P['www.youtube.com/grid'] = grid(['ok', 'bad', 'bad', 'ok', 'ok', 'ok', 'bad', 'ok', 'ok'], ['ok', 'bad'])
P['www.youtube.com/grid2'] = grid(['ok', 'bad', 'ok', 'ok', 'ok', 'ok'], ['bad', 'bad'])
