# Yatra AI - Agentic Travel Planning Platform

**Yatra AI** is a cutting-edge, agentic AI travel planner designed to create personalized, comprehensive travel itineraries in seconds. By combining the power of local Large Language Models (LLMs) with real-time data from Google Maps and Weather APIs, Yatra AI delivers highly customized travel plans that include daily activities, hotel recommendations, dining spots, and weather forecasts—all tailored to your specific interests and budget.

---

## 🚀 Key Features

| Feature | Description |
| :--- | :--- |
| **🤖 Agentic AI Planning** | Uses **Ollama (Gemma2:2b / Gemma:7b)** locally to generate human-like, logical travel plans without relying on expensive cloud tokens. |
| **🌍 Multi-Language Support** | Full support for **9 languages** (English, Hindi, Spanish, French, German, Japanese, Arabic, Tamil, Marathi) for both UI and generated plans. |
| **📍 Real-Time Data** | Integrates **Google Maps API** to fetch real locations, ratings, and active links for hotels, restaurants, and attractions. |
| **☀️ Weather Integration** | Fetches live **Google Weather** forecasts for your destination to ensure your plans align with the climate. |
| **🔐 User Accounts** | Secure authentication via **Supabase** allows users to save, view, and manage their travel history across devices. |
| **📄 PDF Export** | Download your complete itinerary as a beautifully formatted **PDF** with one click. |
| **🌗 Modern UI/UX** | A sleek, responsive **React + Vite** frontend with Glassmorphism design, dark/light mode toggle, and smooth micro-animations. |

---

## 🛠️ How It Works

Yatra AI operates on a sophisticated architecture that bridges user intent with AI intelligence:

1.  **User Input**: You provide your dream destination, dates, budget, and specific interests (e.g., "Food", "Adventure").
2.  **Data Graph Construction**: The backend fetches "Points of Interest" (POIs) from Google Maps and weather forecasts for your dates to ground the AI's knowledge.
3.  **Prompt Engineering**: A dynamic, context-aware prompt is constructed, feeding the real-world data and user preferences into the local LLM.
4.  **AI Inference**: The Ollama LLM (running locally) processes this context to generate a structured, day-by-day itinerary.
5.  **Validation & Parsing**: The system validates the AI's output, ensuring all locations are real and links are valid, before sending it to the frontend.
6.  **Visualization**: The React frontend renders this data into an interactive timeline, map cards, and a downloadable format.

---

## 💻 Prerequisites

Before you begin, ensure you have the following installed:

*   **Node.js** (v18+ recommended)
*   **Python** (v3.10+)
*   **Git**
*   **Ollama** (for running the AI model)

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd inno_yatraai
```

### 2. Backend Setup (FastAPI)

#### **macOS / Linux**
```bash
cd backend
python3 -m venv yatra_env
source yatra_env/bin/activate
pip install -r requirements.txt
```

#### **Windows**
```powershell
cd backend
python -m venv yatra_env
yatra_env\Scripts\activate
pip install -r requirements.txt
```

> **Note**: If `requirements.txt` is missing, install manually: `pip install fastapi uvicorn python-dotenv requests supabase ollama pydantic python-multipart`

### 3. Frontend Setup (React + Vite)

```bash
# Open a new terminal
cd frontend
npm install
```

### 4. AI Model Setup (Ollama)

Yatra AI uses **Ollama** to run models locally.

1.  **Download & Install Ollama**: [https://ollama.com/download](https://ollama.com/download)
2.  **Start the Service**:
    ```bash
    ollama serve
    ```
3.  **Pull the Model**:
    Open a new terminal and run:
    ```bash
    # Lightweight (Faster)
    ollama pull gemma2:2b
    
    # Or High Performance (Slower, better results)
    ollama pull gemma:7b
    ```

---

## 🔐 Environment Configuration

Create a `.env` file in the `backend/` directory with the following keys:

```env
# --- Google APIs (Required for Maps & Weather) ---
MAPS_API_KEY=your_google_maps_api_key
WEATHER_API_KEY=your_google_weather_api_key

# --- Supabase (Required for Auth & History) ---
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_supabase_anon_key

# --- AI Configuration ---
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=gemma2:2b  # Change to gemma:7b if using the larger model
```

---

## 🗄️ Supabase Setup (Database)

To enable user authentication and travel history, you need to set up a Supabase project.

### 1. Create a Project
1.  Go to [Supabase](https://supabase.com/) and sign up.
2.  Create a fresh project (e.g., "Yatra AI").

### 2. Get Credentials
1.  Go to **Project Settings** > **API**.
2.  Copy the **Project URL** and **anon public key**.
3.  Add these to your `backend/.env` file.

### 3. Run Database Migration
The database schema and security policies are located in `backend/database_setup.sql`.

1.  Open the file: `backend/database_setup.sql`
2.  Copy its entire contents.
3.  Go to the **SQL Editor** in your Supabase dashboard.
4.  Paste the SQL and click **Run**.

This will create the necessary tables (`traveller_profiles`, `travel_history`) and enable Row Level Security (RLS).

---

## 🏃‍♂️ Running the Application

You will need **three** separate terminal windows running simultaneously:

### Terminal 1: AI Engine
```bash
ollama serve
```

### Terminal 2: Backend API
```bash
cd backend
# Activate env if not active
source yatra_env/bin/activate  # (Windows: yatra_env\Scripts\activate)
uvicorn main:app --reload
```

### Terminal 3: Frontend UI
```bash
cd frontend
npm run dev
```

🚀 **Access the App**: Open your browser and go to **`http://localhost:5173`**

---

## 📂 Project Structure

```
inno_yatraai/
├── backend/                # Python FastAPI Backend
│   ├── main.py             # Core API logic & AI orchestration
│   ├── yatra_env/          # Python Virtual Environment
│   └── requirements.txt    # Backend dependencies
├── frontend/               # React + Vite Frontend
│   ├── src/
│   │   ├── App.jsx         # Main Application Component
│   │   ├── AuthPage.jsx    # Authentication & User Management
│   │   └── api/            # API Service connectors
│   └── public/             # Static assets
└── README.md               # Documentation
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
