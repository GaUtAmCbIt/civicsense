# backend/scraper.py
import pandas as pd
import time, requests, io, os, re
from bs4 import BeautifulSoup
from pypdf import PdfReader
from urllib.parse import urljoin
from tqdm import tqdm
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from webdriver_manager.chrome import ChromeDriverManager

BASE_URL = "https://prsindia.org"
BILLS_URL = "https://prsindia.org/billtrack/category/all"
OUTPUT_CSV = "bills_dataset_fulltext.csv"
HEADERS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'}

def get_all_bill_links():
    options = webdriver.ChromeOptions(); options.add_argument('--headless')
    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)
    links = []
    try:
        print("📄 Loading main bill list to gather all links...")
        driver.get(BILLS_URL)
        WebDriverWait(driver, 20).until(EC.presence_of_element_located((By.CSS_SELECTOR, "h3.cate a")))
        soup = BeautifulSoup(driver.page_source, 'html.parser')
        for a_tag in soup.select('div.views-row h3.cate a'):
            if a_tag.has_attr('href'):
                links.append({'title': a_tag.get_text(strip=True), 'url': urljoin(BASE_URL, a_tag['href'])})
        print(f"✅ Found {len(links)} total bill links.")
    finally:
        driver.quit()
    return links

def get_bill_details(url):
    try:
        resp = requests.get(url, headers=HEADERS, timeout=30)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.content, "html.parser")
        pdf_tag = soup.select_one('div.relevant_links_s a[href*=".pdf"]')
        if not pdf_tag: return None
        pdf_url = urljoin(url, pdf_tag['href'])
        pdf_resp = requests.get(pdf_url, headers=HEADERS, timeout=45)
        pdf_resp.raise_for_status()
        pdf_file = io.BytesIO(pdf_resp.content)
        reader = PdfReader(pdf_file)
        return "".join(page.extract_text() + "\n" for page in reader.pages).strip()
    except Exception:
        return None

def scrape_bills(max_bills=None):
    links = get_all_bill_links()
    if not links: return
    
    existing_urls = set()
    if os.path.exists(OUTPUT_CSV):
        df_existing = pd.read_csv(OUTPUT_CSV)
        existing_urls = set(df_existing['url'])
        print(f"📄 Resuming scrape. Found {len(existing_urls)} bills already scraped.")
    
    to_process = [link for link in links if link['url'] not in existing_urls]
    if max_bills is not None:
        to_process = to_process[:max_bills]

    if not to_process:
        print("\nNo new bills to scrape.")
        return

    new_bills = []
    for item in tqdm(to_process, desc="Scraping Bills"):
        text = get_bill_details(item['url'])
        if text:
            new_bills.append({'title': item['title'], 'full_text': text, 'url': item['url']})
        time.sleep(1)

    if not new_bills:
        print("\nCould not scrape any new bills in this run.")
        return

    df_new = pd.DataFrame(new_bills)
    if 'df_existing' in locals() and not df_existing.empty:
        df_final = pd.concat([df_existing, df_new], ignore_index=True)
    else:
        df_final = df_new
    
    df_final.to_csv(OUTPUT_CSV, index=False, encoding='utf-8')
    print(f"\n✅ Success! Scraped {len(new_bills)} new bills. Total saved: {len(df_final)}.")

if __name__ == "__main__":
    scrape_bills(max_bills=927)