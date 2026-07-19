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

    # SMTP Email Settings
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""         # Your Gmail address e.g. yourapp@gmail.com
    smtp_password: str = ""     # Gmail App Password (16-char, no spaces)
    smtp_from_name: str = "LinkAuto AI"

    frontend_url: str = "http://localhost:5173"  # Frontend URL for OAuth redirects




    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False
    )


settings = Settings()