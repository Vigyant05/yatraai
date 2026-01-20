from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests, os, json, logging, re
from supabase import create_client, Client
import ollama
from dotenv import load_dotenv
from datetime import datetime, timedelta

# ---------------------
# Load .env file
# ---------------------
load_dotenv()

MAPS_API_KEY = os.getenv("MAPS_API_KEY")
WEATHER_API_KEY = os.getenv("WEATHER_API_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma2:2b")
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")

app = FastAPI(title="Yatra AI Backend")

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
# Global model variables
# ---------------------
ollama_client = None
model_available = False
model_name_global = None

# ---------------------
# Supabase setup
# ---------------------
supabase: Client = None

def initialize_supabase():
    global supabase
    try:
        if SUPABASE_URL and SUPABASE_SERVICE_KEY:
            supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)
            logger.info("✅ Supabase client initialized successfully")
            return True
        else:
            logger.error("❌ Supabase credentials missing")
            return False
    except Exception as e:
        logger.error(f"❌ Failed to initialize Supabase: {e}")
        return False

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
    user_id: str = None  # Optional user ID for saving to user's history

# ---------------------
# Fetch POIs
# ---------------------
def fetch_pois(destination: str, interests: list):
    query = f"{','.join(interests)} in {destination}"
    url = "https://maps.googleapis.com/maps/api/place/textsearch/json"
    params = {"query": query, "key": MAPS_API_KEY}
    resp = requests.get(url, params=params).json()
    return resp.get("results", [])[:10]

# Currency will be determined dynamically by the AI model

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
# Initialize Ollama Model
# ---------------------
def initialize_model():
    global ollama_client, model_available, model_name_global
    try:
        # Initialize Ollama client
        ollama_client = ollama.Client(host=OLLAMA_HOST)
        
        # Check if Ollama server is running
        try:
            models_response = ollama_client.list()
            available_models = [model['name'] for model in models_response.get('models', [])]
            logger.info(f"Available Ollama models: {available_models}")
            
            # Use only gemma2:2b model
            target_model = "gemma2:2b"

            # Use only gemma:7b model
            # target_model = "gemma:7b"
            
            if target_model in available_models:
                try:
                    model_name_global = target_model
                    
                    # Test the model with a simple prompt
                    test_response = ollama_client.chat(
                        model=target_model,
                        messages=[
                            {'role': 'user', 'content': 'Hello! Can you respond with just "OK"?'}
                        ],
                        options={'temperature': 0.1, 'num_predict': 5}
                    )
                    
                    if test_response and 'message' in test_response:
                        model_available = True
                        logger.info(f"✅ Ollama model '{target_model}' loaded and tested successfully!")
                        return True
                        
                except Exception as test_error:
                    logger.error(f"Failed to test model {target_model}: {test_error}")
                    return False
            
            # If model not found, try to pull it
            logger.info(f"Model {target_model} not found. Attempting to pull it...")
            try:
                ollama_client.pull(target_model)
                model_name_global = target_model
                model_available = True
                logger.info(f"✅ Successfully pulled and loaded {target_model}")
                return True
            except Exception as pull_error:
                logger.error(f"Failed to pull model {target_model}: {pull_error}")
                return False
                
        except Exception as connection_error:
            logger.error(f"Cannot connect to Ollama server at {OLLAMA_HOST}: {connection_error}")
            logger.error("Make sure Ollama is running with: ollama serve")
            return False
            
        logger.error("❌ No suitable Ollama models available")
        return False
        
    except Exception as e:
        logger.error(f"❌ Failed to initialize Ollama: {e}")
        return False

