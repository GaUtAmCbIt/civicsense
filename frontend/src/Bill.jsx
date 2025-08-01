// frontend/src/Bill.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';

// FIX: Replaced import.meta.env with a hardcoded URL to resolve compilation warnings.
// For deployment, this URL should be replaced with your live backend address.
const API_URL = 'http://localhost:8000';

// StyleInjector component adds all CSS directly to the document head.
// This makes the component self-contained and avoids CSS file resolution issues.
const StyleInjector = () => {
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');

      :root {
        --background-color: #f4f7fe;
        --card-background: #ffffff;
        --primary-color: #4a47c2;
        --primary-hover: #3a37a8;
        --text-primary: #1e293b;
        --text-secondary: #64748b;
        --border-color: #e2e8f0;
        --shadow: 0px 10px 15px -3px rgba(0, 0, 0, 0.05), 0px 4px 6px -2px rgba(0, 0, 0, 0.05);
      }

      body {
        margin: 0;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
          Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        background-color: var(--background-color);
        color: var(--text-primary);
      }

      .app-container {
        max-width: 800px;
        margin: 2rem auto;
        padding: 1rem;
      }

      .app-header {
        text-align: center;
        margin-bottom: 2.5rem;
      }

      .logo {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.75rem;
        font-size: 1.5rem;
        font-weight: 700;
      }

      .logo span {
        font-size: 2.5rem;
      }

      .app-header h1 {
        margin: 0;
      }

      .app-header p {
        color: var(--text-secondary);
        margin-top: 0.5rem;
        font-size: 1.1rem;
      }

      .prompt-suggestions {
        display: flex;
        gap: 0.75rem;
        justify-content: center;
        flex-wrap: wrap;
        margin-bottom: 1.5rem;
      }

      .suggestion-chip {
        background-color: #eef2ff;
        color: var(--primary-color);
        border: 1px solid #c7d2fe;
        padding: 0.5rem 1rem;
        border-radius: 999px;
        font-size: 0.9rem;
        cursor: pointer;
        transition: all 0.2s ease-in-out;
        font-weight: 500;
      }

      .suggestion-chip:hover {
        background-color: #e0e7ff;
        transform: translateY(-2px);
      }

      .input-form {
        display: flex;
        gap: 1rem;
        margin-bottom: 2rem;
      }

      .input-form input {
        flex-grow: 1;
        padding: 0.9rem 1rem;
        border: 1px solid var(--border-color);
        border-radius: 8px;
        font-size: 1rem;
        transition: box-shadow 0.2s;
      }

      .input-form input:focus {
        outline: none;
        box-shadow: 0 0 0 3px rgba(74, 71, 194, 0.2);
        border-color: var(--primary-color);
      }

      .input-form button {
        padding: 0.9rem 1.75rem;
        background-color: var(--primary-color);
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-size: 1rem;
        font-weight: 500;
        transition: background-color 0.2s;
      }

      .input-form button:hover:not(:disabled) {
        background-color: var(--primary-hover);
      }

      .input-form button:disabled {
        background-color: #9fa8da;
        cursor: not-allowed;
      }

      .result-area {
        min-height: 200px;
      }

      .result-card {
        background: var(--card-background);
        padding: 1.5rem 2rem;
        border-radius: 12px;
        box-shadow: var(--shadow);
        border: 1px solid var(--border-color);
        animation: fadeIn 0.5s ease-in-out;
      }

      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .result-card h2 {
        margin-top: 0;
        color: var(--primary-color);
      }

      .ai-answer {
        line-height: 1.7;
        color: var(--text-primary);
        white-space: pre-wrap;
        min-height: 50px;
      }

      .cursor {
        display: inline-block;
        background-color: var(--text-primary);
        width: 10px;
        height: 1.2rem;
        animation: blink 1s infinite;
        margin-left: 4px;
        position: relative;
        top: 3px;
      }

      @keyframes blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0; }
      }

      .source-section {
        margin-top: 2rem;
        padding-top: 1.5rem;
        border-top: 1px solid var(--border-color);
      }

      .source-section h3 {
        margin-top: 0;
        font-size: 1rem;
        color: var(--text-secondary);
        font-weight: 500;
      }

      .source-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        margin-top: 1rem;
      }

      .source-link {
        background-color: #f8fafc;
        border: 1px solid var(--border-color);
        padding: 0.75rem 1rem;
        border-radius: 8px;
        color: var(--primary-color);
        text-decoration: none;
        font-weight: 500;
        transition: all 0.2s ease-in-out;
        word-break: break-word;
      }

      .source-link:hover {
        background-color: #eef2ff;
        border-color: #c7d2fe;
        transform: translateY(-2px);
      }

      .error {
        color: #b91c1c;
        background-color: #fee2e2;
        border-left: 5px solid #ef4444;
        padding: 1.5rem;
      }

      .skeleton { cursor: progress; }
      .skeleton-line {
        background-color: #e2e8f0;
        border-radius: 4px;
        height: 1.2rem;
        margin-bottom: 0.75rem;
        animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }
      .skeleton-line.title { width: 40%; height: 1.8rem; margin-bottom: 1.5rem; }
      .skeleton-line.short { width: 60%; }
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return null;
};


