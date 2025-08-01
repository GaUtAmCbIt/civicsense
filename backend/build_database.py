# backend/build_database.py
import chromadb
import pandas as pd
from langchain.text_splitter import RecursiveCharacterTextSplitter
import os

DATA_PATH = "bills_dataset_cleaned.csv"
DB_PATH = "./chroma_db"

def build_and_persist_database():
    if os.path.exists(DB_PATH):
        print(f"Database folder already exists at '{DB_PATH}'. To rebuild, delete the folder and run again.")
        return

    print(f"Starting to build database from '{DATA_PATH}'...")
    df = pd.read_csv(DATA_PATH).dropna()
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
    
    all_chunks, all_metadatas, ids = [], [], []
    for index, row in df.iterrows():
        chunks = text_splitter.split_text(row['full_text'])
        for i, chunk in enumerate(chunks):
            all_chunks.append(chunk)
            all_metadatas.append({'title': row['title'], 'url': row['url'], 'chunk_num': i})
            ids.append(f"bill_{index}_chunk_{i}")

    client = chromadb.PersistentClient(path=DB_PATH)
    collection = client.get_or_create_collection(name="bills_fulltext")

    batch_size = 1000
    for i in range(0, len(all_chunks), batch_size):
        print(f"Adding batch {i//batch_size + 1} of {len(all_chunks)//batch_size + 1}...")
        collection.add(documents=all_chunks[i:i+batch_size], metadatas=all_metadatas[i:i+batch_size], ids=ids[i:i+batch_size])
    
    print(f"✅ Success! Database built and saved to '{DB_PATH}'.")

if __name__ == "__main__":
    build_and_persist_database()
