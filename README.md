🛠️ Complete Setup Guide (No Programming Experience Needed)
This guide walks you through every step. If you can install an app and copy-paste a few lines, you can do this.

Step 1 — Install the Prerequisites
You need two free tools installed on your computer:

Tool	What it does	Download link
Git	Downloads the code from GitHub	git-scm.com/downloads
Docker Desktop	Runs the app in an isolated container	docker.com/products/docker-desktop
How to install:

Click the download link for your operating system (Windows / Mac / Linux)
Run the installer — accept all default options
Restart your computer after installing Docker Desktop
Open Docker Desktop and wait until the bottom-left shows "Engine running" (green icon)
Step 2 — Download (Clone) the Code
Open Terminal (Mac/Linux) or Command Prompt (Windows)
Navigate to a folder where you want the project, e.g.:
cd Desktop
Run this command to download the code:
git clone https://github.com/YOUR_USERNAME/unified-llm-chat.git
Enter the project folder:
cd unified-llm-chat
Step 3 — Edit model_support.json (Choose Your Models)
This file tells the app which AI models are available. Open it in any text editor (Notepad, VS Code, etc.):

📁 unified-llm-chat/
   📄 model_support.json   ← open this file
The file looks like this:

json
{
    "providers": [
        {
            "name": "Azure",
            "models": [
                { "name": "gpt-4o",  "support": "full" },
                { "name": "gpt-4.1", "support": "full" }
            ]
        },
        {
            "name": "OpenRouter",
            "models": [
                { "name": "mistralai/mistral-large", "support": "full" }
            ]
        },
        {
            "name": "Local LLM",
            "models": [
                { "name": "llama3.2", "support": "full" },
                { "name": "qwen2.5",  "support": "full" }
            ]
        }
    ]
}
What to change:

To add a model: copy one of the { "name": "...", "support": "full" } lines and change the name
To remove a model: delete that line (make sure the commas stay correct)
If you only have an Azure key, you can delete the OpenRouter and Local LLM sections entirely
IMPORTANT

Make sure the JSON is valid! If you're unsure, paste it into jsonlint.com to check.

Step 4 — Create the .env File (Your Secret Keys)
The .env file holds your private API keys. This file is never uploaded to GitHub.

In the project root folder (unified-llm-chat/), create a new file called exactly .env
Open it in a text editor and paste the following template:
env
# ──────────────────────────────────────────────
# AZURE OPENAI (Required if using Azure models)
# ──────────────────────────────────────────────
AZURE_OPENAI_ENDPOINT=https://YOUR-RESOURCE-NAME.openai.azure.com/
AZURE_OPENAI_API_KEY=your-azure-api-key-here
AZURE_OPENAI_API_VERSION=2024-12-01-preview
AZURE_OPENAI_DEPLOYMENT=gpt-4o
# ──────────────────────────────────────────────
# OPENROUTER (Required if using OpenRouter models)
# ──────────────────────────────────────────────
OPENROUTER_API_KEY=your-openrouter-api-key-here
Where to get these keys:

Provider	How to get a key
Azure OpenAI	Go to portal.azure.com → Create an "Azure OpenAI" resource → Go to Keys and Endpoint → Copy Key 1 and the Endpoint
OpenRouter	Go to openrouter.ai → Sign up → Go to Keys → Create a new key
Local LLM (Ollama)	No key needed! Install Ollama, then run ollama pull llama3.2 in your terminal
Replace the placeholder values (your-azure-api-key-here, etc.) with your real keys
Save the file
CAUTION

Never share your .env file or post your API keys publicly! They give access to your paid AI accounts.

NOTE

Your project's connect1.py loads the .env from C:\.env. For the Docker setup, the .env in the project root is used instead (via docker-compose.yml). Both approaches work — Docker uses the project-level file automatically.

Step 5 — Run the App with Docker
Make sure Docker Desktop is running (green "Engine running" icon)
Open your terminal in the project folder
Run this single command:
bash
docker compose up --build
What happens:

Docker downloads Python, Node.js, and all dependencies automatically
It builds the backend (FastAPI) and frontend (React) containers
The backend starts on port 8000, the frontend on port 8081
You'll see logs scrolling — wait until you see:
unified-llm-backend    | INFO:     Uvicorn running on http://0.0.0.0:8000
unified-chat-frontend  | ... ready ...
Step 6 — Open and Use the App
Open your web browser
Go to: http://localhost:8081
You'll see the Unified Chat UI
Select a provider (Azure, OpenRouter, or Local LLM)
Select a model from the dropdown
Type a message and hit Send — the AI will respond! 🎉
Step 7 — Stopping the App
To stop the app, go back to your terminal and press:

Ctrl + C
To fully clean up:

bash
docker compose down
🔧 Troubleshooting
Problem	Solution
docker: command not found	Make sure Docker Desktop is installed and running
git: command not found	Install Git from git-scm.com
App says "model_support.json not found"	Make sure the file is in the project root, not inside /backend
API returns errors	Double-check your .env keys — they may have expired or be incorrect
Port 8081 already in use	Change 8081:80 to 8082:80 in docker-compose.yml
Local LLM not working	Install Ollama and run ollama pull llama3.2 first
📁 Project Structure (for the curious)
unified-llm-chat/
├── .env                    ← Your secret API keys (never commit this!)
├── model_support.json      ← Configure which models appear in the UI
├── docker-compose.yml      ← Orchestrates backend + frontend containers
├── Dockerfile              ← Backend container definition
├── backend/
│   ├── main.py             ← FastAPI server with /api/chat endpoint
│   ├── config.py           ← Loads environment variables
│   ├── schemas.py          ← Request/response data models
│   └── providers/
│       ├── azure_provider.py
│       ├── openrouter_provider.py
│       └── local_disabled_provider.py
└── unified-chat-frontend/
    ├── Dockerfile           ← Frontend container (Nginx + built React)
    ├── src/
    │   ├── App.jsx          ← Main chat UI component
    │   └── styles.css       ← Styling
    └── package.json
TIP

Want to make this even easier for your audience? Consider:

Creating a 2-minute screen recording (Loom / OBS) showing the entire setup
Providing a one-click deploy button for platforms like Railway or Render
Adding a .env.example file to the repo (with placeholder values, no real keys)