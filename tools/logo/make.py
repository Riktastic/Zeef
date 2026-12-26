"""Makes the logo: python3 tools/logo/make.py (needs rsvg-convert).

A round kitchen sieve seen from above, with an AI sparkle caught in it. Small sizes have less mesh and a bigger sparkle,
because thin lines turn into a grey spot there. Writes src/assets/icon*.png and store/logo.svg.
"""

import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BLUE, YELLOW, WHITE, MESH = '#1b4f9c', '#f2b233', '#ffffff', '#8fb0e3'


def sparkle(x, y, r, waist):
    """A star with four points. "waist" is how thick the middle is: 0 is thin, 0.5 is almost a square."""
    tips = [(x, y - r), (x + r, y), (x, y + r), (x - r, y)]
    path = f'M{x} {y - r}'
    for (ax, ay), (bx, by) in zip(tips, tips[1:] + tips[:1], strict=True):
        near = [f'{px + (x - px) * (1 - waist):.1f} {py + (y - py) * (1 - waist):.1f}' for px, py in ((ax, ay), (bx, by))]
        path += f'C{near[0]} {near[1]} {bx} {by}'
    return path + 'Z'


def logo(lines, gap, thin, rim, radius, star, waist, edge, handle, hole):
    """The numbers belong to a picture of 512 by 512."""
    c = 218
    d = radius * 0.7071
    mesh = ''.join(f'M{c + (k - (lines - 1) / 2) * gap} 0V512M0 {c + (k - (lines - 1) / 2) * gap}H512' for k in range(lines))
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="112" fill="{BLUE}"/>
<g stroke="{WHITE}" stroke-linecap="round"><path d="M{c + d} {c + d}L424 424" stroke-width="{handle}"/><path d="M{c - d} {c - d}L84 84" stroke-width="{handle * 0.62}"/></g>
<circle cx="420" cy="420" r="{hole}" fill="{BLUE}"/>
<clipPath id="in"><circle cx="{c}" cy="{c}" r="{radius}"/></clipPath>
<circle cx="{c}" cy="{c}" r="{radius}" fill="{BLUE}"/>
<path clip-path="url(#in)" d="{mesh}" stroke="{MESH}" stroke-width="{thin}"/>
<circle cx="{c}" cy="{c}" r="{radius}" fill="none" stroke="{WHITE}" stroke-width="{rim}"/>
<path d="{sparkle(c, c, star, waist)}" fill="{BLUE}" stroke="{BLUE}" stroke-width="{edge}" stroke-linejoin="round"/>
<path d="{sparkle(c, c, star, waist)}" fill="{YELLOW}"/>
</svg>
"""


LARGE = logo(6, 41, 10, 32, 144, 108, 0.24, 18, 60, 12)
SMALL = logo(4, 58, 14, 38, 150, 114, 0.3, 20, 68, 0)
TINY = logo(0, 0, 0, 46, 158, 122, 0.36, 0, 84, 0)

if __name__ == '__main__':
    (ROOT / 'store/logo.svg').write_text(LARGE, encoding='utf8')
    for size, svg in ((128, LARGE), (48, SMALL), (32, SMALL), (16, TINY)):
        out = ROOT / f'src/assets/icon{size}.png'
        subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size), '-o', out], input=svg.encode(), check=True)
