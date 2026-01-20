from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from datetime import datetime

from app.schemas import ClusterSummary, ClusterDetail, SilenceOverview
from app.silence_score import (
    analyze_clusters,
    get_cluster_detail,
    get_overview,
    filter_clusters
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview", response_model=SilenceOverview)
async def overview():
    """Get high-level silence statistics."""
    return get_overview()


@router.get("/clusters", response_model=List[ClusterSummary])
async def list_clusters(
    silence_level: Optional[str] = Query(None, description="Filter by silence level: Low, Medium, High"),
    source: Optional[str] = Query(None, description="Filter by complaint source"),
    start_date: Optional[str] = Query(None, description="Filter by start date (ISO format)"),
    end_date: Optional[str] = Query(None, description="Filter by end date (ISO format)")
):
    """
    Get all issue clusters with silence scores.
    Results are sorted by silence score (highest first).
    """
    clusters = analyze_clusters()
    
    # Parse dates if provided
    start_dt = datetime.fromisoformat(start_date) if start_date else None
    end_dt = datetime.fromisoformat(end_date) if end_date else None
    
    # Apply filters
    filtered = filter_clusters(
        clusters,
        silence_level=silence_level,
        source=source,
        start_date=start_dt,
        end_date=end_dt
    )
    
    return filtered


@router.get("/clusters/{cluster_id}", response_model=ClusterDetail)
async def cluster_detail(cluster_id: str):
    """Get detailed view of a specific cluster including all complaints."""
    detail = get_cluster_detail(cluster_id)
    if not detail:
        raise HTTPException(status_code=404, detail="Cluster not found")
    return detail


@router.get("/sources")
async def list_sources():
    """Get list of all complaint sources."""
    clusters = analyze_clusters()
    sources = set()
    for cluster in clusters:
        sources.update(cluster.sources)
    return {"sources": sorted(list(sources))}


@router.get("/top-silenced", response_model=List[ClusterSummary])
async def top_silenced(limit: int = Query(5, ge=1, le=20)):
    """Get top N most silenced issues."""
    clusters = analyze_clusters()
    return clusters[:limit]
