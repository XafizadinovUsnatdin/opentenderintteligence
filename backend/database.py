import os
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

# URL from docker-compose.yml environment
# For example: postgresql://tenderai:tenderai@postgres:5432/tenderai
DB_URL = os.getenv("TENDER_ARCHIVE_DATABASE_URL")
if not DB_URL:
    db_user = os.getenv("POSTGRES_USER", "tenderai")
    db_password = os.getenv("POSTGRES_PASSWORD", "tenderai")
    db_host = os.getenv("POSTGRES_HOST", "postgres")
    db_port = os.getenv("POSTGRES_PORT", "5432")
    db_name = os.getenv("POSTGRES_DB", "tenderai")
    DB_URL = f"postgresql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"

# Convert DB_URL for SQLAlchemy asyncpg driver if necessary
if DB_URL.startswith("postgresql://"):
    DB_URL = DB_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

engine = create_async_engine(
    DB_URL,
    echo=False,
    pool_size=10,
    max_overflow=40,
    pool_timeout=60,
)

async_session_maker = async_sessionmaker(
    engine, expire_on_commit=False, class_=AsyncSession
)

class Database:
    async def connect(self):
        # The engine manages connections automatically
        pass

    async def disconnect(self):
        await engine.dispose()

db = Database()

async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_maker() as session:
        yield session