# ---------------------
# Gemma itinerary generation
# ---------------------
def generate_itinerary(req: PlanRequest, pois: list, forecast: dict) -> dict:
    global ollama_client, model_available, model_name_global
    
    if not model_available or not ollama_client:
        return {
            "itinerary": {"error": "Ollama model not available"},
            "ai_message": "Sorry, the AI model is not available. Please try again later."
        }

    try:
        per_day_budget = req.budget // req.days
        forecast_json = json.dumps(forecast)
        
        # Generate date list for all days
        start_date_obj = datetime.strptime(req.start_date, "%Y-%m-%d")
        dates_list = [(start_date_obj + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(req.days)]
        
        # Create structured prompt for travel planning
        system_prompt = f"""You are a travel planner. Generate ONLY valid JSON with no extra text, no markdown, no explanations outside JSON.

STRICT REQUIREMENTS:
- Respond with ONLY JSON (no ```json tags)
- Use REAL hotel names and restaurant names for {req.destination}
- Determine and use the appropriate local currency for {req.destination}
- All content in {req.language}
- Exactly 5 hotels with specific names and Google search links
- Create itinerary for ALL {req.days} days
- Daily activities: morning, afternoon, evening with SPECIFIC place names
- Restaurant suggestions with REAL restaurant names and Google links
- Focus on user interests: {', '.join(req.interests)}

Required JSON structure:
{{
  "itinerary": {{
    "destination": "{req.destination}",
    "days": {req.days},
    "per_day_budget": {per_day_budget},
    "total_budget": {req.budget},
    "currency": "DETERMINE_APPROPRIATE_CURRENCY_FOR_{req.destination.upper()}",
    "weather": {forecast_json},
    "hotels": [
      {{
        "name": "REAL hotel name (e.g. Hotel Ritz Madrid, AC Hotel by Marriott)",
        "description": "Detailed description with amenities, location, star rating in {req.language}",
        "link": "https://www.google.com/search?q=REAL_HOTEL_NAME+{req.destination.replace(' ', '+')}"
      }},
      {{
        "name": "Another REAL hotel name",
        "description": "Description with location and amenities in {req.language}",
        "link": "https://www.google.com/search?q=REAL_HOTEL_NAME+{req.destination.replace(' ', '+')}"
      }},
      {{
        "name": "Third REAL hotel name", 
        "description": "Description with details in {req.language}",
        "link": "https://www.google.com/search?q=REAL_HOTEL_NAME+{req.destination.replace(' ', '+')}"
      }},
      {{
        "name": "Fourth REAL hotel name",
        "description": "Description with amenities in {req.language}",
        "link": "https://www.google.com/search?q=REAL_HOTEL_NAME+{req.destination.replace(' ', '+')}"
      }},
      {{
        "name": "Fifth REAL hotel name",
        "description": "Description with location details in {req.language}",
        "link": "https://www.google.com/search?q=REAL_HOTEL_NAME+{req.destination.replace(' ', '+')}"
      }}
    ],
    "cities": ["""

        # Add daily entries for each day
        for i, date in enumerate(dates_list):
            day_number = i + 1
            system_prompt += f"""
      {{
        "date": "{date}",
        "day": {day_number},
        "activities": [
          {{
            "time": "Morning",
            "description": "Detailed morning activity focused on {', '.join(req.interests)}, what to expect, duration in {req.language}",
            "location": "SPECIFIC attraction/museum/place name (e.g. Prado Museum, Royal Palace, Retiro Park)",
            "link": "https://www.google.com/search?q=SPECIFIC_LOCATION_NAME+{req.destination.replace(' ', '+')}"
          }},
          {{
            "time": "Afternoon", 
            "description": "Detailed afternoon activity related to {', '.join(req.interests)}, full description in {req.language}",
            "location": "SPECIFIC place name (e.g. Plaza Mayor, Mercado San Miguel)",
            "link": "https://www.google.com/search?q=SPECIFIC_LOCATION_NAME+{req.destination.replace(' ', '+')}"
          }},
          {{
            "time": "Evening",
            "description": "Detailed evening activity considering {', '.join(req.interests)}, what to do, duration in {req.language}",
            "location": "SPECIFIC place/area name (e.g. Gran Via, Malasaña district)",
            "link": "https://www.google.com/search?q=SPECIFIC_LOCATION_NAME+{req.destination.replace(' ', '+')}"
          }}
        ],
        "restaurants": [
          {{
            "meal": "Breakfast",
            "name": "REAL restaurant name (e.g. Café Central, La Mallorquina)",
            "description": "Cuisine type, famous dishes, price range in {req.language}",
            "link": "https://www.google.com/search?q=REAL_RESTAURANT_NAME+{req.destination.replace(' ', '+')}"
          }},
          {{
            "meal": "Lunch", 
            "name": "REAL restaurant name (e.g. Sobrino de Botín, Casa Lucio)",
            "description": "Cuisine specialties, famous for, price range in {req.language}",
            "link": "https://www.google.com/search?q=REAL_RESTAURANT_NAME+{req.destination.replace(' ', '+')}"
          }},
          {{
            "meal": "Dinner",
            "name": "REAL restaurant name (e.g. DiverXO, Ramón Freixa Madrid)", 
            "description": "Cuisine type, signature dishes, ambiance in {req.language}",
            "link": "https://www.google.com/search?q=REAL_RESTAURANT_NAME+{req.destination.replace(' ', '+')}"
          }}
        ]
      }}"""
            if i < len(dates_list) - 1:  # Add comma if not last item
                system_prompt += ","

        system_prompt += f"""
    ]
  }},
  "ai_message": Give me a properly detailed itinerary description, like i am explaining an entire package to a customer.It should be a comprehensive travel guide. All content should be in {req.language}
}}
"""

        user_content = f"""Create JSON itinerary for {req.destination}, {req.days} days, budget {req.budget} (use appropriate currency for destination).
Interests: {', '.join(req.interests)}
Start date: {req.start_date}
Dates: {', '.join(dates_list)}

CRITICAL Requirements:
- Create itinerary for ALL {req.days} days ({', '.join(dates_list)})
- 5 REAL hotel names (not generic categories)
- Each day needs morning/afternoon/evening activities with SPECIFIC place names
- REAL restaurant names for each meal
- Focus activities on user interests: {', '.join(req.interests)}
- All Google search links must be specific
- All content in {req.language}
- ONLY JSON response, no other text"""

        # Use Ollama chat API
        try:
            response = ollama_client.chat(
                model=model_name_global,
                messages=[
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': user_content}
                ],
                options={
                    'temperature': 0.3,  # Lower temperature for more consistent JSON
                    'num_predict': 3000,  # Increased tokens for detailed content
                    'top_p': 0.8,
                    'repeat_penalty': 1.1
                }
            )
            
            if response and 'message' in response and 'content' in response['message']:
                response_text = response['message']['content'].strip()
                logger.info(f"Raw Ollama response: {response_text[:500]}...")
            else:
                logger.error(f"Invalid Ollama response format: {response}")
                return {
                    "itinerary": {"error": "Invalid response from AI model"},
                    "ai_message": "Sorry, received an invalid response from the AI model."
                }
                
        except Exception as ollama_error:
            logger.error(f"Ollama generation failed: {ollama_error}")
            return {
                "itinerary": {"error": f"AI generation failed: {str(ollama_error)}"},
                "ai_message": "Sorry, there was an error generating your itinerary. Please try again."
            }

        # ---------------------
        # Robust JSON parsing with multiple fallbacks
        # ---------------------
        raw_text = response_text.strip()
        
        # Remove markdown code fences
        if raw_text.startswith("```json") or raw_text.startswith("```"):
            lines = raw_text.split('\n')
            raw_text = '\n'.join(lines[1:-1]) if lines[-1].strip() == '```' else '\n'.join(lines[1:])
        
        # Clean up common formatting issues
        raw_text = re.sub(r'"time":\s*"([^"]+)":\s*"([^"]+)"', r'"time": "\1", "description": "\2"', raw_text)
        raw_text = re.sub(r',\s*}', '}', raw_text)  # Remove trailing commas
        raw_text = re.sub(r',\s*]', ']', raw_text)  # Remove trailing commas in arrays
        
        # Try to find JSON block
        json_candidates = [
            raw_text,  # Try the whole response
            re.search(r'\{.*\}', raw_text, re.DOTALL).group(0) if re.search(r'\{.*\}', raw_text, re.DOTALL) else None,
        ]
        
        for candidate in json_candidates:
            if not candidate:
                continue
                
            try:
                result = json.loads(candidate)
                # Validate required structure
                if "itinerary" in result and "ai_message" in result:
                    if not result["ai_message"].strip():
                        result["ai_message"] = f"Exciting plans for {req.destination} are ready! Check the itinerary."
                    return result
            except json.JSONDecodeError as e:
                logger.warning(f"JSON parsing attempt failed: {e}")
                continue
        
        # If all parsing attempts fail, create a fallback response
        logger.error(f"All JSON parsing failed. Raw response: {raw_text[:1000]}...")
        
        # Try to extract basic information for a minimal response
        # Generate fallback activities for all requested days
        fallback_cities = []
        for i, date in enumerate(dates_list):
            day_number = i + 1
            interest_activities = {
                "Morning": f"Day {day_number}: Explore {req.interests[i % len(req.interests)] if req.interests else 'popular attractions'} in {req.destination}",
                "Afternoon": f"Day {day_number}: Visit {req.interests[(i+1) % len(req.interests)] if len(req.interests) > 1 else 'local landmarks'} and cultural sites",
                "Evening": f"Day {day_number}: Experience {req.interests[(i+2) % len(req.interests)] if len(req.interests) > 2 else 'dining and nightlife'} scene"
            }
            
            fallback_cities.append({
                "date": date,
                "day": day_number,
                "activities": [
                    {"time": "Morning", "description": interest_activities["Morning"], "location": f"{req.destination} attractions", "link": f"https://www.google.com/search?q={req.interests[i % len(req.interests)] if req.interests else 'attractions'}+{req.destination.replace(' ', '+')}"},
                    {"time": "Afternoon", "description": interest_activities["Afternoon"], "location": f"{req.destination} cultural sites", "link": f"https://www.google.com/search?q={req.interests[(i+1) % len(req.interests)] if len(req.interests) > 1 else 'museums'}+{req.destination.replace(' ', '+')}"},
                    {"time": "Evening", "description": interest_activities["Evening"], "location": f"{req.destination} entertainment", "link": f"https://www.google.com/search?q={req.interests[(i+2) % len(req.interests)] if len(req.interests) > 2 else 'restaurants'}+{req.destination.replace(' ', '+')}"},
                ],
                "restaurants": [
                    {"meal": "Breakfast", "name": f"Breakfast Cafés in {req.destination}", "description": "Traditional morning meals and coffee", "link": f"https://www.google.com/search?q=best+breakfast+cafes+{req.destination.replace(' ', '+')}"},
                    {"meal": "Lunch", "name": f"Lunch Restaurants in {req.destination}", "description": "Local cuisine and popular dishes", "link": f"https://www.google.com/search?q=best+lunch+restaurants+{req.destination.replace(' ', '+')}"},
                    {"meal": "Dinner", "name": f"Dinner Restaurants in {req.destination}", "description": "Fine dining and local specialties", "link": f"https://www.google.com/search?q=best+dinner+restaurants+{req.destination.replace(' ', '+')}"},
                ]
            })
        
        fallback_itinerary = {
            "destination": req.destination,
            "days": req.days,
            "total_budget": req.budget,
            "currency": "USD",  # Fallback currency
            "hotels": [
                {"name": f"Top Hotels in {req.destination}", "description": "Highly rated accommodations with excellent amenities", "link": f"https://www.google.com/search?q=best+hotels+{req.destination.replace(' ', '+')}"},
                {"name": f"Budget Hotels {req.destination}", "description": "Affordable accommodation options with good reviews", "link": f"https://www.google.com/search?q=budget+hotels+{req.destination.replace(' ', '+')}"},
                {"name": f"Luxury Hotels {req.destination}", "description": "Premium 4-5 star hotels with exceptional service", "link": f"https://www.google.com/search?q=luxury+hotels+{req.destination.replace(' ', '+')}"},
                {"name": f"Boutique Hotels {req.destination}", "description": "Unique design hotels with character and style", "link": f"https://www.google.com/search?q=boutique+hotels+{req.destination.replace(' ', '+')}"},
                {"name": f"Business Hotels {req.destination}", "description": "Professional accommodations with business amenities", "link": f"https://www.google.com/search?q=business+hotels+{req.destination.replace(' ', '+')}"},
            ],
            "cities": fallback_cities
        }
        
        return {
            "itinerary": fallback_itinerary,
            "ai_message": f"Here's a {req.days}-day itinerary for {req.destination} based on your interests: {', '.join(req.interests)}. The AI model had trouble generating detailed content, but you can use the provided links to research specific recommendations for each day."
        }
        
    except Exception as e:
        logger.error(f"Error generating itinerary with Gemma: {e}")
        return {
            "itinerary": {"error": f"AI generation failed: {str(e)}"},
            "ai_message": "Sorry, there was an error generating your itinerary. Please try again."
        }

# ---------------------
# Save to Supabase
# ---------------------
def save_itinerary_to_supabase(req: PlanRequest, complete_result: dict):
    try:
        if not supabase:
            logger.warning("Supabase client not initialized, skipping save")
            return None
            
        # Save to travel_history table (matching your frontend table)
        data = {
            "user_id": req.user_id,
            "destination": req.destination,
            "days": req.days,
            "from_date": req.start_date,
            "to_date": req.return_date,
            "budget": req.budget,
            "interests": req.interests,
            "plan_details": json.dumps(complete_result),
            "created_at": "now()"
        }
        
        result = supabase.table("travel_history").insert(data).execute()
        
        if result.data:
            return result.data[0]["id"]
        else:
            logger.error(f"Failed to save to Supabase: {result}")
            return None
            
    except Exception as e:
        logger.error(f"Error saving to Supabase: {e}")
        return None

# ---------------------
# Startup event
# ---------------------
@app.on_event("startup")
async def startup_event():
    logger.info("🚀 Starting Yatra AI Backend...")
    
    # Initialize Supabase
    logger.info("🔧 Initializing Supabase client...")
    supabase_success = initialize_supabase()
    
    # Initialize Ollama model
    logger.info("🔧 Initializing Ollama model...")
    model_success = initialize_model()
    if model_success:
        logger.info(f"✅ Ollama model '{model_name_global}' loaded successfully!")
    else:
        logger.error("❌ Failed to initialize Ollama model. API will run with limited functionality.")
    
    # Test Supabase connection
    if supabase_success and supabase:
        try:
            result = supabase.table("travel_history").select("id").limit(1).execute()
            logger.info("✅ Supabase connection successful!")
        except Exception as e:
            logger.error(f"❌ Supabase connection failed: {e}")
    else:
        logger.error("❌ Supabase not initialized, database features disabled")

# ---------------------
# Endpoint: Plan Trip
# ---------------------
@app.post("/plan_trip")
def plan_trip(req: PlanRequest):
    try:
        logger.info(f"Planning trip for {req.destination} ({req.days} days)")
        
        # Fetch external data
        pois = fetch_pois(req.destination, req.interests)
        forecast = fetch_weather(req.destination, req.days)
        
        # Generate itinerary with Gemma
        result = generate_itinerary(req, pois, forecast)

        # Save to Supabase if user is logged in
        doc_id = None
        if req.user_id:
            doc_id = save_itinerary_to_supabase(req, result)  # Save complete result with itinerary and ai_message
            if doc_id:
                logger.info(f"Itinerary saved to Supabase with ID: {doc_id}")

        return {
            "ai_message": result.get("ai_message", "No detailed plan available."),
            "itinerary": result.get("itinerary", {}),
            "doc_id": doc_id,
        }
    except Exception as e:
        logger.error(f"Error in plan_trip: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ---------------------
# Get user's travel history
# ---------------------
@app.get("/user/{user_id}/history")
def get_user_history(user_id: str):
    try:
        if not supabase:
            raise HTTPException(status_code=503, detail="Database service unavailable")
            
        result = supabase.table("travel_history")\
            .select("*")\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .execute()
        
        return {"history": result.data}
    except Exception as e:
        logger.error(f"Error fetching user history: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ---------------------
# Delete a travel plan
# ---------------------
@app.delete("/travel-plan/{plan_id}")
def delete_travel_plan(plan_id: str, user_id: str):
    try:
        if not supabase:
            raise HTTPException(status_code=503, detail="Database service unavailable")
            
        # Verify ownership before deletion
        result = supabase.table("travel_history")\
            .delete()\
            .eq("id", plan_id)\
            .eq("user_id", user_id)\
            .execute()
        
        return {"message": "Travel plan deleted successfully"}
    except Exception as e:
        logger.error(f"Error deleting travel plan: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ---------------------
# Health check endpoint
# ---------------------
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "model": model_name_global or "none",
        "model_loaded": model_available,
        "ollama_host": OLLAMA_HOST,
        "supabase_connected": supabase is not None,
        "apis_configured": {
            "maps": bool(MAPS_API_KEY),
            "weather": bool(WEATHER_API_KEY),
            "ollama": model_available,
            "supabase": supabase is not None
        }
    }
