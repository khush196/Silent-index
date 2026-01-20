# Silence Index

A system for detecting public issues that are repeatedly reported but systematically ignored.

## The Problem

Citizens file complaints. Governments promise to listen. But some issues get reported over and over, month after month, and nothing happens. Potholes remain unfixed. Street lights stay dark. Trash piles grow.

Traditional complaint systems track individual tickets. They don't track patterns of institutional neglect.

Silence Index does.

## What It Does

Silence Index ingests public complaints, groups them by semantic meaning (not just keywords), and computes a **Silence Score** for each cluster of similar issues. Issues with many complaints, few responses, and long delays surface to the top.

The result: a ranked view of **which problems are being actively ignored**.

## Why Existing Systems Fail

1. **Keyword matching misses the point** — "pothole on Main St" and "road damage near Oak intersection" are the same issue, but keyword systems treat them as unrelated.

2. **No aggregate view** — Most systems show individual tickets. They don't show that 47 people reported the same problem.

3. **No silence detection** — A ticket marked "in progress" for 6 months doesn't trigger any alarm.

4. **No accountability** — Without visibility into patterns, there's no pressure to respond.

## How Qdrant Enables This

Silence Index uses **Qdrant** as its core intelligence layer:

- **Semantic Search**: Complaints are converted to vector embeddings using sentence-transformers. Similar complaints cluster together automatically, regardless of exact wording.

- **Payload-Based Filtering**: Each vector stores metadata (timestamp, source, response status). This enables time-aware analysis without separate databases.

- **Efficient Clustering**: Finding similar complaints is a nearest-neighbor search, not an expensive pairwise comparison.

- **Scalable Memory**: Qdrant handles thousands of complaints efficiently, making this viable for real civic datasets.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                             │
│               (React + Vite + Tailwind)                     │
│    Dashboard → Cluster Table → Detail View → Filters        │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP/JSON
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     Backend (FastAPI)                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Ingestion  │  │  Clustering │  │  Silence Analysis   │  │
│  │  (CSV/API)  │  │  (Semantic) │  │  (Score + Explain)  │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Vector Search
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Qdrant (Vector DB)                       │
│         Embeddings + Metadata + Similarity Search           │
└─────────────────────────────────────────────────────────────┘
```

## Silence Score Formula

```
Silence Score = (complaint_count × avg_response_delay_days) / (response_count + 1)
```

- More complaints → higher score
- Longer delays → higher score  
- Fewer responses → higher score
- The `+1` prevents division by zero for completely ignored issues

Scores are mapped to levels:
- **Low**: < 10
- **Medium**: 10-50
- **High**: > 50

## Running Locally

### Prerequisites

- Docker (for Qdrant)
- Python 3.10+
- Node.js 18+

### 1. Start Qdrant

```bash
docker-compose up -d
```

Qdrant will be available at `http://localhost:6333`.

### 2. Set Up Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Copy environment file
copy ..\.env.example .env

# Run the API
python -m uvicorn app.main:app --reload
```

API will be at `http://localhost:8000`. Docs at `http://localhost:8000/docs`.

### 3. Set Up Frontend

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

Dashboard will be at `http://localhost:5173`.

### 4. Load Sample Data

The frontend automatically loads sample data if the database is empty. Or call manually:

```bash
curl -X POST http://localhost:8000/complaints/load-sample
```

## API Endpoints

### Complaints

- `POST /complaints/load-sample` — Load built-in sample data
- `POST /complaints/upload-csv` — Upload custom CSV file
- `GET /complaints/search?query=...` — Semantic search
- `DELETE /complaints/reset` — Clear all data

### Analytics

- `GET /analytics/overview` — High-level statistics
- `GET /analytics/clusters` — All issue clusters with silence scores
- `GET /analytics/clusters/{id}` — Detailed view with all complaints
- `GET /analytics/top-silenced?limit=5` — Worst ignored issues

## Sample Data

The included `complaints_sample.csv` contains 50 synthetic complaints covering:

- Road infrastructure (potholes, crosswalks)
- Lighting issues
- Waste management
- Water leaks
- Public safety concerns
- Park maintenance

Some have responses, most don't. This demonstrates the clustering and scoring pipeline.

## Limitations

1. **Clustering is threshold-based** — The similarity threshold (0.75 default) affects cluster boundaries. Real deployment would need tuning per domain.

2. **No real-time updates** — Clusters are computed on-demand. For large datasets, a background job would be better.

3. **English only** — The embedding model is optimized for English. Multilingual support would need a different model.

4. **No authentication** — This is a demo. Production would need access control.

## Ethical Considerations

Silence Index surfaces patterns that may be uncomfortable for institutions. Consider:

- **Publication bias**: High silence scores might reflect resource constraints, not negligence.
- **Gaming**: Once metrics are public, they can be gamed (closing tickets without solving problems).
- **Context**: A 30-day response for a pothole is different from a 30-day response for a gas leak.

This tool is meant to inform, not indict. The goal is transparency, not blame.

## Tech Stack

- **Backend**: Python, FastAPI, Qdrant, sentence-transformers, pandas
- **Frontend**: React, Vite, TypeScript, Tailwind CSS
- **Infrastructure**: Docker (Qdrant only)

## License

MIT
