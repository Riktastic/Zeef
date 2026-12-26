"""Small copies of the page structures Zeef works on. They contain no text from the real sites."""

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
