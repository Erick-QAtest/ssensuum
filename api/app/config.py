from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./ssensuum.db"
    web_origin: str = "http://localhost:3000"
    # URL pública del sitio: se usa para los regresos y el webhook de Mercado Pago.
    public_base_url: str = "http://localhost:3000"
    mp_access_token: str = ""
    # Las credenciales de prueba nuevas empiezan con APP_USR igual que las reales:
    # con esto se fuerza el checkout de pruebas (sandbox) de Mercado Pago.
    mp_sandbox: bool = False
    # Canal con el que recepción escribe a los clientes (pedir calificación): "sms" o "whatsapp".
    # Si el WhatsApp del club se bloquea, se deja en "sms" y el flujo sigue igual con un clic.
    contact_channel: str = "sms"
    # Carpeta del repositorio de documentos de recursos humanos (contratos, identificaciones…).
    hr_files_dir: str = "./storage/rh"
    # Fotos del equipo que se suben desde Recursos humanos; se sirven en /therapists/{id}/photo.
    team_photos_dir: str = "./storage/equipo"
    # Fotos de las zonas del club para el checklist de Operación; se sirven bajo /admin/ops.
    ops_photos_dir: str = "./storage/operacion"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
