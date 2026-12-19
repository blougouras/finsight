from fastapi import FastAPI
from sqlalchemy import text

from app.db import engine
from app.routers import auth, categories, transactions

app = FastAPI(title="FinSight API")
app.include_router(auth.router)
app.include_router(categories.router)
app.include_router(transactions.router)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/health/db")
def health_db():
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"db": "ok"}