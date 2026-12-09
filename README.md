# RoamSplit AI (travel-split-ai)

A full-stack group travel budget, expense splitting, settlement calculation, visual analytics, and AI itinerary planning web application built for the Silicon Valley Hackathon (deadline: December 15, 2026; core build and deployment completed on December 7-8, 2026).

## Live Links
- Frontend (Live Web App): https://travel-split-ai.vercel.app
- Backend API and Interactive Docs: https://travel-split-ai-backend.onrender.com/docs
- GitHub Repository: https://github.com/margipatel07/travel-split-ai
- Video Walkthrough: [Watch RoamSplit AI Demo on YouTube](https://youtu.be/_uUnEf_JdVI)

Note for Testers and Developers: Because the app uses free-tier hosting (such as Render and Vercel), initial page loads or API responses may occasionally take a few extra seconds (around 5-10 seconds) to wake up. Thanks for your patience while testing!

## Overview and Problem Solved
Planning group trips and splitting shared expenses often gets scattered across chats, notes, and spreadsheets, making balances, settlements, and day-by-day planning harder to track in one place.

RoamSplit AI brings trip setup, expense tracking, fair splitting and settlements, spending analytics, and AI itinerary planning together in a single full-stack workflow.

## Demo Walkthrough
Watch the full project walkthrough to see the end-to-end flow in action:
- **Video Link:** [RoamSplit AI - Silicon Valley Walkthrough](https://youtu.be/_uUnEf_JdVI)
- **What’s Covered:** Instant demo login, creating trips, adding and splitting expenses, viewing settlements and analytics, and generating an AI itinerary.

## Key Features
- Instant Demo Account Access: One-click demo account login (Rohan) so judges and testers can explore immediately without creating a new account.
- Trip Management: Create trips with destination, travel dates, budget, and group members, and switch smoothly between trips.
- Expense Tracking and Group Splitting: Add expenses, split shares among trip members, check individual balances, and settle dues cleanly.
- Simplified Settlements and Analytics: View net balances, simplified settlement transfers, category-wise spending breakdown, and amount paid per member.
- AI Trip Itinerary (Gemini): Generate day-by-day trip plans tailored to the number of days and preferences (such as cafes or local spots).

## Tech Stack and Credits
- Frontend: Vite, React, deployed on Vercel
- Backend: FastAPI (Python) with modular routers (trip_routes.py, expense_routes.py, user_routes.py), services (ai_service.py, split_logic.py), schemas, and database setup, deployed on Render
- AI API: Google Gemini API (for day-by-day itinerary generation)
- Monitoring and Reliability: UptimeRobot HTTP monitor (5-minute interval) to keep the free-tier Render backend warm and minimize cold starts during live demos
- Version Control and Hosting: Git and GitHub

## What Was Built, Improved After Testing, and What Is Not Included Yet

### Built and Deployed (Dec 7-8, 2026)
- Deployed the frontend on Vercel and the FastAPI backend on Render.
- Built and tested core endpoints (200 and 201 responses) across demo login, trips, expenses, splits and settlements, analytics, and Gemini itinerary generation.

### Fixes and Improvements After Testing
- Login UX Improvement: Added a password visibility toggle (eye icon) on the login screen so users can easily verify their password while typing.
- Plan and Trip Management Controls: Added a delete option for created plans/items so users can cleanly remove unwanted entries after creation.
- Active Navigation Highlighting: Added visual active-state highlighting across sections (such as highlighting the AI tab when opened) so users always know which view they are currently exploring.
- CORS Policy Fix: Fixed cross-origin request issues between the Vercel frontend and Render backend by updating CORS allowed origins and preview origin regex in app/main.py and redeploying via GitHub.
- Cold-Start Mitigation: Configured an UptimeRobot monitor pinging /docs every 5 minutes so the free-tier backend stays responsive for demos and judging.

### Not Included Yet (Out of Scope for This Hackathon Sprint)
- Full multi-user registration, email verification, and password-reset flows
- Real-money payment gateway integrations or bank or UPI auto-settlements
- Heavy extra features beyond the core hackathon MVP ahead of the December 15 submission deadline

## Local Setup

1. Clone the Repository: Run git clone https://github.com/margipatel07/travel-split-ai.git and move into the travel-split-ai folder.
2. Backend Setup (FastAPI): Go to the backend folder, create and activate a virtual environment, run pip install -r requirements.txt, configure your Gemini API key in environment variables or .env, and start the server with uvicorn app.main:app --reload.
3. Frontend Setup (Vite): Go to the frontend folder, run npm install, configure VITE_API_URL in your environment variables, and run npm run dev.

Security Note: Never commit real API keys, .env files, or private credentials to GitHub. Manage secrets via environment variables in Vercel and Render.