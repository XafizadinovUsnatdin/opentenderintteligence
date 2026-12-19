from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from urllib.parse import urlparse

from bs4 import BeautifulSoup

try:
    from playwright.async_api import async_playwright
except ImportError:
    async_playwright = None


DEFAULT_OUTPUT_DIR = Path("audit_output")

TARGET_GROUPS = {
    "etender_uzex_deals": [
        "https://etender.uzex.uz/deals-list",
    ],
    "ebirja_contracts": [
        "https://xarid.ebirja.uz/uz/contracts/shop",
        "https://xarid.ebirja.uz/uz/contracts/national-shop",
        "https://xarid.ebirja.uz/uz/contracts/auction",
        "https://xarid.ebirja.uz/uz/contracts/local-auction",
        "https://xarid.ebirja.uz/uz/contracts/tender",
        "https://xarid.ebirja.uz/uz/contracts/selection",
        "https://xarid.ebirja.uz/uz/contracts/offer-requests",
    ],
    "new_cooperation_public": [
        "https://new.cooperation.uz/auction",
        "https://new.cooperation.uz/e-catalog?type=product",
        "https://new.cooperation.uz/e-catalog/10",
        "https://new.cooperation.uz/e-shop",
        "https://new.cooperation.uz/local-shop",
    ],
    "stat_new_cooperation_archive": [
        "https://stat-new.cooperation.uz/all-deals",
        "https://stat-new.cooperation.uz/all-deals?tab=auction",
        "https://stat-new.cooperation.uz/all-deals?tab=eshop",
        "https://stat-new.cooperation.uz/all-deals?tab=e-catalog",
    ],
    "xt_xarid_public": [
        "https://xt-xarid.uz/procedure/tender",
        "https://xt-xarid.uz/procedure/selection",
        "https://xt-xarid.uz/procedure/reduction",
        "https://xt-xarid.uz/procedure/local_reduction",
        "https://xt-xarid.uz/procedure/ad",
        "https://xt-xarid.uz/procedure/nad",
        "https://xt-xarid.uz/procedure/master_agreement",
        "https://xt-xarid.uz/procedure/request_proposals",
    ],
}

DEFAULT_TARGET_URLS = [
    *TARGET_GROUPS["etender_uzex_deals"],
    *TARGET_GROUPS["ebirja_contracts"],
    *TARGET_GROUPS["new_cooperation_public"],
    *TARGET_GROUPS["stat_new_cooperation_archive"],
    *TARGET_GROUPS["xt_xarid_public"],
]

MAIN_SITE_EXPANSIONS = {
    "https://etender.uzex.uz/deals-list": TARGET_GROUPS["etender_uzex_deals"],
    "https://xarid.ebirja.uz/uz/contracts": TARGET_GROUPS["ebirja_contracts"],
    "https://new.cooperation.uz/auction": TARGET_GROUPS["new_cooperation_public"],
    "https://stat-new.cooperation.uz/all-deals": TARGET_GROUPS["stat_new_cooperation_archive"],
    "https://xt-xarid.uz": TARGET_GROUPS["xt_xarid_public"],
}

SITE_NOTES = {
    "xarid.uzex.uz": (
        "Completed deals bo'limida qidiruv, pagination, detail va download flowlarini bosib chiqing. "
        "Shop, auction va national bo'limlari alohida capture qilinadi."
    ),
    "xarid.ebirja.uz": (
        "Contracts bo'limidagi shop, national-shop, auction, local-auction, tender, selection "
        "va offer-requests yo'nalishlaridan API va fayl yuklashlarni ushlang."
    ),
    "xt-xarid.uz": (
        "Procedure listlari uchun JSON-RPC, detail, protocol va file download flowlarini ushlash kerak."
    ),
    "stat-new.cooperation.uz": (
        "Bu public archive manba. Har bir tab uchun filter, pagination va XLSX export flowlarini albatta bosib chiqing."
    ),
    "new.cooperation.uz": (
        "Auction, e-catalog, e-shop va local-shop bo'yicha list, detail va file actionlarni bosib chiqing."
    ),
    "etender.uzex.uz": (
        "Deals list, qidiruv, filter, pagination, trade detail va protocol/contract file yuklashlarini tekshiring."
    ),
}

INTERESTING_URL_KEYWORDS = (
    "api",
    "json",
    "file",
    "download",
    "upload",
    "lot",
    "lots",
    "tender",
    "deal",
    "deals",
    "contract",
    "common",
    "lib",
    "search",
    "provider",
    "auction",
    "bid",
    "bids",
    "offer",
    "catalog",
    "ecatalog",
    "report",
    "export",
    "eshop",
    "national",
    "selection",
    "procedure",
    "proposal",
    "proposals",
    "request_proposals",
    "master_agreement",
    "reduction",
    "local",
    "protocol",
    "attach",
)

