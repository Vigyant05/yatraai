from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests, os, json, logging, re
from google.cloud import secretmanager, firestore
import vertexai
from vertexai.generative_models import GenerativeModel

# ---------------------
# Config
# ---------------------
PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", "innoyatra")
REGION = "asia-south1"
MAPS_SECRET_NAME = "maps-api-key"
WEATHER_SECRET_NAME = "weather-api-key"

app = FastAPI(title="Inno_YatraAI Backend")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------
# Load Secrets
# ---------------------
def get_secret(secret_id: str) -> str:
    client = secretmanager.SecretManagerServiceClient()
    name = f"projects/{PROJECT_ID}/secrets/{secret_id}/versions/latest"
    response = client.access_secret_version(request={"name": name})
    return response.payload.data.decode("UTF-8")

try:
    MAPS_API_KEY = get_secret(MAPS_SECRET_NAME)
    WEATHER_API_KEY = get_secret(WEATHER_SECRET_NAME)
except Exception as e:
    raise RuntimeError(f"Failed to load secrets: {e}")

# ---------------------
# Firestore setup
# ---------------------
db = firestore.Client(project=PROJECT_ID)

# ---------------------
# Request Model
# ---------------------
class PlanRequest(BaseModel):
    destination: str
    days: int
    budget: int
    interests: list
    start_date: str
    return_date: str
    language: str = "en"

# ---------------------
# Fetch POIs
# ---------------------
def fetch_pois(destination: str, interests: list):
    query = f"{','.join(interests)} in {destination}"
    url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
    params = {"query": query, "key": MAPS_API_KEY}
    resp = requests.get(url, params=params).json()
    return resp.get("results", [])[:10]

# ---------------------
# Weather functions
# ---------------------
def get_coordinates(city: str):
    geo_url = "https://maps.googleapis.com/maps/api/geocode/json"
    params = {"address": city, "key": MAPS_API_KEY}
    res = requests.get(geo_url, params=params)
    if res.status_code == 200:
        results = res.json().get("results", [])
        if results:
            loc = results[0]["geometry"]["location"]
            return loc["lat"], loc["lng"]
    logger.warning(f"Failed to get coordinates for {city}: {res.text}")
    return None, None

def fetch_weather(destination: str, days: int = 7) -> dict:
    lat, lon = get_coordinates(destination)
    if not lat or not lon:
        return {"error": f"Could not determine coordinates for {destination}"}

    url = "https://weather.googleapis.com/v1/forecast/days:lookup"
    params = {"key": WEATHER_API_KEY, "location.latitude": lat, "location.longitude": lon, "days": days}

    try:
        res = requests.get(url, params=params)
        if res.status_code != 200:
            return {"error": f"Weather API failed: {res.text}"}
        data = res.json().get("forecastDays", [])
        forecast_summary = []
        for day in data[:days]:
            date = day.get("displayDate", {})
            date_str = f"{date.get('year')}-{date.get('month'):02d}-{date.get('day'):02d}"
            forecast_summary.append({
                "date": date_str,
                "day_condition": day.get("daytimeForecast", {}).get("weatherCondition", {}).get("description", {}).get("text", "Unknown"),
                "night_condition": day.get("nighttimeForecast", {}).get("weatherCondition", {}).get("description", {}).get("text", "Unknown"),
                "temp_high": day.get("maxTemperature", {}).get("degrees"),
                "temp_low": day.get("minTemperature", {}).get("degrees"),
                "precipitation_chance": (
                    day.get("daytimeForecast", {}).get("precipitation", {}).get("probability", {}).get("percent") or
                    day.get("nighttimeForecast", {}).get("precipitation", {}).get("probability", {}).get("percent") or "N/A"
                )
            })
        return {"forecast": forecast_summary}
    except Exception as e:
        logger.error(f"Failed to fetch weather: {e}")
        return {"error": str(e)}

