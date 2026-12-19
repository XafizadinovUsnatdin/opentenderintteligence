import asyncio
from playwright.async_api import async_playwright
import json

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        async def handle_response(response):
            if "GetCompletedDeals" in response.url:
                try:
                    text = await response.text()
                    data = json.loads(text)
                    print(f"GOT GetCompletedDeals: {len(data)} items")
                    if data:
                        print(json.dumps(data[0], indent=2, ensure_ascii=False))
                except Exception as e:
                    print("Error parsing GetCompletedDeals:", e)

        page.on("response", handle_response)

        await page.goto("https://xarid.uzex.uz/completed-deals/auction", wait_until="networkidle")
        await page.wait_for_timeout(3000)
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
