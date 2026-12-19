from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    gemini_api_key: str
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "agentdb"
    db_user: str = "postgres"
    db_password: str
    db_schema: str = "public"
    cors_origins: str = "http://localhost:3000"
    data_dir: str = "data"
    output_dir: str = "output"
    max_upload_mb: int = 25
    max_query_rows: int = 500
    sql_timeout_ms: int = 15000

    @property
    def project_root(self) -> Path:
        return Path(__file__).resolve().parent.parent

    @property
    def data_path(self) -> Path:
        p = (self.project_root / self.data_dir).resolve()
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def output_path(self) -> Path:
        p = (self.project_root / self.output_dir).resolve()
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def cors_origin_list(self) -> list[str]:
        return [x.strip() for x in self.cors_origins.split(",") if x.strip()]


settings = Settings()
