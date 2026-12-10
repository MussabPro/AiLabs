# Lab 3: Modular AI Email Triage Agent (Gmail API + Ollama)

A modular AI Email Triage Agent that fetches emails via the **Gmail API**, categorizes and summarizes them with a locally running **Ollama** model, drafts contextual replies, and sends approved replies back through Gmail.

Includes:
- **Modular Python agents** (`gmail_client.py`, `categorizer.py`, `reply_writer.py`, `email_sender.py`, `main.py`)
- **Three progressive Jupyter Notebooks** (matching the Lab 01 & Lab 02 structure, while keeping `Orignal.ipynb` intact)
- **Real-time HTML Control Dashboard** (`web_server.py` + `dashboard.html`) to visualize and control execution live

## Project Structure

```
Lab03/
├── Orignal.ipynb                                 # Original offline notebook (preserved)
├── Lab3_v1_Keyword_Inbox_Triage.ipynb            # Version 1: Offline keyword-based inbox triage
├── Lab3_v2_Ollama_Email_Triage_Agent.ipynb       # Version 2: Local Ollama categorization & reply drafting
├── Lab3_v3_Gmail_API_Triage_And_Reply_Agent.ipynb # Version 3: Full Gmail API + Ollama + Approval
├── token.json                                    # OAuth client credentials (gitignored)
└── triage_app/                                   # Modular agents + Real-time HTML web server
    ├── main.py                                   # End-to-end CLI pipeline
    ├── gmail_client.py                           # Gmail OAuth, pagination, HTML/text parsing, ID tracking
    ├── categorizer.py                            # Keyword analysis + Ollama JSON categorization
    ├── reply_writer.py                           # Contextual reply drafting with thread preservation
    ├── email_sender.py                           # Gmail API sender with human-approval gate
    ├── web_server.py                             # Flask + SSE server for real-time visualization & control
    ├── dashboard.html                            # Real-time interactive UI
    ├── .env.example
    ├── .gitignore
    └── requirements.txt
```

## Setup Instructions

1. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

2. **Start Ollama locally**
   ```bash
   ollama serve
   ollama pull llama3.2
   ```

3. **Configure Gmail OAuth credentials**
   - Place your Google Cloud OAuth Desktop `credentials.json` (or `token.json` containing `"installed"` client config) in `Lab03/`.
   - Copy `.env.example` to `.env` if needed and adjust `OLLAMA_MODEL` or `GMAIL_SEARCH_QUERY`.
   - Never commit `.env`, `credentials.json`, `token.json`, or `authorized_token.json`.

## Running the Agent

- **Demo mode (no Gmail OAuth required, uses built-in sample emails + Ollama/fallback):**
  ```bash
  python main.py --demo --non-interactive
  ```

- **Live Gmail mode (human approval prompt for each draft):**
  ```bash
  python main.py --max-emails 5
  ```

- **Real-Time HTML Dashboard:**
  ```bash
  python web_server.py
  ```
  Then open `http://127.0.0.1:5050` in your browser to start, pause, resume, stop, and approve/reject drafted replies in real time.
