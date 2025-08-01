# backend/preprocessing.py
import pandas as pd
import re
from tqdm import tqdm

tqdm.pandas()

INPUT_CSV = "bills_dataset_fulltext.csv"
OUTPUT_CSV = "bills_dataset_cleaned.csv"

def clean_text(text):
    if not isinstance(text, str): return ""
    text = re.sub(r'AS INTRODUCED IN LOK SABHA|Bill No\. \d+ of \d+|THE .*? BILL, \d{4}|A\s+B I L L|LOK\s*SABHA', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\n\s*\d+\s*\n', '\n', text)
    text = re.sub(r'(\w+)-\s*\n\s*(\w+)', r'\1\2', text)
    text = re.sub(r'([a-z])\s*\n\s*([a-z])', r'\1 \2', text)
    text = re.sub(r'—+|\*+|GMGIPMRND—\d+', '', text)
    text = re.sub(r'\s*\n\s*', '\n', text)
    text = re.sub(r' +', ' ', text)
    return text.strip()

def preprocess_data():
    print(f"📄 Reading raw data from '{INPUT_CSV}'...")
    try:
        df = pd.read_csv(INPUT_CSV)
    except FileNotFoundError:
        print(f"❌ '{INPUT_CSV}' not found. Please run scraper.py first.")
        return
    df.dropna(subset=['full_text'], inplace=True)
    print("🧼 Cleaning text data...")
    df['full_text'] = df['full_text'].progress_apply(clean_text)
    df.to_csv(OUTPUT_CSV, index=False, encoding='utf-8')
    print(f"✅ Success! Cleaned data saved to '{OUTPUT_CSV}'.")

if __name__ == "__main__":
    preprocess_data()