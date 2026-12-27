#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.63.0", "pillow==13.0.0"]
# ///
"""
Take the screenshots of the README and of the website from a running application filled by ``seed_demo``.

    pnpm saas backend shell                      # then: ./manage.py seed_demo --password <password>
    uvx playwright@1.63.0 install chromium
    DEMO_PASSWORD=<password> uv run scripts/screenshots/capture.py --url http://localhost:3000

Add ``--website-url http://localhost:4321`` to capture the website too (``pnpm nx run website:start``).
"""

import argparse
import base64
import hashlib
import hmac
import io
import os
import re
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

OUTPUT = Path(__file__).resolve().parents[2] / ".github/images/screenshots"
EMAIL = "claire.moreau@atelier-lumen.example"
# The operator account of seed_demo.py, and the secret of its two-factor authentication
OPERATOR = "alex.martin@equipe.example"
OPERATOR_OTP_SECRET = base64.b32encode(b"demonstration-only--").decode()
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
# The English website shows these ones in English
TRANSLATED = ["dashboard", "members", "roles", "security", "activity", "backups", "developers"]
CONSOLE = {
    "console": ("admin", FULL),
    "console-organizations": ("admin/organizations", (296, 80, 1136, 710)),
    "console-messages": ("admin/messages", (296, 80, 1136, 710)),
}
WEBSITE = {"website": "", "website-pricing": "tarifs"}


def save(page, name, output, part):
    page.mouse.move(0, 0)
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1200)  # end of the animations
    picture = Image.open(io.BytesIO(page.screenshot(clip=dict(zip(("x", "y", "width", "height"), part, strict=True))))).convert("RGB")
    picture.save(output / f"{name}.webp", quality=88, method=6)
    print(f"{name}.webp")


def one_time_code(secret):
    """The code that an authenticator application shows (RFC 6238)."""
    digest = hmac.digest(base64.b32decode(secret), int(time.time() // 30).to_bytes(8), hashlib.sha1)
    offset = digest[-1] & 15
    return f"{(int.from_bytes(digest[offset:offset + 4]) & 0x7FFFFFFF) % 10**6:06}"


def sign_in(page, base, email, otp_secret=None):
    page.goto(f"{base}/auth/login")
    page.fill("input[name=email]", email)
    page.fill("input[name=password]", os.environ["DEMO_PASSWORD"])
    page.click("button[type=submit]")
    if otp_secret:
        page.wait_for_url("**/auth/validate-otp**")
        page.fill("input[name=token]", one_time_code(otp_secret))
        page.click("button[type=submit]")
    page.wait_for_url(lambda url: "/auth/" not in url)
    page.wait_for_load_state("networkidle")


def capture_organization(page, url, locale, output, pages):
    base = f"{url}/{locale}"
    page.goto(base)
    link = page.locator('a[href*="/tenant/settings/"]').first.get_attribute("href", timeout=15_000)
    tenant = re.search(rf"/{locale}/([^/]+)/tenant/", link).group(1)
    for name, (path, theme, part) in pages.items():
        page.set_viewport_size({"width": 1440, "height": part[1] + part[3]})
        page.goto(f"{base}/{path}" if name in PERSONAL else f"{base}/{tenant}/{path}")
        page.evaluate(
            """theme => Object.keys(localStorage).filter(key => /theme/i.test(key))
                 .forEach(key => localStorage.setItem(key, theme))""",
            theme,
        )
        page.reload()
        save(page, name, output, part)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", default="http://localhost:3000")
    parser.add_argument("--website-url", help="Capture the website too, from this address")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--browser-arg", action="append", default=[], help="Argument for Chromium")
    parser.add_argument("--ignore-https-errors", action="store_true", help="For a local certificate")
    options = parser.parse_args()
    (options.output / "en").mkdir(parents=True, exist_ok=True)
    url = options.url.rstrip("/")

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=options.browser_arg)

        def new_page():
            context = browser.new_context(
                locale="fr",
                viewport={"width": 1440, "height": 900},
                device_scale_factor=1.5,
                reduced_motion="reduce",
                ignore_https_errors=options.ignore_https_errors,
            )
            page = context.new_page()
            page.on("pageerror", lambda error: print("page error:", error))
            return page

        if options.website_url:
            page = new_page()
            for name, path in WEBSITE.items():
                page.goto(f"{options.website_url.rstrip('/')}/{path}")
                save(page, name, options.output, (0, 0, 1440, 900))

        page = new_page()
        page.goto(f"{url}/fr/auth/login")
        page.wait_for_selector("input[name=email]")
        save(page, "login", options.output, (56, 20, 1328, 830))
        sign_in(page, f"{url}/fr", EMAIL)
        capture_organization(page, url, "fr", options.output, PAGES)
        capture_organization(page, url, "en", options.output / "en", {name: PAGES[name] for name in TRANSLATED})

        page = new_page()
        sign_in(page, f"{url}/fr", OPERATOR, OPERATOR_OTP_SECRET)
        for name, (path, part) in CONSOLE.items():
            page.set_viewport_size({"width": 1440, "height": part[1] + part[3]})
            page.goto(f"{url}/fr/{path}")
            save(page, name, options.output, part)
        browser.close()


if __name__ == "__main__":
    main()
