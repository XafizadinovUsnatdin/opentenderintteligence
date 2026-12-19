import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        async def handle_response(response):
            if response.request.resource_type in ["fetch", "xhr"]:
                print(f"FETCH: {response.url} {response.status}")

        page.on("response", handle_response)

        await page.goto("https://xarid.uzex.uz/completed-deals/auction", wait_until="networkidle")
        await page.wait_for_timeout(3000)
        
        # Close the popup if it exists
        try:
            close_btn = page.locator("#_modal_server button.close, #_modal_server .close, #_modal_server button:text-matches('yopish', 'i'), #_modal_server button:has-text('yopish')").first
            if await close_btn.is_visible():
                print("Closing popup modal...")
                await close_btn.click()
                await page.wait_for_timeout(1000)
            else:
                # evaluate js to hide it
                await page.evaluate("document.getElementById('_modal_server').style.display = 'none'")
        except Exception as e:
            print("No popup to close or error:", e)

        print("Clicking accordions...")
        headers = await page.locator("mat-expansion-panel-header").all()
        for header in headers[:2]:
            try:
                await header.click()
                await page.wait_for_timeout(1000)
            except Exception as e:
                print(f"Error clicking header: {e}")
                
        print("Clicking eye buttons...")
        buttons = await page.locator("button.btn.btn-info").all()
        for btn in buttons[:2]:
            try:
                if await btn.is_visible():
                    await btn.click()
                    await page.wait_for_timeout(2000)
            except Exception as e:
                print(f"Error clicking btn: {e}")
                
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
