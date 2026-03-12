from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://cantina:cantina@localhost:5432/cantina"
    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_days: int = 30
    cors_origins: list[str] = ["http://localhost:5173"]

    model_config = {"env_prefix": "CANTINA_"}


settings = Settings()
