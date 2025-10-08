# Copilot Instructions for med-prompt-backend-main

## Project Overview
- This is a Node.js/Express backend for medical prompt engineering, focused on Chain-of-Thought (CoT) and Tree-of-Thought (ToT) reasoning for diabetes-related questions.
- Data sources: CSV (CoT) and JSON (ToT) datasets, loaded at startup.
- Persistent conversation memory is stored in `conversation_memory.json` for context-aware responses.
- Semantic search uses both JS string similarity and Python embeddings (via `embeddings.py`).
- Gemini API is used as a fallback for generating answers if no good match is found in datasets.

## Key Files & Structure
- `index.js`: Main server logic, endpoints, data loading, semantic search, and answer formatting.
- `embeddings.py`: Python script for advanced semantic search (invoked via child process).
- `diabetes_CoT_full_dataset_1.csv`, `ToT_dataset_diabetes_utf8.json`: Main datasets.
- `conversation_memory.json`: Stores user conversation context.

## Developer Workflows
- **Start server:** `node index.js` (ensure dependencies installed via `npm install`)
- **Python dependency:** `embeddings.py` must be runnable with Python 3 and required packages (see script for details).
- **Environment:** Set `GEMINI_API_KEY` in `.env` for Gemini fallback.
- **Data reload:** Restart server to reload datasets or memory.

## Patterns & Conventions
- All user queries are processed through `/chat` POST endpoint with `{ prompt, type, userId }`.
- Answer selection pipeline: direct match → JS semantic search → Python embeddings → Gemini fallback.
- Conversation context is per-user (by `userId`), persisted between restarts.
- Answer formatting is type-specific (CoT vs ToT) and consistent for API consumers.
- External API calls (Gemini) are handled with robust error fallback.

## Integration Points
- Python integration: Communicate with `embeddings.py` via stdin/stdout (JSON payloads).
- Gemini API: Requires valid API key and internet access.

## Examples
- To add a new dataset, update the relevant file and adjust loading logic in `index.js` if needed.
- To extend answer logic, modify the `/chat` endpoint pipeline.

---
For questions about unclear workflows or missing conventions, ask for clarification or check `index.js` for the latest logic.
