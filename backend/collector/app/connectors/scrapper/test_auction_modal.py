import asyncio
import json
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        await page.goto("https://xarid.uzex.uz/completed-deals/auction", wait_until="networkidle")
        await page.wait_for_timeout(3000)

        # Expand all accordions
        headers = await page.locator("mat-expansion-panel-header").all()
        print(f"Found {len(headers)} headers")
        for header in headers:
            try:
                await header.click()
                await page.wait_for_timeout(200)
            except Exception as e:
                pass
                
        # Now click eye buttons one by one
        buttons = await page.locator("button.btn.btn-info").all()
        print(f"Found {len(buttons)} eye buttons")
        
        extracted_modals = []
        
        for idx, btn in enumerate(buttons):
            try:
                # Need to check if button is visible
                if not await btn.is_visible():
                    continue
                await btn.click()
                await page.wait_for_timeout(1000)
                
                # Check for modal and get text
                modal = page.locator("div.modal-content").last
                if await modal.is_visible():
                    text = await modal.inner_text()
                    html = await modal.inner_html()
                    extracted_modals.append({"index": idx, "text": text, "html": html})
                    
                    # Close modal
                    close_btn = page.locator("button.close").last
                    if await close_btn.is_visible():
                        await close_btn.click()
                        await page.wait_for_timeout(500)
                    else:
                        # try clicking backdrop or press escape
                        await page.keyboard.press("Escape")
                        await page.wait_for_timeout(500)
            except Exception as e:
                print(f"Failed to process button {idx}: {e}")

        with open("C:/Users/pc/Desktop/Usnatdin/tenders_ai/tenders_ai/collector/shop_shop_audit_output/auction_modals.json", "w", encoding="utf-8") as f:
            json.dump(extracted_modals, f, ensure_ascii=False, indent=2)
            
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
