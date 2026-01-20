from qdrant_client import QdrantClient
from qdrant_client.http import models
from app.config import get_settings
import os

settings = get_settings()

_client: QdrantClient = None


def get_qdrant_client() -> QdrantClient:
    global _client
    if _client is None:
        # Try to connect to Docker Qdrant, fallback to in-memory
        try:
            _client = QdrantClient(
                host=settings.qdrant_host,
                port=settings.qdrant_port,
                timeout=2
            )
            _client.get_collections()  # Test connection
        except Exception:
            print("Qdrant server not available, using in-memory mode")
            _client = QdrantClient(":memory:")
    return _client


def init_collection(vector_size: int = 384):
    """Initialize the complaints collection if it doesn't exist."""
    client = get_qdrant_client()
    collections = client.get_collections().collections
    exists = any(c.name == settings.collection_name for c in collections)
    
    if not exists:
        client.create_collection(
            collection_name=settings.collection_name,
            vectors_config=models.VectorParams(
                size=vector_size,
                distance=models.Distance.COSINE
            )
        )
        print(f"Created collection: {settings.collection_name}")
    else:
        print(f"Collection {settings.collection_name} already exists")


def delete_collection():
    """Delete the complaints collection."""
    client = get_qdrant_client()
    try:
        client.delete_collection(collection_name=settings.collection_name)
        print(f"Deleted collection: {settings.collection_name}")
    except Exception:
        pass
