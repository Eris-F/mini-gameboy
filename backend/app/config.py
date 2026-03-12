from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://cantina:cantina@localhost:5432/cantina"
    jwt_secret: str = "dev-only-change-in-production-min-32-chars"
    jwt_algorithm: str = "HS256"
    jwt_expire_days: int = 30
    cors_origins: list[str] = ["http://localhost:5173"]
    auto_seed: bool = False
    debug: bool = False
    seed_admin_code: str = "ADMIN-CANTINA"
    seed_invite_code: str = "SOFIA-ARCADE"

    model_config = {"env_prefix": "CANTINA_"}


settings = Settings()