INTERESTING_CONTENT_TYPES = (
    "application/json",
    "text/json",
    "application/problem+json",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",
)

SENSITIVE_HEADERS = {
    "authorization",
    "cookie",
    "set-cookie",
    "x-csrf-token",
    "x-xsrf-token",
    "proxy-authorization",
}


def normalize_url(url: str) -> str:
    return url.strip().rstrip("/")


def unique_preserve(values: list[str]) -> list[str]:
    seen: set[str] = set()
    output: list[str] = []

    for value in values:
        normalized = normalize_url(value)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        output.append(value)

    return output


def expand_target_urls(urls: list[str], expand_main_sites: bool) -> list[str]:
    if not expand_main_sites:
        return unique_preserve(urls)

    expanded: list[str] = []
    for url in urls:
        expanded.extend(MAIN_SITE_EXPANSIONS.get(normalize_url(url), [url]))
    return unique_preserve(expanded)


def safe_filename(url: str) -> str:
    parsed = urlparse(url)
    path = parsed.path.strip("/").replace("/", "_") or "home"
    return f"{parsed.netloc}_{path}"


def extract_visible_text(html: str) -> str:
    soup = BeautifulSoup(html, "lxml")

    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()

    text = soup.get_text(separator="\n")
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    return "\n".join(lines)


def sanitize_headers(headers: dict[str, str]) -> dict[str, str]:
    sanitized: dict[str, str] = {}

    for key, value in headers.items():
        if key.lower() in SENSITIVE_HEADERS:
            sanitized[key] = "<redacted>"
        else:
            sanitized[key] = value

    return sanitized


def is_interesting_response(url: str, content_type: str, resource_type: str) -> bool:
    lowered_url = url.lower()
    lowered_ct = content_type.lower()

    return (
        resource_type in {"xhr", "fetch"}
        or any(keyword in lowered_url for keyword in INTERESTING_URL_KEYWORDS)
        or any(content in lowered_ct for content in INTERESTING_CONTENT_TYPES)
    )


def should_read_as_text(content_type: str) -> bool:
    lowered_ct = content_type.lower()
    return (
        "json" in lowered_ct
        or lowered_ct.startswith("text/")
        or "javascript" in lowered_ct
        or "xml" in lowered_ct
    )


def site_note(page_url: str) -> str | None:
    host = urlparse(page_url).netloc.lower()
    return SITE_NOTES.get(host)


async def build_response_preview(response, content_type: str) -> str | None:
    try:
        if should_read_as_text(content_type):
            return (await response.text())[:3000]

        body = await response.body()
        return f"<binary response: {len(body)} bytes>"
    except Exception as exc:
        return f"Could not read body: {exc}"


