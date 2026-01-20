import os
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    qdrant_host: str = "localhost"
    qdrant_port: int = 6333
    embedding_model: str = "all-MiniLM-L6-v2"
    collection_name: str = "complaints"
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    
    # Clustering params
    similarity_threshold: float = 0.75
    
    # Silence score thresholds
    silence_low: float = 10.0
    silence_medium: float = 50.0

    class Config:
        env_file = ".env"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
