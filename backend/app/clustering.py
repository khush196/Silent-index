from typing import List, Dict, Any
from collections import defaultdict
from datetime import datetime
import hashlib

from qdrant_client.http import models

from app.qdrant_client import get_qdrant_client
from app.embeddings import embed_text
from app.config import get_settings

settings = get_settings()

# Cache for cluster results
_cluster_cache: Dict[str, Any] = {}
_cluster_list_cache: List[Dict[str, Any]] = []


def get_all_complaints() -> List[Dict[str, Any]]:
    """Retrieve all complaints from Qdrant."""
    client = get_qdrant_client()
    
    # Scroll through all points
    all_points = []
    offset = None
    
    while True:
        result = client.scroll(
            collection_name=settings.collection_name,
            limit=100,
            offset=offset,
            with_payload=True,
            with_vectors=True
        )
        
        points, offset = result
        all_points.extend(points)
        
        if offset is None:
            break
    
    return all_points


def find_similar(text: str, limit: int = 10, threshold: float = None) -> List[Dict]:
    """Find complaints similar to given text."""
    client = get_qdrant_client()
    threshold = threshold or settings.similarity_threshold
    
    embedding = embed_text(text)
    
    results = client.query_points(
        collection_name=settings.collection_name,
        query=embedding,
        limit=limit,
        score_threshold=threshold
    ).points
    
    return [
        {
            "id": str(r.id),
            "score": r.score,
            "payload": r.payload
        }
        for r in results
    ]


def cluster_complaints() -> List[Dict[str, Any]]:
    """
    Group complaints into semantic clusters using Qdrant similarity.
    
    Algorithm:
    1. Get all complaints
    2. For each unassigned complaint, find similar ones
    3. Group them into a cluster
    4. Mark all grouped complaints as assigned
    """
    client = get_qdrant_client()
    all_points = get_all_complaints()
    
    if not all_points:
        return []
    
    assigned = set()
    clusters = []
    
    for point in all_points:
        point_id = str(point.id)
        
        if point_id in assigned:
            continue
        
        # Search for similar complaints using query_points (new API)
        similar = client.query_points(
            collection_name=settings.collection_name,
            query=point.vector,
            limit=50,
            score_threshold=settings.similarity_threshold
        ).points
        
        cluster_points = []
        for match in similar:
            match_id = str(match.id)
            if match_id not in assigned:
                cluster_points.append({
                    "id": match_id,
                    "score": match.score,
                    "payload": match.payload
                })
                assigned.add(match_id)
        
        if cluster_points:
            # Find representative text (highest scored or first)
            representative = cluster_points[0]["payload"]["text"]
            
            # Generate deterministic cluster ID from representative text
            cluster_id = hashlib.md5(representative.encode()).hexdigest()[:8]
            
            cluster_data = {
                "cluster_id": cluster_id,
                "representative_text": representative,
                "complaints": cluster_points
            }
            clusters.append(cluster_data)
            
            # Cache by cluster_id for detail lookups
            _cluster_cache[cluster_id] = cluster_data
    
    return clusters


def get_cluster_by_id(cluster_id: str) -> Dict[str, Any] | None:
    """Get a specific cluster by ID from cache."""
    # If cache is empty, populate it first
    if not _cluster_cache:
        cluster_complaints()
    return _cluster_cache.get(cluster_id)


def get_cluster_stats(cluster: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate statistics for a cluster."""
    complaints = cluster["complaints"]
    
    total = len(complaints)
    responded = sum(1 for c in complaints if c["payload"].get("has_response"))
    
    delays = [
        c["payload"]["response_delay_days"]
        for c in complaints
        if c["payload"].get("response_delay_days") is not None
    ]
    
    avg_delay = sum(delays) / len(delays) if delays else None
    
    sources = list(set(c["payload"]["source"] for c in complaints))
    
    timestamps = [
        datetime.fromisoformat(c["payload"]["timestamp"])
        for c in complaints
    ]
    
    return {
        "complaint_count": total,
        "response_count": responded,
        "avg_response_delay_days": avg_delay,
        "sources": sources,
        "date_range": {
            "earliest": min(timestamps).isoformat(),
            "latest": max(timestamps).isoformat()
        }
    }
