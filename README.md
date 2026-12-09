# RoamSplit AI (`travel-split-ai`)

A full-stack group travel budget, expense splitting, settlement calculation, visual analytics, and AI itinerary planning web application built for the **Silicon Valley Hackathon** (deadline: **December 15, 2026**; core build & deployment completed on **December 7–8, 2026**).

## Live Links
- **Frontend (Live Web App):** https://travel-split-ai.vercel.app
- **Backend API & Interactive Docs:** https://travel-split-ai-backend.onrender.com/docs
- **GitHub Repository:** https://github.com/margipatel07/travel-split-ai

## Overview & Problem Solved
Planning group trips and splitting shared expenses often gets scattered across chats, notes, and spreadsheets—making balances, settlements, and day-by-day planning harder to track in one place.

**RoamSplit AI** brings trip setup, expense tracking, fair splitting/settlements, spending analytics, and AI itinerary planning together in a single full-stack workflow.

## Key Features
- **Instant Demo Account Access:** One-click demo account login (`Rohan`) so judges and testers can explore immediately without creating a new account.
- **Trip Management:** Create trips with destination, travel dates, budget, and group members, and switch smoothly between trips.
- **Expense Tracking & Group Splitting:** Add expenses, split shares among trip members, check individual balances, and settle dues cleanly.
- **Simplified Settlements & Analytics:** View net balances, simplified settlement transfers, category-wise spending breakdown, and amount paid per member.
- **AI Trip Itinerary (Gemini):** Generate day-by-day trip plans tailored to the number of days and preferences (such as cafes or local spots).

## Tech Stack & Credits
- **Frontend:** Vite, React, deployed on **Vercel**
- **Backend:** FastAPI (Python) with modular routers (`trip_routes.py`, `expense_routes.py`, `user_routes.py`), services (`ai_service.py`, `split_logic.py`), schemas, and database setup, deployed on **Render**
- **AI API:** Google Gemini API (for day-by-day itinerary generation)
- **Monitoring & Reliability:** UptimeRobot HTTP monitor (5-minute interval) to keep the free-tier Render backend warm and minimize cold starts during live demos
- **Version Control & Hosting:** Git & GitHub

## What Was Built, Improved After Testing, and What Is Not Included Yet

### Built & Deployed (Dec 7–8, 2026)
- Deployed the frontend on **Vercel** and the **FastAPI** backend on **Render**.
- Built and tested core endpoints (`200` / `201` responses) across demo login, trips, expenses, splits/settlements, analytics, and Gemini itinerary generation.

### Fixes & Improvements After Testing
- **CORS Policy Fix:** Fixed cross-origin request issues between the Vercel frontend and Render backend by updating CORS allowed origins and preview origin regex in `app/main.py` and redeploying via GitHub.
- **Cold-Start Mitigation:** Configured an **UptimeRobot** monitor pinging `/docs` every 5 minutes so the free-tier backend stays responsive for demos and judging.

### Not Included Yet (Out of Scope for This Hackathon Sprint)
- Full multi-user registration, email verification, and password-reset flows
- Real-money payment gateway integrations or bank/UPI auto-settlements
- Heavy extra features beyond the core hackathon MVP ahead of the December 15 submission deadline

## Local Setup

1. **Clone the Repository:** Run `git clone https://github.com/margipatel07/travel-split-ai.git` and move into the `travel-split-ai` folder.
2. **Backend Setup (FastAPI):** Go to the `backend` folder, create and activate a virtual environment, run `pip install -r requirements.txt`, configure your Gemini API key in environment variables or `.env`, and start the server with `uvicorn app.main:app --reload`.
3. **Frontend Setup (Vite):** Go to the `frontend` folder, run `npm install`, configure `VITE_API_URL` in your environment variables, and run `npm run dev`.

> **Security Note:** Never commit real API keys, `.env` files, or private credentials to GitHub. Manage secrets via environment variables in Vercel and Render.