import requests
import os
from google.cloud import secretmanager

# -------------------------------
# CONFIG
# -------------------------------
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT", "innoyatra")
WEATHER_SECRET_NAME = "weather-api-key"
CITY = "Mumbai"  # Change as needed
FORECAST_DAYS = 7  # number of days forecast

# -------------------------------
# Fetch secret from Google Secret Manager
# -------------------------------
def get_secret(secret_id: str, project_id: str) -> str:
    client = secretmanager.SecretManagerServiceClient()
    name = f"projects/{project_id}/secrets/{secret_id}/versions/latest"
    response = client.access_secret_version(request={"name": name})
    return response.payload.data.decode("UTF-8")

# -------------------------------
# Step 1: Get lat/lon from Google Geocoding API
# -------------------------------
def get_coordinates(city: str, api_key: str):
    geo_url = "https://maps.googleapis.com/maps/api/geocode/json"
    params = {"address": city, "key": api_key}
    res = requests.get(geo_url, params=params)
    if res.status_code == 200:
        results = res.json().get("results", [])
        if results:
            location = results[0]["geometry"]["location"]
            return location["lat"], location["lng"]
    print(f"Failed to get coordinates for {city}: {res.text}")
    return None, None

# -------------------------------
# Step 2: Get forecast weather from Google Weather API
# -------------------------------
def get_google_forecast(city: str, api_key: str, days: int = 7):
    lat, lon = get_coordinates(city, api_key)
    if not lat or not lon:
        return
    
    url = "https://weather.googleapis.com/v1/forecast/days:lookup"
    params = {
        "key": api_key,
        "location.latitude": lat,
        "location.longitude": lon,
        "days": days
    }
    
    forecasts = []
    page_token = None

    try:
        while len(forecasts) < days:
            if page_token:
                params["pageToken"] = page_token

            res = requests.get(url, params=params)
            if res.status_code != 200:
                print(f"API Error: {res.status_code} - {res.text}")
                return

            data = res.json()
            forecasts.extend(data.get("forecastDays", []))
            page_token = data.get("nextPageToken")

            if not page_token:
                break  # no more pages

        # Limit to requested number of days
        forecasts = forecasts[:days]

        if not forecasts:
            print(f"No forecast data available for {city}")
            return

        print(f"🌤 Weather Forecast for {city} (next {days} days):\n")
        for day in forecasts:
            date = day.get("displayDate", {})
            date_str = f"{date.get('year')}-{date.get('month'):02d}-{date.get('day'):02d}"

            cond_day = day.get("daytimeForecast", {}).get("weatherCondition", {}).get("description", {}).get("text", "Unknown")
            cond_night = day.get("nighttimeForecast", {}).get("weatherCondition", {}).get("description", {}).get("text", "Unknown")
            temp_high = day.get("maxTemperature", {}).get("degrees")
            temp_low = day.get("minTemperature", {}).get("degrees")
            precip = (
                day.get("daytimeForecast", {}).get("precipitation", {}).get("probability", {}).get("percent")
                or day.get("nighttimeForecast", {}).get("precipitation", {}).get("probability", {}).get("percent")
                or "N/A"
            )

            print(f"📅 {date_str}")
            print(f"   🌡 High: {temp_high}°C | Low: {temp_low}°C")
            print(f"   🌞 Day: {cond_day}")
            print(f"   🌙 Night: {cond_night}")
            print(f"   🌧 Rain chance: {precip}%\n")

    except Exception as e:
        print(f"Request failed: {e}")

# -------------------------------
# Run test
# -------------------------------
if __name__ == "__main__":
    GOOGLE_API_KEY = get_secret(WEATHER_SECRET_NAME, PROJECT_ID)
    get_google_forecast(CITY, GOOGLE_API_KEY, FORECAST_DAYS)
