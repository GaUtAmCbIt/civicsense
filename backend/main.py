# backend/main.py
import os
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import chromadb
import chromadb.utils.embedding_functions as embedding_functions

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

HF_API_TOKEN = os.getenv("HF_API_TOKEN") 
MODEL_API_URL = "https://api-inference.huggingface.co/models/microsoft/Phi-3-mini-4k-instruct"
headers = {"Authorization": f"Bearer {HF_API_TOKEN}"}

DB_PATH = "./chroma_db"
print("Loading pre-built Vector DB from disk...")
sentence_transformer_ef = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
client = chromadb.PersistentClient(path=DB_PATH) 
collection = client.get_collection(name="bills_fulltext", embedding_function=sentence_transformer_ef)
print(f"✅ Vector DB loaded with {collection.count()} text chunks!")

class Query(BaseModel):
    question: str

def query_hf_api(payload):
    response = requests.post(MODEL_API_URL, headers=headers, json=payload)
    return response.json()

@app.post("/api/analyze")
async def analyze_bill(query: Query):
    user_question = query.question
    print(f"Received query: {user_question}")
    try:
        results = collection.query(query_texts=[user_question], n_results=5, include=['metadatas', 'documents'])
        if not results['documents'][0]:
            raise HTTPException(status_code=404, detail="Could not find relevant information.")
        
        context = "\n---\n".join(results['documents'][0])
        source_documents = results['metadatas'][0]
        
        prompt = f"<|system|>You are an expert AI assistant. Based *only* on the following context from a bill, answer the user's question.<|end|><|user|>Context: {context}\nQuestion: {user_question}<|end|><|assistant|>"
        
        output = query_hf_api({"inputs": prompt, "parameters": {"max_new_tokens": 500, "return_full_text": False}})
        
        if isinstance(output, list) and 'generated_text' in output[0]:
            answer = output[0]['generated_text']
        else:
            answer = f"API Error: {output.get('error', 'Unknown error')}"
            
        return {"answer": answer, "source_documents": source_documents}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
