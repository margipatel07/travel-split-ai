import json
from typing import List, Optional
from google import genai
from app.config import settings


def _fallback_itinerary(destination: str, days: int, budget: float) -> List[dict]:
    per_day = round(budget / max(days, 1), 2)
    items: List[dict] = []
    for day in range(1, days + 1):
        items.append(
            {
                "day_number": day,
                "title": f"Day {day}: Explore {destination}",
                "description": f"Sightseeing, local food spots, and relaxed group activities in {destination}.",
                "estimated_cost": per_day,
                "category": "Activity",
            }
        )
    return items


def generate_itinerary_with_ai(
    destination: str,
    days: int,
    budget: float,
    preferences: Optional[str] = None,
) -> List[dict]:
    if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY == "your_gemini_api_key_here":
        return _fallback_itinerary(destination, days, budget)

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    pref_line = f"Group preferences: {preferences}." if preferences else ""
    prompt = (
        f"Create a {days}-day travel itinerary for '{destination}' with a total group budget of INR {budget}. "
        f"{pref_line} "
        "Return ONLY a valid JSON list of objects. Each object must have exact keys: "
        "'day_number' (integer 1..days), 'title' (string), 'description' (string), "
        "'estimated_cost' (number in INR), and 'category' (one of 'Hotel', 'Food', 'Travel', 'Activity'). "
        "Do not include markdown code fences or extra text."
    )

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        raw_text = (response.text or "").strip()

        if raw_text.startswith("```"):
            lines = raw_text.splitlines()
            lines = [line for line in lines if not line.strip().startswith("```")]
            raw_text = "\n".join(lines).strip()

        parsed = json.loads(raw_text)
        if not isinstance(parsed, list) or len(parsed) == 0:
            return _fallback_itinerary(destination, days, budget)

        cleaned_items: List[dict] = []
        for idx, entry in enumerate(parsed):
            if not isinstance(entry, dict):
                continue
            day_num = entry.get("day_number")
            if not isinstance(day_num, int) or day_num < 1:
                day_num = (idx % days) + 1
            cost_val = entry.get("estimated_cost", 0)
            try:
                cost_num = round(float(cost_val), 2)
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

        return cleaned_items if cleaned_items else _fallback_itinerary(destination, days, budget)

    except Exception:
        return _fallback_itinerary(destination, days, budget)