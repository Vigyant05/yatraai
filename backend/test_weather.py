import os, requests
from dotenv import load_dotenv

load_dotenv()
MAPS_API_KEY = os.getenv("MAPS_API_KEY")
WEATHER_API_KEY = os.getenv("WEATHER_API_KEY")
city = "Goa"

geo_url = "https://maps.googleapis.com/maps/api/geocode/json"
res = requests.get(geo_url, params={"address": city, "key": MAPS_API_KEY})
loc = res.json().get("results", [{}])[0].get("geometry", {}).get("location", {})
print("Loc:", loc)

url = "https://weather.googleapis.com/v1/forecast/days:lookup"
res = requests.get(url, params={"key": WEATHER_API_KEY, "location.latitude": loc.get("lat"), "location.longitude": loc.get("lng"), "days": 3})
print("Weather Code:", res.status_code)
print("Weather Data:", res.text[:200])
