from fastapi import APIRouter, HTTPException, UploadFile, File
from typing import List, Optional
import tempfile
import os

from app.schemas import Complaint, ComplaintIngest, IngestResponse
from app.ingestion import ingest_complaints, load_sample_data, parse_csv
from app.clustering import find_similar
from app.qdrant_client import get_qdrant_client, delete_collection, init_collection
from app.embeddings import get_embedding_dimension
from app.config import get_settings

router = APIRouter(prefix="/complaints", tags=["complaints"])
settings = get_settings()


@router.post("/ingest", response_model=IngestResponse)
async def ingest(data: ComplaintIngest):
    """Ingest a batch of complaints."""
    count = ingest_complaints(data.complaints)
    return IngestResponse(
        ingested_count=count,
        message=f"Successfully ingested {count} complaints"
    )


@router.post("/upload-csv", response_model=IngestResponse)
async def upload_csv(file: UploadFile = File(...)):
    """Upload and ingest complaints from CSV file."""
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="File must be CSV")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix='.csv') as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name
    
    try:
        complaints = parse_csv(tmp_path)
        count = ingest_complaints(complaints)
        return IngestResponse(
            ingested_count=count,
            message=f"Successfully ingested {count} complaints from {file.filename}"
        )
    finally:
        os.unlink(tmp_path)


@router.post("/load-sample", response_model=IngestResponse)
async def load_sample():
    """Load the built-in sample dataset."""
    try:
        count = load_sample_data()
        return IngestResponse(
            ingested_count=count,
            message=f"Loaded {count} sample complaints"
        )
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Sample data file not found")


@router.get("/search")
async def search_similar(query: str, limit: int = 10):
    """Find complaints similar to a query text."""
    results = find_similar(query, limit=limit)
    return {"query": query, "results": results}


@router.delete("/reset")
async def reset_collection():
    """Delete all complaints and reset the collection."""
    delete_collection()
    init_collection(get_embedding_dimension())
    return {"message": "Collection reset successfully"}


@router.get("/count")
async def get_complaint_count():
    """Get total number of stored complaints."""
    client = get_qdrant_client()
    try:
        info = client.get_collection(settings.collection_name)
        return {"count": info.points_count}
    except Exception:
        return {"count": 0}
