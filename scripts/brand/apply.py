#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.69.1", "cairosvg==2.9.1", "pillow==13.0.0"]
# ///
"""
Applies a brand to the whole repository: name, logos, icons and colour.

brand.json holds the current brand. Start a new product from this codebase with:

    uv run scripts/brand/apply.py --name "Acme Billing" --slug acme-billing \\
        --repository acme/acme-billing --color "#7a3e9d"

Without arguments, only the images and colours are generated again from brand.json.
LICENSE and NOTICE.md are never changed: they carry the copyright notices that the licence requires to keep.
"""

import argparse
import colorsys
import io
import json
import re
import subprocess
from pathlib import Path

import cairosvg
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BRAND_FILE = ROOT / "brand.json"
WEBAPP = ROOT / "packages/webapp"
DOCS = ROOT / "packages/internal/docs"
EMAILS = ROOT / "packages/webapp-libs/webapp-emails"
WEBSITE = ROOT / "packages/website"
FONT = WEBAPP / "src/assets/fonts/Inter-SemiBold.woff"
# The history of the project and the legal notices keep the names they were written with
UNTOUCHED = {"LICENSE", "NOTICE.md", "CHANGELOG.md"}

# An open ring with a node in its opening, on a 100 x 100 canvas
# Filled shapes only: the web app recolours the "fill" of its icons
MARK = (
    '<path d="M52.9 7.6A42.5 42.5 0 1 0 92.4 47.1A7.5 7.5 0 0 0 77.4 48.1A27.5 27.5 0 1 1 51.9 22.6'
    'A7.5 7.5 0 0 0 52.9 7.6Z" fill="{color}"/><circle cx="78" cy="22" r="11" fill="{color}"/>'
)


# --- Colours -----------------------------------------------------------------


def to_rgb(color):
    return tuple(int(color[i : i + 2], 16) / 255 for i in (1, 3, 5))


def contrast_with_white(color):
    linear = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in to_rgb(color)]
    return 1.05 / (0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] + 0.05)


def css_hsl(color):
    hue, lightness, saturation = colorsys.rgb_to_hls(*to_rgb(color))
    return f"{hue * 360:.0f} {saturation * 100:.0f}% {lightness * 100:.0f}%"


def on_dark(color):
    """The same hue, light enough for a dark background."""
    hue, _, saturation = colorsys.rgb_to_hls(*to_rgb(color))
    return "#" + "".join(f"{round(c * 255):02x}" for c in colorsys.hls_to_rgb(hue, 0.66, min(saturation, 0.55)))


def darker(color):
    return "#" + "".join(f"{round(c * 255 * 0.78):02x}" for c in to_rgb(color))


def substitute(path, *replacements):
    text = path.read_text()
    for pattern, value in replacements:
        text, count = re.subn(pattern, lambda match, v=value: match[1] + v, text)
        if not count:
            raise SystemExit(f"{path.relative_to(ROOT)}: nothing matches {pattern}")
    path.write_text(text)


def apply_colors(color):
    dark = on_dark(color)
    text = (WEBAPP / "src/styles.css").read_text()
    light_part, dark_part = text.split("  .dark {", 1)

    def themed(part, primary, foreground):
        for name, value in (("primary", primary), ("primary-foreground", foreground), ("ring", primary)):
            part = re.sub(rf"(--{name}: )[^;]+", lambda match, v=value: match[1] + v, part)
        return part

    (WEBAPP / "src/styles.css").write_text(
        themed(light_part, css_hsl(color), "0 0% 100%")
        + "  .dark {"
        + themed(dark_part, css_hsl(dark), "0 0% 7%")
    )
    substitute(WEBSITE / "src/styles/brand.css", (r"(--brand: )#[0-9a-fA-F]{6}", color))
    substitute(WEBAPP / "index.html", (r'(rel="mask-icon"[^>]*color=")[^"]*', color))
    substitute(WEBAPP / "public/manifest.json", (r'("theme_color": ")[^"]*', color))
    substitute(EMAILS / "src/theme/emailTheme.ts",
        (r"(\n  primary: ')#[0-9a-fA-F]{6}", color),
        (r"(\n  primaryHover: ')#[0-9a-fA-F]{6}", darker(color)),
    )
    substitute(
        DOCS / "src/css/custom.css",
        (r"(--os-brand-primary: )#[0-9a-fA-F]{6}(?=;\n  --os-brand-primary-light: #\w+;\n  --os-brand-primary-dark)", color),
    )


# --- Images ------------------------------------------------------------------


def wordmark(name, size=52, baseline=68):
    """The name as an outline, so that it renders the same without the font."""
    font = TTFont(FONT)
    glyphs, cmap, scale = font.getGlyphSet(), font.getBestCmap(), size / font["head"].unitsPerEm
    path, bounds, x = SVGPathPen(glyphs, lambda value: f"{value:.2f}".rstrip("0").rstrip(".")), BoundsPen(glyphs), 0
    for character in name:
        if ord(character) not in cmap:
            raise SystemExit(f"The font has no {character!r}")
        glyph = glyphs[cmap[ord(character)]]
        glyph.draw(TransformPen(path, Transform(scale, 0, 0, -scale, x, baseline)))
        glyph.draw(TransformPen(bounds, Transform(scale, 0, 0, -scale, x, baseline)))
        x += glyph.width * scale - size * 0.015
    return path.getCommands(), bounds.bounds[2]


def svg(width, body, height=100):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:g} {height}" fill="none">{body}</svg>\n'


def logo(name, mark_color, text_color):
    path, width = wordmark(name)
    body = MARK.format(color=mark_color) + f'<path transform="translate(112)" d="{path}" fill="{text_color}"/>'
    return svg(round(width + 118), body)