# ---------------------
# Vertex AI itinerary generation
# ---------------------
def generate_itinerary(req: PlanRequest, pois: list, forecast: dict) -> dict:
    vertexai.init(project=PROJECT_ID, location=REGION)
    model = GenerativeModel("gemini-1.5-pro")

    per_day_budget = req.budget // req.days
    forecast_json = json.dumps(forecast)

    # Point-wise prompt with day-wise details and weather last
    prompt = f"""
SYSTEM: You are a professional travel agent. Generate valid JSON only. ALL JSON FIELD VALUES (including hotel names, descriptions, activity descriptions, meal names, city names, etc.) AND THE ai_message MUST BE IN THE USER'S REQUESTED LANGUAGE: {req.language}. DO NOT USE ENGLISH IF ANOTHER LANGUAGE IS REQUESTED. Use detailed point-wise descriptions for each day, including meals, activities, spending, and local tips. Include hotels within budget. Weather should be summarized at the end.
TASKS:
1. Generate valid JSON itinerary only.
2. All output (ai_message, hotel descriptions, daily activities, city names, meal names, etc.) and ALL JSON FIELD VALUES must be in the user's requested language: {req.language}.
3. Include exactly 5 hotel suggestions under the user's budget and provide the respective hotel Google Search links for direct access.
4. For POIs and activities, include a "link" field with Google Maps URL.
5. The "ai_message" should be a detailed, friendly travel guide-style point-wise explanation including Weather Insights, all in {req.language}.
6. Each day's activities should have morning, afternoon, night slots with detailed descriptions.
7. Each day's explanation should be in numbered points.
8. DO NOT include any English text or field values if {req.language} is not English.
FORMAT STRICTLY:
{{
  "itinerary": {{
    "destination": "{req.destination}",
    "days": {req.days},
    "per_day_budget": {per_day_budget},
    "total_budget": {req.budget},
    "weather": {forecast_json},
    "hotels": [
      {{
        "name": "Hotel Name in {req.language}",
        "description": "Short description in {req.language}",
        "link": "https://..."
      }}
    ],
    "cities": [
      {{
        "date": "YYYY-MM-DD",
        "activities": [
          {{
            "time": "Morning",
            "description": "Detailed activity in {req.language}",
            "location": "Place name in {req.language}",
            "link": "https://maps.google.com/?q=..."
          }}
        ],
        "meals": [
          "Restaurant suggestion (budget friendly, name in {req.language}) separate it for morning, afternoon, night"
        ],
        "spending": {{
          "food": 0,
          "transport": 0,
          "activities": 0,
          "other": 0,
          "total": 0
        }}
      }}
    ]
  }},
  "ai_message": "Provide a day-wise itinerary in numbered points for each day, ending with a Weather Insights section. (avoid dates in the weather Insights Section) All text and JSON values must be in {req.language}."
}}

USER INPUT:
Destination={req.destination}, Days={req.days}, Interests={req.interests}, Start={req.start_date}, Return={req.return_date}, Budget={req.budget}, POIs={pois}
"""

    response = model.generate_content([prompt])
    logger.info(f"Raw model response: {response.text}")

    # ---------------------
    # Robust JSON parsing
    # ---------------------
    raw_text = response.text
# Fix common invalid "time": "Evening": "Description" errors
    raw_text = re.sub(
        r'"time":\s*"([^"]+)":\s*"([^"]+)"',
        r'"time": "\1", "description": "\2"',
        raw_text
    )

    # Remove code fences if any
    if raw_text.startswith("```"):
        raw_text = raw_text.split("\n", 1)[1]
    if raw_text.endswith("```"):
        raw_text = raw_text.rsplit("```", 1)[0]

    # Extract JSON block with regex
    match = re.search(r'\{.*\}', raw_text, re.DOTALL)
    if not match:
        return {
            "itinerary": {"error": "No JSON found in AI response"},
            "ai_message": "Sorry, the AI did not return a valid itinerary."
        }

    try:
        result = json.loads(match.group(0))
        if "ai_message" not in result or not result["ai_message"].strip():
            result["ai_message"] = f"Exciting plans for {req.destination} are ready! Check the itinerary."
        return result
    except json.JSONDecodeError as e:
        logger.error(f"JSON parsing failed: {e}, Raw response: {raw_text}")
        return {
            "itinerary": {"error": "Invalid JSON from AI"},
            "ai_message": "Sorry, could not parse AI itinerary. Try again."
        }

# ---------------------
# Endpoint: Plan Trip
# ---------------------
@app.post("/plan_trip")
def plan_trip(req: PlanRequest):
    try:
        pois = fetch_pois(req.destination, req.interests)
        forecast = fetch_weather(req.destination, req.days)
        result = generate_itinerary(req, pois, forecast)

        # Save to Firestore
        doc_ref = db.collection("itineraries").add({
            "request": req.dict(),
            "itinerary": result.get("itinerary", {}),
        })

        return {
            "ai_message": result.get("ai_message", "No detailed plan available."),
            "itinerary": result.get("itinerary", {}),
            "doc_id": doc_ref[1].id,
        }
    except Exception as e:
        logger.error(f"Error in plan_trip: {e}")
        raise HTTPException(status_code=500, detail=str(e))
