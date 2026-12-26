"""Makes src/sites/music/known-artists.js from the list of Soul Over AI (CC BY 4.0).

git clone https://github.com/xoundbyte/soul-over-ai
python3 tools/music/from_soul_over_ai.py soul-over-ai > src/sites/music/known-artists.js

The project stopped in March 2026, so the result is part of Zeef and isn't downloaded. We only take artists who say
themselves that they use AI ("disclosure"). The others on that list are suspicions, and Zeef only hides what is certain.
"""

import json
import re
import sys
from pathlib import Path

# Said so in public, although the list doesn't have it yet: "a synthetic music project", on Spotify since July 2025.
SAID_SO = {'the-velvet-sundown'}
keys = set()
for file in Path(sys.argv[1], 'src').glob('*.json'):
    artist = json.loads(file.read_text(encoding='utf8'))
    if artist['removed'] or (artist['disclosure'] == 'none' and artist['id'] not in SAID_SO):
        continue
    if re.fullmatch(r'UC[\w-]{22}', artist['youtube'] or ''):
        keys.add(artist['youtube'])
    if re.fullmatch(r'[A-Za-z0-9]{22}', artist['spotify'] or ''):
        keys.add('spotify:' + artist['spotify'])
print('/* Zeef - artists who say themselves that they use AI. Made by tools/music/from_soul_over_ai.py, do not edit.')
print(' * Source: Soul Over AI, https://github.com/xoundbyte/soul-over-ai (CC BY 4.0), version of 11 March 2026, a selection. */')
print('globalThis.Zeef = Object.assign(globalThis.Zeef || {}, {\n  knownArtists: `')
print('\n'.join(sorted(keys)))
print('`\n    .trim()\n    .split(/\\s+/)\n});')
