import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.database import Base, get_db
from app.main import app
from app.models import Completion, Config, InviteCode, Player, Score  # noqa: F401

# Use SQLite for tests (avoids Docker dependency)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

engine = create_async_engine(TEST_DATABASE_URL, echo=False)
TestSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


@event.listens_for(engine.sync_engine, "connect")
def _set_sqlite_pragma(dbapi_conn, connection_record):
    """Enable foreign keys in SQLite."""
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


@pytest.fixture(autouse=True)
async def setup_db():
    """Create all tables before each test, drop after."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        # Disable FK checks during drop to avoid ordering issues
        await conn.execute(text("PRAGMA foreign_keys=OFF"))
        await conn.run_sync(Base.metadata.drop_all)
        await conn.execute(text("PRAGMA foreign_keys=ON"))


@pytest.fixture
async def db():
    """Provide a test database session."""
    async with TestSessionLocal() as session:
        yield session


@pytest.fixture
async def override_get_db():
    """Override the get_db dependency for test client."""

    async def _override():
        async with TestSessionLocal() as session:
            yield session

    app.dependency_overrides[get_db] = _override
    yield
    app.dependency_overrides.clear()


@pytest.fixture
async def client(override_get_db):
    """Async HTTP test client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


async def create_test_player(
    display_name: str = "TestPlayer",
    invite_code: str = "TEST-CODE",
    is_admin: bool = False,
) -> Player:
    """Helper to create a player directly in the DB."""
    async with TestSessionLocal() as session:
        # Ensure invite code exists
        from sqlalchemy import select

        result = await session.execute(
            select(InviteCode).where(InviteCode.code == invite_code)
        )
        ic = result.scalar_one_or_none()
        if ic is None:
            ic = InviteCode(code=invite_code, max_uses=10)
            session.add(ic)
            await session.flush()

        player = Player(
            display_name=display_name,
            invite_code_used=invite_code,
            is_admin=is_admin,
        )
        session.add(player)
        ic.current_uses += 1
        await session.flush()
        await session.commit()
        # Detach before returning
        player_id = player.id

    # Re-fetch to get a clean object
    async with TestSessionLocal() as session:
        result = await session.execute(select(Player).where(Player.id == player_id))
        return result.scalar_one()


async def seed_test_config() -> None:
    """Seed config values for tests. Idempotent."""
    async with TestSessionLocal() as session:
        from sqlalchemy import select

        for cfg in [
            Config(key="birthday_message", value="Happy Birthday Sofia!"),
            Config(
                key="score_limits",
                value={
                    "1": 999999, "2": 999999, "3": 999999,
                    "4": 999999, "5": 999999, "6": 999999, "7": 999999,
                },
            ),
            Config(
                key="min_durations",
                value={
                    "1": 10, "2": 10, "3": 10,
                    "4": 10, "5": 10, "6": 10, "7": 10,
                },
            ),
        ]:
            result = await session.execute(
                select(Config).where(Config.key == cfg.key)
            )
            if result.scalar_one_or_none() is None:
                session.add(cfg)
        await session.commit()
