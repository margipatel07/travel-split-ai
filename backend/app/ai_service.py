import json
import os
from typing import List, Optional
from google import genai
from app.config import settings


def _resolve_api_key() -> str:
    key = (settings.GEMINI_API_KEY or "").strip()
    if not key or key == "your_gemini_api_key_here":
        key = (os.getenv("GEMINI_API_KEY") or "").strip()
    return key.strip('"').strip("'")


def generate_itinerary_with_ai(
    destination: str,
    days: int,
    budget: float,
    preferences: Optional[str] = None,
) -> List[dict]:
    api_key = _resolve_api_key()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise ValueError("GEMINI_API_KEY missing hai. Kripya apni valid Gemini API key set karein.")

    client = genai.Client(api_key=api_key)
    pref_line = f"User/group preferences: {preferences}." if preferences else ""
    prompt = (
        f"You are an expert travel planner like Gemini. Create a rich, detailed {days}-day travel itinerary "
        f"for '{destination}' with a total group budget of INR {budget}. {pref_line} "
        "Tailor every day specifically to the destination and preferences (such as cafes, local spots, timing, "
        "and practical tips). Return ONLY a valid JSON list of objects. Each object must have exact keys: "
        "'day_number' (integer 1..days), 'title' (string), 'description' (string), "
        "'estimated_cost' (number in INR), and 'category' (one of 'Hotel', 'Food', 'Travel', 'Activity'). "
        "Do not include markdown code fences or extra text."
    )

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
    )
    raw_text = (response.text or "").strip()

    if raw_text.startswith("```"):
        lines = [line for line in raw_text.splitlines() if not line.strip().startswith("```")]
        raw_text = "\n".join(lines).strip()

    parsed = json.loads(raw_text)
    if not isinstance(parsed, list) or len(parsed) == 0:
        raise ValueError("Gemini ne valid itinerary list return nahi ki.")

    cleaned_items: List[dict] = []
    for idx, entry in enumerate(parsed):
        if not isinstance(entry, dict):
            continue
        day_num = entry.get("day_number")
        if not isinstance(day_num, int) or day_num < 1:
            day_num = (idx % max(days, 1)) + 1
        try:
            cost_num = round(float(entry.get("estimated_cost", 0)), 2)
        except (TypeError, ValueError):
            cost_num = 0.0

        cleaned_items.append(
            {
                "day_number": day_num,
                "title": str(entry.get("title") or f"Day {day_num} Plan"),
                "description": str(entry.get("description") or ""),
                "estimated_cost": cost_num,
                "category": str(entry.get("category") or "Activity"),
            }
        )

    if not cleaned_items:
        raise ValueError("Gemini response ko format nahi kiya ja saka.")

    return cleaned_items