def tile(color, radius):
    """The mark in white on the brand colour, for app icons."""
    mark = f'<g transform="translate(16 16) scale(.68)">{MARK.format(color="#fff")}</g>'
    return svg(100, f'<rect width="100" height="100" rx="{radius}" fill="{color}"/>{mark}')


def social_card(name, color):
    """The picture shown when somebody shares a link to the website."""
    path, width = wordmark(name)
    scale = min(9.6 / 1.12, 1000 / (width + 112))
    return svg(
        1200,
        f'<rect width="1200" height="630" fill="{color}"/>'
        f'<g transform="translate(100 {315 - 50 * scale:.0f}) scale({scale:.3f})">{MARK.format(color="#fff")}'
        f'<path transform="translate(112)" d="{path}" fill="#fff"/></g>',
        height=630,
    )


def png(source, path, width, height=None):
    path.write_bytes(cairosvg.svg2png(source.encode(), output_width=width, output_height=height))


def ico(source, path):
    image = Image.open(io.BytesIO(cairosvg.svg2png(source.encode(), output_width=256)))
    image.save(path, sizes=[(16, 16), (32, 32), (48, 48)])


def apply_images(name, color):
    icons, public = WEBAPP / "src/images/icons", WEBAPP / "public/icons"
    # The web app sets the colour of these two from its theme
    (icons / "logo.svg").write_text(logo(name, "currentColor", "currentColor"))
    (icons / "signet.svg").write_text(svg(100, MARK.format(color="currentColor")))
    (icons / "headerLogo.svg").write_text(logo(name, color, "#171717"))
    (icons / "headerLogoDark.svg").write_text(logo(name, on_dark(color), "#ffffff"))
    (public / "safari-pinned-tab.svg").write_text(svg(100, MARK.format(color="#000")))
    (DOCS / "static/img/logo.svg").write_text(svg(100, MARK.format(color=color)))
    (DOCS / "static/img/logoDark.svg").write_text(svg(100, MARK.format(color=on_dark(color))))

    rounded, square = tile(color, 22), tile(color, 0)
    for size in (16, 32):
        png(rounded, public / f"favicon-{size}x{size}.png", size)
    for size in (192, 512):
        png(square, public / f"android-chrome-{size}x{size}.png", size)
    png(square, public / "apple-touch-icon.png", 180)
    png(square, public / "mstile-150x150.png", 270)
    png(square, WEBAPP / "src/images/favicon.png", 512)
    png(rounded, DOCS / "static/img/favicon.png", 32)
    for path in (public, WEBAPP / "src", ROOT / "packages/internal/status-dashboard/src"):
        ico(rounded, path / "favicon.ico")

    png(logo(name, color, "#171717"), WEBAPP / "public/email-assets/logo.png", 640)
    png(social_card(name, color), WEBSITE / "src/assets/social.png", 1200, 630)
    for theme, mark, text in (("light", color, "#171717"), ("dark", on_dark(color), "#ffffff")):
        png(logo(name, mark, text), ROOT / f".github/images/logo-{theme}.png", 720)


# --- Name --------------------------------------------------------------------


def apply_names(old, new):
    replacements = [
        (old["repository"], new["repository"]),
        (old["name"], new["name"]),
        (old["name"].replace(" ", "-") + "-Webhooks", re.sub(r"[^A-Za-z0-9]+", "-", new["name"]) + "-Webhooks"),
        (old["slug"], new["slug"]),
    ]
    tracked = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    for name in filter(None, tracked.split("\0")):
        path = ROOT / name
        if name in UNTOUCHED or path == BRAND_FILE or not path.is_file() or path.is_symlink():
            continue
        try:
            text = path.read_bytes().decode()
        except UnicodeDecodeError:
            continue
        changed = text
        for before, after in replacements:
            changed = changed.replace(before, after)
        if changed != text:
            path.write_bytes(changed.encode())
    for name in filter(None, tracked.split("\0")):
        target = name.replace(old["slug"], new["slug"])
        if target != name and (ROOT / name).exists():
            (ROOT / target).parent.mkdir(parents=True, exist_ok=True)
            (ROOT / name).rename(ROOT / target)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--name", help="Name shown to users")
    parser.add_argument("--slug", help="Technical name: lowercase letters, digits and hyphens")
    parser.add_argument("--repository", help="GitHub repository, as owner/name")
    parser.add_argument("--color", help="Main colour, as #rrggbb. Must be readable under white text")
    options = {key: value for key, value in vars(parser.parse_args()).items() if value}

    old = json.loads(BRAND_FILE.read_text())
    new = {**old, **options}
    if not re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+)*", new["slug"]):
        parser.error("--slug: use lowercase letters, digits and single hyphens")
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", new["repository"]):
        parser.error("--repository: use owner/name")
    # The name goes into source code, JSON and HTML as it is
    if not re.fullmatch(r"[\w][\w .-]{1,38}", new["name"]):
        parser.error("--name: use 2 to 39 letters, digits, spaces, dots or hyphens")
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", new["color"]):
        parser.error("--color: use #rrggbb")
    if contrast_with_white(new["color"]) < 4.5:
        parser.error("--color: too light, white text on it would be hard to read (WCAG AA needs a contrast of 4.5)")

    # Drawn first: a character missing from the font stops here, before any change
    wordmark(new["name"])
    if new != old:
        apply_names(old, new)
    apply_colors(new["color"])
    apply_images(new["name"], new["color"])
    BRAND_FILE.write_text(json.dumps(new, indent=2, ensure_ascii=False) + "\n")
    print(f"Brand applied: {new['name']} ({new['slug']}, {new['color']})")


if __name__ == "__main__":
    main()
