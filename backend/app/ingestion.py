import pandas as pd
from datetime import datetime
from typing import List, Optional
from qdrant_client.http import models
import uuid

from app.qdrant_client import get_qdrant_client, init_collection
from app.embeddings import embed_batch, get_embedding_dimension
from app.config import get_settings
from app.schemas import ComplaintCreate

settings = get_settings()


def parse_csv(file_path: str) -> List[ComplaintCreate]:
    """Parse complaints from CSV file."""
    df = pd.read_csv(file_path)
    complaints = []
    
    for _, row in df.iterrows():
        response_text = row.get('response_text')
        response_ts = row.get('response_timestamp')
        
        # Handle NaN values
        if pd.isna(response_text):
            response_text = None
        if pd.isna(response_ts):
            response_ts = None
        else:
            response_ts = datetime.fromisoformat(str(response_ts))
        
        complaint = ComplaintCreate(
            text=str(row['text']),
            timestamp=datetime.fromisoformat(str(row['timestamp'])),
            source=str(row['source']),
            response_text=response_text,
            response_timestamp=response_ts
        )
        complaints.append(complaint)
    
    return complaints


def ingest_complaints(complaints: List[ComplaintCreate]) -> int:
    """Ingest complaints into Qdrant."""
    client = get_qdrant_client()
    
    # Ensure collection exists
    init_collection(get_embedding_dimension())
    
    texts = [c.text for c in complaints]
    embeddings = embed_batch(texts)
    
    points = []
    for i, (complaint, embedding) in enumerate(zip(complaints, embeddings)):
        has_response = complaint.response_text is not None
        response_delay = None
        
        if has_response and complaint.response_timestamp:
            delta = complaint.response_timestamp - complaint.timestamp
            response_delay = delta.total_seconds() / 86400  # days
        
        point_id = str(uuid.uuid4())
        
        payload = {
            "text": complaint.text,
            "timestamp": complaint.timestamp.isoformat(),
            "source": complaint.source,
            "has_response": has_response,
            "response_text": complaint.response_text,
            "response_timestamp": complaint.response_timestamp.isoformat() if complaint.response_timestamp else None,
            "response_delay_days": response_delay
        }
        
        points.append(models.PointStruct(
            id=point_id,
            vector=embedding,
            payload=payload
        ))
    
    # Upsert in batches
    batch_size = 100
    for i in range(0, len(points), batch_size):
        batch = points[i:i + batch_size]
        client.upsert(
            collection_name=settings.collection_name,
            points=batch
        )
    
    return len(points)


def load_sample_data(file_path: str = "data/complaints_sample.csv") -> int:
    """Load sample data from CSV."""
    complaints = parse_csv(file_path)
    return ingest_complaints(complaints)
