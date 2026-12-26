#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.63.0", "pillow==13.0.0"]
# ///
"""
Take the screenshots of the README from a running application filled by the ``seed_demo`` command.

    pnpm saas backend shell                      # then: ./manage.py seed_demo --password <password>
    uvx playwright@1.63.0 install chromium
    DEMO_PASSWORD=<password> uv run scripts/screenshots/capture.py --url http://localhost:3000
"""

import argparse
import io
import os
import re
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

OUTPUT = Path(__file__).resolve().parents[2] / ".github/images/screenshots"
EMAIL = "claire.moreau@atelier-lumen.example"
SETTINGS = "tenant/settings/"
# Part of a 1440 px wide page to keep: x, y, width, height. The menu would make the text of a small picture unreadable.
FULL = (0, 0, 1440, 1115)
CONTENT = (320, 190, 1088, 680)
# file name: (path, theme, part)
PAGES = {
    "dashboard": ("", "light", FULL),
    "dashboard-dark": ("", "dark", FULL),
    "profile": ("profile", "light", (320, 80, 1088, 680)),
    "backups": (SETTINGS + "backup", "light", CONTENT),
    "members": (SETTINGS + "members", "light", CONTENT),
    "roles": (SETTINGS + "roles", "light", CONTENT),
    "security": (SETTINGS + "security", "light", CONTENT),
    "activity": (SETTINGS + "activity-logs", "light", CONTENT),
    "developers": (SETTINGS + "developers", "light", CONTENT),
}
# Pages that belong to the user, not to the organization
PERSONAL = {"profile"}


def save(page, name, output, part):
    page.mouse.move(0, 0)
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1200)  # end of the animations
    picture = Image.open(io.BytesIO(page.screenshot(clip=dict(zip(("x", "y", "width", "height"), part, strict=True))))).convert("RGB")
    picture.save(output / f"{name}.webp", quality=88, method=6)
    print(f"{name}.webp")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", default="http://localhost:3000")
    parser.add_argument("--locale", default="fr")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--page", action="append", default=[], help="Extra page to capture, relative to the organization")
    parser.add_argument("--browser-arg", action="append", default=[], help="Argument for Chromium")
    parser.add_argument("--ignore-https-errors", action="store_true", help="For a local certificate")
    options = parser.parse_args()
    options.output.mkdir(parents=True, exist_ok=True)
    base = f"{options.url.rstrip('/')}/{options.locale}"

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=options.browser_arg)
        context = browser.new_context(
            locale=options.locale,
            viewport={"width": 1440, "height": 900},
            device_scale_factor=1.5,
            reduced_motion="reduce",
            ignore_https_errors=options.ignore_https_errors,
        )
        page = context.new_page()
        page.on("pageerror", lambda error: print("page error:", error))

        page.goto(f"{base}/auth/login")
        page.wait_for_selector("input[name=email]")
        save(page, "login", options.output, (56, 20, 1328, 830))
        page.fill("input[name=email]", EMAIL)
        page.fill("input[name=password]", os.environ["DEMO_PASSWORD"])
        page.click("button[type=submit]")
        page.wait_for_url(lambda url: "/auth/" not in url)
        page.wait_for_load_state("networkidle")

        link = page.locator('a[href*="/tenant/settings/"]').first.get_attribute("href")
        tenant = re.search(rf"/{options.locale}/([^/]+)/tenant/", link).group(1)

        pages = PAGES | {path.strip("/").replace("/", "-"): (path, "light", FULL) for path in options.page}
        for name, (path, theme, part) in pages.items():
            page.set_viewport_size({"width": 1440, "height": part[1] + part[3]})
            page.goto(f"{base}/{path}" if name in PERSONAL else f"{base}/{tenant}/{path}")
            page.evaluate(
                """theme => Object.keys(localStorage).filter(key => /theme/i.test(key))
                     .forEach(key => localStorage.setItem(key, theme))""",
                theme,
            )
            page.reload()
            save(page, name, options.output, part)
        browser.close()


if __name__ == "__main__":
    main()