// A custom hook for the typewriter effect
function useTypewriter(text, speed = 20) {
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    if (text) {
      let i = 0;
      setDisplayText('');
      const typingInterval = setInterval(() => {
        if (i < text.length) {
          setDisplayText(prevText => prevText + text.charAt(i));
          i++;
        } else {
          clearInterval(typingInterval);
        }
      }, speed);

      return () => clearInterval(typingInterval);
    }
  }, [text, speed]);

  return displayText;
}

function Bill() {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const examplePrompts = [
    "Summarize the National Anti-Doping Bill",
    "What are the key points of the Indian Ports Bill?",
    "Explain the Immigration and Foreigners Bill, 2025",
  ];

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!question) return;
    
    setIsLoading(true);
    setResult(null);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/api/analyze`, { question });
      setResult(response.data);
    } catch (error) {
      setError(error.response?.data?.detail || 'An error occurred. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  const displayText = useTypewriter(result?.answer);

  return (
    <>
      <StyleInjector />
      <div className="app-container">
        <header className="app-header">
          <div className="logo">
            <span role="img" aria-label="building icon">🏛️</span>
            <h1>CivicSense AI</h1>
          </div>
          <p>Your AI assistant for understanding Indian legislative bills.</p>
        </header>

        <main className="app-main">
          <div className="prompt-suggestions">
              {examplePrompts.map((prompt, index) => (
                <button key={index} className="suggestion-chip" onClick={() => setQuestion(prompt)}>
                  {prompt}
                </button>
              ))}
          </div>

          <form onSubmit={handleSubmit} className="input-form">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about a bill..."
              disabled={isLoading}
            />
            <button type="submit" disabled={isLoading}>
              {isLoading ? 'Analyzing...' : 'Ask'}
            </button>
          </form>
          
          <div className="result-area">
            {isLoading && (
              <div className="result-card skeleton">
                <div className="skeleton-line title"></div>
                <div className="skeleton-line"></div>
                <div className="skeleton-line short"></div>
              </div>
            )}
            {error && <div className="result-card error">{error}</div>}
            {result && (
              <div className="result-card">
                <h2>Analysis</h2>
                <p className="ai-answer">
                  {displayText}
                  {displayText.length === result.answer.length ? '' : <span className="cursor"></span>}
                </p>
                
                {result.source_documents && result.source_documents.length > 0 && (
                  <div className="source-section">
                    <h3>Sources Used</h3>
                    <div className="source-list">
                      {[...new Set(result.source_documents.map(doc => doc.title))].map((title, index) => {
                        const doc = result.source_documents.find(d => d.title === title);
                        return (
                          <a 
                            key={index}
                            href={doc.url}
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="source-link"
                          >
                            {title}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
}

export default Bill;
