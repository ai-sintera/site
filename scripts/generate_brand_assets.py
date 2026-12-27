# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "brotli==1.2.1",
#   "fonttools==4.69.1",
# ]
# ///
"""Generate portable SVG brand assets from canonical marks and local fonts."""

from __future__ import annotations

import math
from pathlib import Path
import xml.etree.ElementTree as ET

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "public" / "brand"
SPACE_GROTESK = (
    ROOT
    / "node_modules"
    / "@fontsource-variable"
    / "space-grotesk"
    / "files"
    / "space-grotesk-latin-wght-normal.woff2"
)
SVG_NAMESPACE = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NAMESPACE)


def number(value: float) -> str:
    """Format coordinates consistently for reproducible SVG output."""
    rounded = round(value, 3)
    if rounded == int(rounded):
        return str(int(rounded))
    return f"{rounded:.3f}".rstrip("0").rstrip(".")


def outlined_text(
    text: str,
    *,
    x: float,
    baseline: float,
    size: float,
    color: str,
    weight: int,
    tracking: float = 0,
) -> tuple[float, str]:
    """Return advance width and SVG paths for text in Space Grotesk."""
    if not SPACE_GROTESK.is_file():
        raise FileNotFoundError(f"Run npm ci before asset generation: {SPACE_GROTESK}")
    with TTFont(SPACE_GROTESK) as font:
        units_per_em = font["head"].unitsPerEm
        scale = size / units_per_em
        glyphs = font.getGlyphSet(location={"wght": weight})
        cmap = font.getBestCmap()
        cursor = 0.0
        paths: list[str] = []
        for index, character in enumerate(text):
            glyph_name = cmap[ord(character)]
            glyph = glyphs[glyph_name]
            if character != " ":
                pen = SVGPathPen(glyphs)
                glyph.draw(pen)
                offset = x + cursor * scale
                paths.append(
                    f'    <path d="{pen.getCommands()}" fill="{color}" '
                    f'transform="translate({number(offset)} {number(baseline)}) '
                    f'scale({number(scale)} {number(-scale)})"/>'
                )
            cursor += glyph.width
            if index < len(text) - 1:
                cursor += tracking / scale
        return cursor * scale, "\n".join(paths)


def wordmark(color: str, theme: str) -> str:
    width, paths = outlined_text(
        "SINTERA", x=2, baseline=66, size=72, color=color, weight=700, tracking=3
    )
    view_width = math.ceil(width + 2)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {view_width} 80" role="img" aria-labelledby="title desc">
  <title id="title">Sintera</title>
  <desc id="desc">SINTERA wordmark in Space Grotesk Bold vector outlines, {theme} theme.</desc>
{paths}
</svg>
'''


def core_mark() -> str:
    source = ET.fromstring((BRAND / "core.svg").read_text(encoding="utf-8"))
    children = []
    for child in source:
        if child.tag.rsplit("}", 1)[-1] in {"title", "desc"}:
            continue
        child.tail = None
        children.append(ET.tostring(child, encoding="unicode"))
    return "\n    ".join(children)


def social_card() -> str:
    wordmark_width, wordmark_paths = outlined_text(
        "SINTERA",
        x=0,
        baseline=0,
        size=104,
        color="#F7F4EE",
        weight=700,
        tracking=4,
    )
    wordmark_paths = (
        f'  <g transform="translate({number((1024 - wordmark_width) / 2)} 820)">\n'
        f"{wordmark_paths}\n  </g>"
    )
    tagline = "EXECUTE. VERIFY. IMPROVE."
    tagline_width, tagline_paths = outlined_text(
        tagline,
        x=0,
        baseline=0,
        size=28,
        color="#8FA3BF",
        weight=500,
        tracking=2,
    )
    tagline_paths = (
        f'  <g transform="translate({number((1024 - tagline_width) / 2)} 900)">\n'
        f"{tagline_paths}\n  </g>"
    )
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-labelledby="title desc">
  <title id="title">Sintera — Execute. Verify. Improve.</title>
  <desc id="desc">The Sintera Core mark and wordmark on a dark field with the approved brand tagline.</desc>
  <rect width="1024" height="1024" fill="#0B1020"/>
  <circle cx="96" cy="96" r="6" fill="#FF6B4A"/>
  <circle cx="928" cy="96" r="6" fill="#32D6C8"/>
  <circle cx="96" cy="928" r="6" fill="#FFC857"/>
  <circle cx="928" cy="928" r="6" fill="#5C7CFA"/>
  <svg x="272" y="130" width="480" height="480" viewBox="0 0 128 128">
    {core_mark()}
  </svg>
{wordmark_paths}
{tagline_paths}
</svg>
'''


def favicon() -> str:
    return '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-labelledby="title">
  <title id="title">Sintera</title>
  <rect width="64" height="64" rx="14" fill="#0B1020"/>
  <g fill="#F7F4EE">
    <circle cx="12" cy="12" r="2.5"/>
    <circle cx="52" cy="13" r="2.5"/>
    <circle cx="12" cy="51" r="2.5"/>
    <circle cx="52" cy="51" r="2.5"/>
  </g>
  <path d="M45 15c-5-5-13-7-21-4-7 2-11 7-9 12 1 6 8 8 16 9 8 2 14 4 14 9 1 7-6 12-15 12-9 1-16-2-20-8" fill="none" stroke="#F7F4EE" stroke-width="6.5" stroke-linecap="round"/>
</svg>
'''


def main() -> None:
    assets = {
        "favicon.svg": favicon(),
        "wordmark-dark.svg": wordmark("#0B1020", "dark ink on light surfaces"),
        "wordmark-light.svg": wordmark("#F7F4EE", "light paper on dark surfaces"),
        "social-card.svg": social_card(),
    }
    for name, contents in assets.items():
        (BRAND / name).write_text(contents, encoding="utf-8")
        print(f"generated public/brand/{name}")


if __name__ == "__main__":
    main()
