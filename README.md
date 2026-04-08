# Yatra AI - Advanced Agentic Travel Planning Platform

Yatra AI is a comprehensive, AI-driven travel planning application designed to generate personalized and highly detailed travel itineraries. By leveraging Google Cloud Vertex AI (Gemini 2.5) alongside real-time data from Google Maps and Google Weather APIs, Yatra AI creates customized travel plans that include structured daily activities, hotel recommendations, dining options, and up-to-date weather forecasts, precisely aligned with user preferences and budget.

## Project Screenshots

<!-- Add your screenshots here -->
![Dashboard / Travel Form](https://github.com/user-attachments/assets/58f2adc7-f1fa-47f3-9cf7-5d0c41c49013)
*Figure 1: Main Dashboard and Travel Input Form*

![Generated Itinerary](https://github.com/user-attachments/assets/c11b37d5-f6e7-47eb-9d90-5126aa3e4ac7)
*Figure 2: AI-Generated Personalized Itinerary*

![Travel History](https://github.com/user-attachments/assets/3ce4fcf9-00af-4d93-bd9e-7963b4198e86)
*Figure 3: Secure Travel History and Itinerary Management*

![Weather Insights](https://github.com/user-attachments/assets/7cb55cad-fc4f-4d86-9f97-d851e158ce61g)
*Figure 4: Integrated Weather Forecast and Insights*
---

## Key Features

| Feature | Description |
| :--- | :--- |
| **Agentic AI Planning** | Utilizes Google Vertex AI (Gemini 2.5 Pro/Flash) to logically synthesize human-like, multi-day travel plans rapidly. |
| **Multi-Language Support** | Full support for 9 languages (English, Hindi, Spanish, French, German, Japanese, Arabic, Tamil, Marathi) for both the UI and generated plans. |
| **Real-Time POI Data** | Integrates Google Maps API to fetch authenticated geographic locations, enabling valid Google Maps links for hotels, restaurants, and attractions. |
| **Weather Integration** | Fetches live Google Weather forecasts for the specified destination to ensure the itinerary adapts to expected climatic conditions. |
| **User Authentication** | Secure authentication via Supabase allows users to securely save, view, and manage their travel history across multiple sessions. |
| **PDF Export** | Seamlessly converts the final itinerary into a beautifully formatted PDF document for offline access. |
| **Modern Architecture Ui** | A responsive React + Vite frontend employing a Glassmorphism design system, dark/light mode context, and micro-animations. |

---

## System Architecture and Workflow

Yatra AI operates on a modern decoupled architecture that bridges user intent with AI intelligence:

1. **User Input Collection**: The React frontend collects destination metrics, date ranges, budget constraints, and specific traveler interests (e.g., "Culinary", "Adventure").
2. **Contextual Data Aggregation**: The FastAPI backend asynchronously fetches "Points of Interest" (POIs) using the Google Maps API and date-specific weather forecasts via the Google Weather API.
3. **Structured Prompt Engineering**: A dynamic, system-level prompt is constructed, securely injecting the aggregated real-world constraints and user preferences.
4. **AI Inference Pipeline**: Google Cloud Vertex AI (Gemini) processes this context to yield a strictly formatted JSON representation of a day-by-day itinerary.
5. **Validation and Delivery**: The backend parses and ensures data integrity (e.g., confirming structural adherence) before passing the response back to the client UI.
6. **Persistence**: The itinerary is securely saved into a Supabase PostgreSQL instance using Row Level Security (RLS) bound to the authenticated user's session.

---

## Prerequisites

Before deploying or running this project locally, ensure the following tools are installed in your environment:

*   **Node.js** (v18.0.0 or higher recommended)
*   **Python** (v3.10.0 or higher)
*   **Google Cloud CLI (gcloud)** - Required for Vertex AI authentication
*   **Git**

---

## Detailed Setup Instructions

### 1. Repository Setup

```bash
git clone <repository-url>
cd yatraai
```

### 2. Backend API Setup (Python/FastAPI)

#### macOS / Linux environments:
```bash
cd backend
python3 -m venv yatra_env
source yatra_env/bin/activate
pip install -r requirements.txt
```

#### Windows environments:
```powershell
cd backend
python -m venv yatra_env
yatra_env\Scripts\activate
pip install -r requirements.txt
```

### 3. Frontend UI Setup (React/Vite)

```bash
# Open a second terminal window
cd frontend
npm install
```

### 4. Google Cloud Platform (GCP) Configuration

Yatra AI relies on Google Cloud Vertex AI and Google Maps APIs.

1. **Create a Project**: Navigate to the [Google Cloud Console](https://console.cloud.google.com/) and create a new project.
2. **Enable APIs**: From the API Library, enable the following services:
   - **Vertex AI API** (For the Gemini Large Language Model)
   - **Places API (New)** (For locations and POIs)
   - **Geocoding API** (For coordinate resolution)
   - **Weather API** (For forecasting data)
3. **Authenticate your local CLI**:
   Open a terminal and authenticate your Google Account so the backend environment can access the Vertex AI project securely.
   ```bash
   gcloud auth application-default login
   ```

### 5. Supabase Database Configuration

To enable identity management and data persistence, a Supabase project is required.

1. Create a new organization and project at [Supabase](https://supabase.com/).
2. Navigate to **Authentication > Providers** and ensure the **Email** provider is enabled.
3. Execute the database migration:
   - Locate the `backend/database_setup.sql` file in this repository.
   - Navigate to the **SQL Editor** within your Supabase dashboard.
   - Paste the SQL contents and execute it. This script automatically generates the `traveller_profiles` and `travel_history` tables and configures secure Row Level Security (RLS) policies.

---

## Environment Variable Configuration

To link the application to your cloud providers, create the following `.env` files.

### Backend Configurations
Create a `.env` file within the `/backend` directory:

```env
# Google Cloud Configuration
GCP_PROJECT_ID=your_gcp_project_id
GCP_LOCATION=us-central1
GEMINI_MODEL=gemini-2.5-pro

# Google APIs Config (For Maps, Places, & Weather)
MAPS_API_KEY=your_google_maps_api_key
WEATHER_API_KEY=your_google_maps_api_key

# Supabase Authentication & Database Configuration
SUPABASE_URL=https://your_project_ref.supabase.co
SUPABASE_SERVICE_KEY=your_supabase_service_role_secret_key # Note: Use the 'service_role' key to bypass RLS for server-side insertions.
```

### Frontend Configurations
Create a `.env` file within the `/frontend` directory:

```env
VITE_SUPABASE_URL=https://your_project_ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_public_key
```

---

## Running the Application

The application requires two active terminal sessions for local development.

### Terminal 1: Backend Server
```bash
cd backend
source yatra_env/bin/activate  # (Use yatra_env\Scripts\activate on Windows)
uvicorn main:app --reload --port 8000
```

### Terminal 2: Frontend Server
```bash
cd frontend
npm run dev
```

The application will be accessible via your browser at: **`http://localhost:5173`**

---

## Project Directory Structure

```text
yatraai/
├── backend/                # Python FastAPI Backend Architecture
│   ├── main.py             # Core API logic, routing, and Vertex AI orchestration
│   ├── database_setup.sql  # Supabase PostgreSQL schema and RLS policies
│   ├── yatra_env/          # Local Python Virtual Environment isolated dependencies
│   └── requirements.txt    # Python package manifest
├── frontend/               # React + Vite Client Architecture
│   ├── src/
│   │   ├── App.jsx         # Primary Application Component & UI State
│   │   ├── AuthPage.jsx    # Identity UI & Supabase Connectors
│   │   └── api/            # Local abstract service connectors
│   └── public/             # Served static assets
└── README.md               # Primary project documentation
```

## Contributing

Contributions, issues, and feature requests are highly welcomed. Please feel free to check the issues page or submit a Pull Request to improve the platform.
