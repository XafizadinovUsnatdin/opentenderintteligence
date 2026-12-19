import asyncio
import importlib.util
import os
import sys
from pathlib import Path

import uvicorn
from dotenv import load_dotenv


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    load_dotenv(".env")
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        archive_url = os.environ.get("TENDER_ARCHIVE_DATABASE_URL", "")
        if archive_url and not importlib.util.find_spec("asyncpg") and importlib.util.find_spec("psycopg"):
            os.environ["TENDER_ARCHIVE_DATABASE_URL"] = (
                archive_url.replace("postgresql+asyncpg://", "postgresql+psycopg://", 1)
                .replace("postgresql://", "postgresql+psycopg://", 1)
            )
    uvicorn.run("main:app", host="127.0.0.1", port=8000)
