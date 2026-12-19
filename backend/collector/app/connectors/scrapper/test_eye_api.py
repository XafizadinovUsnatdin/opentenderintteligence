import asyncio
import json
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        captured_requests = []
        async def handle_response(response):
            if response.request.resource_type in ["fetch", "xhr"]:
                url = response.url
                if "xarid-api" in url:
                    try:
                        text = await response.text()
                        captured_requests.append({"url": url, "status": response.status, "body_preview": text[:500]})
                    except:
                        captured_requests.append({"url": url, "status": response.status})

        page.on("response", handle_response)

        await page.goto("https://xarid.uzex.uz/completed-deals/auction", wait_until="networkidle")
        await page.wait_for_timeout(2000)
        
        # Remove ALL modal backdrops and modals via JS
        await page.evaluate("""
            document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
            document.querySelectorAll('.modal').forEach(el => { el.style.display = 'none'; });
            document.body.classList.remove('modal-open');
        """)
        await page.wait_for_timeout(500)
        
        print("Clicking first accordion header...")
        try:
            header = page.locator("mat-expansion-panel-header").first
            await header.click()
            await page.wait_for_timeout(1500)
            print("Accordion clicked OK")
        except Exception as e:
            print(f"Header click error: {str(e)[:200]}")
        
        print("Clicking eye button (Tovar batafsil tavsifi)...")
        try:
            btn = page.locator("button.btn.btn-info").first
            await btn.scroll_into_view_if_needed()
            await btn.click()
            await page.wait_for_timeout(3000)
            print("Eye button clicked OK")
        except Exception as e:
            print(f"Eye button error: {str(e)[:200]}")
        
        print("\n--- Captured xarid-api requests after page load ---")
        for req in captured_requests:
            print(f"URL: {req['url']} | Status: {req['status']}")
            if "body_preview" in req and req["url"] != "https://xarid-api-auction.uzex.uz/Common/GetCompletedDeals":
                print(f"  Body: {req['body_preview'][:300]}")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
