"""Runs the browser tests and gives a summary: npm run test:browser

python3 test/browser/run.py                 everything that this computer can run
python3 test/browser/run.py feeds pictures  only these
"""

import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
CLIPS = all(os.environ.get(name) for name in ('CLIP_AI', 'CLIP_HUMAN'))
# name, can it run here?, what is missing otherwise
TESTS = [
    ('feeds', True, ''),
    ('lists', True, ''),
    ('database', True, ''),
    ('stats', True, ''),
    ('share', True, ''),
    ('privacy', True, ''),
    ('settings', True, ''),
    ('report', True, ''),
    ('failures', True, ''),
    ('pictures', True, ''),
    ('text', True, ''),
    ('website', True, ''),
    ('voice', CLIPS, 'CLIP_AI and CLIP_HUMAN (a video with an AI voice and one with a person)'),
    ('firefox', bool(os.environ.get('GECKODRIVER')), 'GECKODRIVER (the path to geckodriver)'),
    ('voice_firefox', CLIPS and bool(os.environ.get('GECKODRIVER')), 'GECKODRIVER, CLIP_AI, CLIP_HUMAN and a sound device'),
]
wanted, bad = sys.argv[1:], []


def build(*flags):
    subprocess.run(['node', os.path.join(HERE, '../../scripts/build.mjs'), *flags], check=True, stdout=subprocess.DEVNULL)


# The small edition first, so that the complete one is in dist/ for all other tests.
if not wanted or 'without_voice' in wanted:
    print('\n== without_voice', flush=True)
    build('--without-voice')
    if subprocess.run([sys.executable, os.path.join(HERE, 'test_without_voice.py')]).returncode:
        bad.append('without_voice')
build()
for name, possible, missing in TESTS:
    if wanted and name not in wanted:
        continue
    if not possible:
        print(f'\n== {name}: skipped, needs {missing}')
        continue
    print(f'\n== {name}', flush=True)
    start = time.time()
    if subprocess.run([sys.executable, os.path.join(HERE, f'test_{name}.py')]).returncode:
        bad.append(name)
    print(f'   {time.time() - start:.0f} seconds')
print('\nFailed: ' + ', '.join(bad) if bad else '\nAll browser tests passed.')
sys.exit(1 if bad else 0)
