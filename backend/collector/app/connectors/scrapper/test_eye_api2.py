import asyncio
import json
import sys
from playwright.async_api import async_playwright

# Fix unicode printing
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        
        captured_new = []
        seen_urls = set()
        
        async def handle_response(response):
            url = response.url
            if "xarid-api" in url and url not in seen_urls:
                seen_urls.add(url)
                try:
                    text = await response.text()
                    captured_new.append({"url": url, "status": response.status, "body": text[:2000]})
                except:
                    captured_new.append({"url": url, "status": response.status, "body": ""})

        page.on("response", handle_response)

        await page.goto("https://xarid.uzex.uz/completed-deals/auction", wait_until="networkidle")
        await page.wait_for_timeout(2000)
        
        # Mark which URLs we've already seen from initial load
        print(f"Initial API calls seen: {len(seen_urls)}")
        initial_urls = set(seen_urls)
        
        # Remove modal backdrops
        await page.evaluate("""
            document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
            document.querySelectorAll('.modal').forEach(el => { el.style.display = 'none'; });
            document.body.classList.remove('modal-open');
        """)
        await page.wait_for_timeout(500)
        
        # Click first accordion header
        print("Clicking accordion...")
        header = page.locator("mat-expansion-panel-header").first
        await header.click()
        await page.wait_for_timeout(2000)
        print("Accordion clicked!")
        
        # Now find the eye button inside expanded panel
        # The button is inside mat-action-row inside mat-expansion-panel-body
        print("Looking for eye button...")
        
        # Try different selectors
        eye_btn = page.locator("mat-action-row button.btn-info").first
        count = await eye_btn.count()
        print(f"Found mat-action-row button.btn-info: {count}")
        
        if count == 0:
            eye_btn = page.locator("button[translate]").first
            count = await eye_btn.count()
            print(f"Found button[translate]: {count}")
        
        if count > 0:
            # Reset seen URLs so we capture only new ones
            seen_urls.clear()
            
            try:
                await eye_btn.click(force=True)
                await page.wait_for_timeout(3000)
                print("Eye button clicked!")
            except Exception as e:
                print(f"Eye button error: {str(e)[:100]}")
        
        print("\n--- NEW API calls after eye click ---")
        for req in captured_new:
            print(f"URL: {req['url']}")
            print(f"  Status: {req['status']}")
            print(f"  Body: {req['body'][:500]}")
            print()

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
