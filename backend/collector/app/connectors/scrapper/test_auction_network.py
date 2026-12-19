import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        page.on("response", lambda response: print(f"URL: {response.url} (Status: {response.status})") if response.request.resource_type in ["fetch", "xhr"] else None)

        await page.goto("https://xarid.uzex.uz/completed-deals/auction", wait_until="networkidle")
        await page.wait_for_timeout(3000)
        
        print("Clicking accordions...")
        headers = await page.locator("mat-expansion-panel-header").all()
        for header in headers[:2]:  # Just click the first 2
            try:
                await header.click()
                await page.wait_for_timeout(1000)
            except Exception as e:
                print(f"Error clicking header: {e}")
                
        print("Clicking eye buttons...")
        buttons = await page.locator("button.btn.btn-info").all()
        for btn in buttons[:2]: # Just click the first 2
            try:
                if await btn.is_visible():
                    await btn.click()
                    await page.wait_for_timeout(2000)
            except Exception as e:
                print(f"Error clicking btn: {e}")
                
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
