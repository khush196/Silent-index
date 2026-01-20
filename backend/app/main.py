from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import complaints, analytics
from app.config import get_settings

settings = get_settings()

app = FastAPI(
    title="Silence Index",
    description="Detecting public issues that are reported but systematically ignored",
    version="1.0.0"
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(complaints.router)
app.include_router(analytics.router)


@app.get("/")
async def root():
    return {
        "name": "Silence Index API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=True
    )
