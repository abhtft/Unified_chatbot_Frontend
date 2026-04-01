import os

from dotenv import load_dotenv


def load_env() -> None:
    # Prefer your global env file (same approach as `connect1.py`), but
    # fall back to project-local .env if needed.
    load_dotenv(dotenv_path=r"C:\\.env", override=False)
    load_dotenv(override=False)


load_env()




AZURE_OPENAI_ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT")
AZURE_OPENAI_API_KEY = os.getenv("AZURE_OPENAI_API_KEY")
AZURE_OPENAI_API_VERSION = os.getenv("AZURE_OPENAI_API_VERSION", "2024-12-01-preview")

# For Azure, OpenAI SDK expects `model` to be the deployment name.
# We'll treat the frontend-provided `model` as that deployment name.
AZURE_OPENAI_DEFAULT_DEPLOYMENT = os.getenv("AZURE_OPENAI_DEPLOYMENT")

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

