from typing import List, Dict, Any, Optional
from datetime import datetime

from app.clustering import cluster_complaints, get_cluster_stats, get_cluster_by_id
from app.config import get_settings
from app.schemas import ClusterSummary, ClusterDetail, Complaint, SilenceOverview

settings = get_settings()


def calculate_silence_score(
    complaint_count: int,
    response_count: int,
    avg_delay_days: Optional[float]
) -> float:
    """
    Calculate silence score based on:
    - Number of complaints (more = worse)
    - Response count (fewer = worse)
    - Average response delay (longer = worse)
    
    Formula: (complaints × avg_delay) / (responses + 1)
    
    If no responses exist and no delay data, use a penalty multiplier.
    """
    if avg_delay_days is None:
        # No responses at all - use high penalty
        avg_delay_days = 30.0  # Assume 30 days as unresponsive penalty
    
    score = (complaint_count * avg_delay_days) / (response_count + 1)
    return round(score, 2)


def get_silence_level(score: float) -> str:
    """Map silence score to human-readable level."""
    if score >= settings.silence_medium:
        return "High"
    elif score >= settings.silence_low:
        return "Medium"
    return "Low"


def analyze_clusters() -> List[ClusterSummary]:
    """Run full analysis: cluster + compute silence scores."""
    clusters = cluster_complaints()
    results = []
    
    for cluster in clusters:
        stats = get_cluster_stats(cluster)
        
        silence_score = calculate_silence_score(
            stats["complaint_count"],
            stats["response_count"],
            stats["avg_response_delay_days"]
        )
        
        silence_level = get_silence_level(silence_score)
        
        summary = ClusterSummary(
            cluster_id=cluster["cluster_id"],
            representative_text=cluster["representative_text"][:200],
            complaint_count=stats["complaint_count"],
            response_count=stats["response_count"],
            avg_response_delay_days=stats["avg_response_delay_days"],
            silence_score=silence_score,
            silence_level=silence_level,
            sources=stats["sources"],
            date_range=stats["date_range"]
        )
        results.append(summary)
    
    # Sort by silence score descending
    results.sort(key=lambda x: x.silence_score, reverse=True)
    return results


def get_cluster_detail(cluster_id: str) -> Optional[ClusterDetail]:
    """Get detailed view of a specific cluster."""
    cluster = get_cluster_by_id(cluster_id)
    
    if not cluster:
        return None
    
    stats = get_cluster_stats(cluster)
    silence_score = calculate_silence_score(
        stats["complaint_count"],
        stats["response_count"],
        stats["avg_response_delay_days"]
    )
    
    complaints = []
    for c in cluster["complaints"]:
        payload = c["payload"]
        complaint = Complaint(
            id=c["id"],
            text=payload["text"],
            timestamp=datetime.fromisoformat(payload["timestamp"]),
            source=payload["source"],
            response_text=payload.get("response_text"),
            response_timestamp=datetime.fromisoformat(payload["response_timestamp"]) if payload.get("response_timestamp") else None,
            has_response=payload.get("has_response", False),
            response_delay_days=payload.get("response_delay_days")
        )
        complaints.append(complaint)
    
    return ClusterDetail(
        cluster_id=cluster["cluster_id"],
        representative_text=cluster["representative_text"],
        complaint_count=stats["complaint_count"],
        response_count=stats["response_count"],
        avg_response_delay_days=stats["avg_response_delay_days"],
        silence_score=silence_score,
        silence_level=get_silence_level(silence_score),
        sources=stats["sources"],
        date_range=stats["date_range"],
        complaints=complaints
    )


def get_overview() -> SilenceOverview:
    """Get high-level silence statistics."""
    summaries = analyze_clusters()
    
    total_complaints = sum(s.complaint_count for s in summaries)
    total_responses = sum(s.response_count for s in summaries)
    
    high = sum(1 for s in summaries if s.silence_level == "High")
    medium = sum(1 for s in summaries if s.silence_level == "Medium")
    low = sum(1 for s in summaries if s.silence_level == "Low")
    
    response_rate = total_responses / total_complaints if total_complaints > 0 else 0
    
    # Calculate average response delay across all clusters
    delays = [s.avg_response_delay_days for s in summaries if s.avg_response_delay_days is not None]
    avg_delay = sum(delays) / len(delays) if delays else None
    
    return SilenceOverview(
        total_complaints=total_complaints,
        total_responses=total_responses,
        total_clusters=len(summaries),
        high_silence_count=high,
        medium_silence_count=medium,
        low_silence_count=low,
        avg_response_rate=round(response_rate, 3),
        avg_response_delay_days=round(avg_delay, 2) if avg_delay else None
    )


def filter_clusters(
    clusters: List[ClusterSummary],
    silence_level: Optional[str] = None,
    source: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None
) -> List[ClusterSummary]:
    """Filter clusters by various criteria."""
    filtered = clusters
    
    if silence_level:
        filtered = [c for c in filtered if c.silence_level == silence_level]
    
    if source:
        filtered = [c for c in filtered if source in c.sources]
    
    if start_date:
        filtered = [
            c for c in filtered
            if datetime.fromisoformat(c.date_range["latest"]) >= start_date
        ]
    
    if end_date:
        filtered = [
            c for c in filtered
            if datetime.fromisoformat(c.date_range["earliest"]) <= end_date
        ]
    
    return filtered
