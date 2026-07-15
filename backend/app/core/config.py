from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str
    app_version: str
    debug: bool
    secret_key: str
    algorithm: str
    access_token_expire_minutes: int

    database_url: str

    secret_key: str

    groq_api_key: str = ""

    linkedin_client_id: str = ""
    linkedin_client_secret: str = ""

    redis_host: str = "localhost"
    pollinations_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    public_base_url: str = "http://localhost:8000"
    huggingface_api_key: str = ""
    huggingface_model: str = "black-forest-labs/FLUX.1-schnell"




    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False
    )


settings = Settings()