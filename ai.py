import requests
import os

GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")

PROMPTS_DIR = os.path.join(os.path.dirname(__file__), "prompts")


def load_prompt(name):
    with open(os.path.join(PROMPTS_DIR, f"{name}.txt"), "r", encoding="utf-8") as f:
        return f.read()


def _require_api_key():
    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY environment variable is not set.")


def call_groq(system_prompt, user_message):
    _require_api_key()
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ],
    }
    response = requests.post(URL, headers=headers, json=payload, timeout=20)
    response.raise_for_status()
    data = response.json()
    try:
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError):
        raise RuntimeError(f"Unexpected Groq API response: {data}")


# ---------- 1. CHATBOT (pass conversation history per session) ----------
def chatbot(user_question, history=None):
    _require_api_key()
    messages = [{"role": "system", "content": load_prompt("chatbot")}]
    if history:
        messages.extend(history[-12:])
    messages.append({"role": "user", "content": user_question})
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {"model": MODEL, "messages": messages}
    response = requests.post(URL, headers=headers, json=payload, timeout=20)
    response.raise_for_status()
    data = response.json()
    try:
        return data["choices"][0]["message"]["content"]
    except (KeyError, IndexError):
        raise RuntimeError(f"Unexpected Groq API response: {data}")


# ---------- 2. WEEKLY INSIGHTS ----------
def weekly_insights(jobs):
    """
    jobs: list of dicts, e.g.
    [{"platform": "Swiggy", "fare": 80, "distance": 5, "date": "2026-07-25", "status": "underpaid"}, ...]
    """
    system_prompt = load_prompt("weeklyInsights")
    user_message = f"Here is this week's job data: {jobs}"
    return call_groq(system_prompt, user_message)


# ---------- 3. COMPLAINT GENERATOR ----------
def complaint_generator(platform, date, gig_type, actual_fare, expected_fare, distance=None, hours_worked=None):
    """
    For distance-based gigs (Cab, Food Delivery, Parcel Delivery): pass distance, e.g.
        complaint_generator("Swiggy", "2026-07-30", "Food Delivery", 80, 140, distance=5)
    For time-based gigs (House Help, Electrician, Plumber, Freelancer): pass hours_worked instead, e.g.
        complaint_generator("HouseHelp App", "2026-07-30", "House Help", 400, 500, hours_worked=3)
    """
    system_prompt = load_prompt("complaint")
    user_message = f"Platform: {platform}\nDate: {date}\nGig type: {gig_type}\n"
    if distance is not None:
        user_message += f"Distance: {distance} km\n"
    elif hours_worked is not None:
        user_message += f"Hours worked: {hours_worked}\n"
    user_message += f"Actual payment: ₹{actual_fare}\nExpected payment: ₹{expected_fare}"
    return call_groq(system_prompt, user_message)


# ---------- 4. FATIGUE ADVICE ----------
def fatigue_advice(hours_worked):
    system_prompt = load_prompt("fatigue")
    user_message = f"Hours worked today: {hours_worked}"
    return call_groq(system_prompt, user_message)


# ---------- 5. SAVINGS ADVICE ----------
def savings_advice(goal, current, weekly_avg_earning=None):
    system_prompt = load_prompt("savings")
    user_message = f"Goal: ₹{goal}\nCurrent savings: ₹{current}"
    if weekly_avg_earning:
        user_message += f"\nWeekly average earning: ₹{weekly_avg_earning}"
    return call_groq(system_prompt, user_message)


# ---------- 6. UNSAFE ALERT DRAFT ----------
def unsafe_alert(location):
    system_prompt = load_prompt("unsafe")
    user_message = f"Current location: {location}"
    return call_groq(system_prompt, user_message)


# ---------- QUICK TEST (run this file directly to test all functions) ----------
if __name__ == "__main__":
    print("=== CHATBOT ===")
    print(chatbot("Was my fare of ₹80 for a 5km Swiggy delivery fair?"))

    print("\n=== WEEKLY INSIGHTS ===")
    dummy_jobs = [
        {"platform": "Swiggy", "fare": 80, "distance": 5, "date": "2026-07-25", "status": "underpaid"},
        {"platform": "Uber", "fare": 120, "distance": 6, "date": "2026-07-26", "status": "fair"},
        {"platform": "Swiggy", "fare": 70, "distance": 5, "date": "2026-07-27", "status": "underpaid"},
    ]
    print(weekly_insights(dummy_jobs))

    print("\n=== COMPLAINT GENERATOR ===")
    print(complaint_generator("Swiggy", "2026-07-30", "Food Delivery", 80, 140, distance=5))

    print("\n=== FATIGUE ADVICE ===")
    print(fatigue_advice(9))

    print("\n=== SAVINGS ADVICE ===")
    print(savings_advice(20000, 8200, 1500))

    print("\n=== UNSAFE ALERT ===")
    print(unsafe_alert("MG Road, Bengaluru"))