from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class ComplaintBase(BaseModel):
    text: str
    timestamp: datetime
    source: str
    response_text: Optional[str] = None
    response_timestamp: Optional[datetime] = None


class ComplaintCreate(ComplaintBase):
    pass


class Complaint(ComplaintBase):
    id: str
    has_response: bool = False
    response_delay_days: Optional[float] = None

    class Config:
        from_attributes = True


class ComplaintIngest(BaseModel):
    complaints: List[ComplaintCreate]


class ClusterSummary(BaseModel):
    cluster_id: str
    representative_text: str
    complaint_count: int
    response_count: int
    avg_response_delay_days: Optional[float]
    silence_score: float
    silence_level: str  # Low, Medium, High
    sources: List[str]
    date_range: dict


class ClusterDetail(ClusterSummary):
    complaints: List[Complaint]
    similar_terms: List[str] = []


class SilenceOverview(BaseModel):
    total_complaints: int
    total_responses: int
    total_clusters: int
    high_silence_count: int
    medium_silence_count: int
    low_silence_count: int
    avg_response_rate: float
    avg_response_delay_days: float | None = None


class AnalyticsFilter(BaseModel):
    silence_level: Optional[str] = None
    source: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class IngestResponse(BaseModel):
    ingested_count: int
    message: str