async def audit_page(
    page_url: str,
    *,
    output_dir: Path,
    wait_seconds: int,
    auto_mode: bool,
    auto_wait_seconds: int,
    startup_wait_seconds: int,
    headless: bool,
) -> None:
    if async_playwright is None:
        raise RuntimeError(
            "playwright o'rnatilmagan. O'rnatish: `pip install playwright` "
            "va keyin `python -m playwright install chromium`."
        )

    print(f"\nOpening: {page_url}")

    note = site_note(page_url)
    if note:
        print("NOTE:", note)

    network_logs: list[dict] = []
    request_failures: list[dict[str, str | None]] = []
    page_errors: list[str] = []
    file_prefix = safe_filename(page_url)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=headless)
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 Chrome/120 Safari/537.36"
            ),
            ignore_https_errors=True,
            locale="uz-UZ",
        )
        page = await context.new_page()

        async def on_response(response):
            request = response.request
            url = response.url
            content_type = response.headers.get("content-type", "")
            resource_type = request.resource_type

            if not is_interesting_response(
                url=url,
                content_type=content_type,
                resource_type=resource_type,
            ):
                return

            item = {
                "url": url,
                "method": request.method,
                "resource_type": resource_type,
                "status": response.status,
                "content_type": content_type,
                "request_headers": sanitize_headers(await request.all_headers()),
                "response_headers": sanitize_headers(response.headers),
                "post_data": request.post_data,
                "response_preview": None,
            }

            item["response_preview"] = await build_response_preview(response, content_type)
            network_logs.append(item)

            print("\nINTERESTING REQUEST")
            print("METHOD:", item["method"])
            print("RESOURCE TYPE:", item["resource_type"])
            print("STATUS:", item["status"])
            print("URL:", item["url"])
            if item["post_data"]:
                print("POST DATA:", item["post_data"][:700])

        def on_request_failed(request):
            failure = request.failure
            if callable(failure):
                failure = failure()

            request_failures.append(
                {
                    "url": request.url,
                    "method": request.method,
                    "resource_type": request.resource_type,
                    "failure": str(failure) if failure is not None else None,
                }
            )

        def on_page_error(error):
            page_errors.append(str(error))

        page.on("response", on_response)
        page.on("requestfailed", on_request_failed)
        page.on("pageerror", on_page_error)

        error_message: str | None = None
        html = ""
        text = ""
        title = ""
        final_url = page_url

        try:
            await page.goto(page_url, timeout=180_000, wait_until="domcontentloaded")

            try:
                await page.wait_for_load_state("domcontentloaded", timeout=120_000)
            except Exception:
                print("domcontentloaded kutish vaqti tugadi, lekin davom etamiz...")

            await page.wait_for_timeout(startup_wait_seconds * 1000)

            if auto_mode:
                print(
                    f"Auto mode yoqilgan. {auto_wait_seconds} soniya davomida sahifa va APIlar kuzatiladi..."
                )
                await page.wait_for_timeout(auto_wait_seconds * 1000)
            else:
                print("\nBrauzer ochildi.")
                print("Agar sayt login talab qilsa, shu brauzer ichida login qiling.")
                print("Keyin qidiruv, filter, pagination, detail, export va download flowlarini bosib chiqing.")
                print("API yo'llari chiqishi uchun list sahifa, detail sahifa va action tugmalarini ham ishlating.")
                print(f"Kamida {wait_seconds} soniya ishlating, so'ng ENTER bosing.\n")
                await asyncio.to_thread(input, "Tugatgach ENTER bosing: ")

            final_url = page.url
            title = await page.title()
            html = await page.content()
            text = extract_visible_text(html)

            await page.screenshot(
                path=str(output_dir / f"{file_prefix}.png"),
                full_page=True,
            )
        except Exception as exc:
            error_message = str(exc)
            print(f"Error: {exc}")

            try:
                final_url = page.url or page_url
                title = await page.title()
            except Exception:
                final_url = page_url

            try:
                html = await page.content()
                text = extract_visible_text(html)
            except Exception:
                pass
        finally:
            if html:
                (output_dir / f"{file_prefix}.html").write_text(
                    html,
                    encoding="utf-8",
                )

            if text:
                (output_dir / f"{file_prefix}.txt").write_text(
                    text,
                    encoding="utf-8",
                )

            (output_dir / f"{file_prefix}_network.json").write_text(
                json.dumps(network_logs, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )

            meta = {
                "requested_url": page_url,
                "final_url": final_url,
                "title": title,
                "note": note,
                "headless": headless,
                "auto_mode": auto_mode,
                "network_entry_count": len(network_logs),
                "request_failure_count": len(request_failures),
                "page_error_count": len(page_errors),
                "request_failures": request_failures,
                "page_errors": page_errors,
                "error": error_message,
            }
            (output_dir / f"{file_prefix}_meta.json").write_text(
                json.dumps(meta, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )

            print("\nSaved:")
            print(output_dir / f"{file_prefix}_network.json")
            print(output_dir / f"{file_prefix}_meta.json")

            await context.close()
            await browser.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Interactive browser audit for procurement portals.",
    )
    parser.add_argument(
        "--wait-seconds",
        type=int,
        default=60,
        help="Only a UI reminder. In manual mode browser stays open until ENTER is pressed.",
    )
    parser.add_argument(
        "--auto",
        action="store_true",
        help="Do not wait for ENTER. Capture automatically after a fixed delay.",
    )
    parser.add_argument(
        "--auto-wait-seconds",
        type=int,
        default=25,
        help="How long to wait in auto mode before saving the capture.",
    )
    parser.add_argument(
        "--startup-wait-seconds",
        type=int,
        default=10,
        help="Initial wait after page load before manual or auto capture begins.",
    )
    parser.add_argument(
        "--headless",
        action="store_true",
        help="Run Chromium headless.",
    )
    parser.add_argument(
        "--no-expand-main-sites",
        "--no-expand-profiles",
        dest="no_expand_main_sites",
        action="store_true",
        help="Audit only the exact URLs passed in, without profile/group expansion.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=DEFAULT_OUTPUT_DIR,
        help="Directory where HTML, TXT, PNG, network and meta files are written.",
    )
    parser.add_argument(
        "urls",
        nargs="*",
        help="URLs to audit. If omitted, default target list is used.",
    )
    return parser.parse_args()


async def main() -> None:
    args = parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)

    raw_urls = args.urls or DEFAULT_TARGET_URLS
    target_urls = expand_target_urls(
        raw_urls,
        expand_main_sites=not args.no_expand_main_sites,
    )

    print("Target URLs:")
    for index, url in enumerate(target_urls, start=1):
        print(f"{index}. {url}")

    for url in target_urls:
        await audit_page(
            url,
            output_dir=args.output_dir,
            wait_seconds=args.wait_seconds,
            auto_mode=args.auto,
            auto_wait_seconds=args.auto_wait_seconds,
            startup_wait_seconds=args.startup_wait_seconds,
            headless=args.headless,
        )


if __name__ == "__main__":
    asyncio.run(main())
