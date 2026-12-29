# GigShield

**Submission for SYNAPTRIX — Team: “THE THREE MUSKETEERS”**

- **Gudivada Dedeepya** — Frontend
- **Syeda Vaaezah Ali** — Backend + Logic
- **Samaya Harshitha .N** — AI Integration

## Problem Statement

Build an AI-powered companion for gig workers that goes beyond simple earnings tracking — acting as a financial coach, safety net, and rights advisor all in one. It helps workers understand not just how much they earned, but whether it was **fair, safe, and sustainable**, and steps in with real support when something looks wrong.

## What's Implemented

### Core Requirements
- **Manual job logging** (`Cab`, `Food Delivery`, `Parcel Delivery`, `House Help`, `Electrician`, `Plumber`, `Freelancer`) with platform, payout (₹), distance/hours, date, shift time, and area.
- **Screenshot OCR Scanner** powered by **Tesseract.js** (runs in-browser, extracts platform, fare, distance, and hours from delivery/ride screenshots).
- **Fairness-check engine**:
  - Distance-based (`Cab`, `Food Delivery`, `Parcel Delivery`): `Base Fare (₹40) + (Distance × Rate/km)`
  - Time-based (`House Help`, `Electrician`, `Plumber`, `Freelancer`): `Hours Worked × Hourly Rate`
  - Flags jobs >10% below expected rate as `Possible Underpayment`.
- **AI Companion Chatbot** (Groq Cloud API, `openai/gpt-oss-120b` with auto-fallback model discovery) answering fairness, worker rights, complaint, savings, and safety questions with per-session memory and worker context.
- **Dashboard** summarizing weekly earnings, flagged underpayments, hours worked, multi-platform breakdown, and savings progress.
- **Multi-platform earnings aggregator** across Swiggy, Zomato, Uber, Ola, Rapido, Blinkit, Urban Company, and more.
- **AI-generated weekly insight summary** highlighting earning patterns, shortfalls, and night-shift underpayments.

### Bonus Features
- **Multilingual UI & AI replies** (English, हिन्दी, తెలుగు, தமிழ், ಕನ್ನಡ).
- **Voice-based interaction** (Web Speech API microphone input + text-to-speech playback).
- **Route safety score** based on area proxy data and time of day (Morning / Afternoon / Evening / Night).
- **AI-generated complaint draft** with copy/download and 48-hour escalation guidance to the state Gig Worker Welfare Board.
- **Fatigue/burnout detector** summing cumulative daily hours (>8 hrs triggers warning banner + gentle AI check-in).
- **One-tap “I feel unsafe” trigger** using browser Geolocation API to draft a calm location-sharing alert with ready WhatsApp & SMS links for a trusted contact.
- **Savings goal tracker** with quick deposits, timeline estimates, and AI coaching.
- **Community fairness benchmark** blending seed baselines with logged job rates.

## Tech Stack
- **Frontend**: React 19, TanStack Start / Router, Vite, Tailwind CSS v4, Recharts, Tesseract.js, Web Speech API
- **Backend**: Node.js, Express.js (`backend/server.js`)
- **AI**: Groq Cloud API (`openai/gpt-oss-120b` with auto-fallback discovery) with graceful offline fallback
- **Database**: Supabase (PostgreSQL with RLS policies in `database/schema.sql`), automatic in-memory/local demo fallback when env vars are unset

## How to Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for demo mode, required for live Groq/Supabase)
cp .env.example .env

# 3. Start the Express backend API (port 3000)
npm run server

# 4. In a separate terminal, start the frontend dev server
npm run dev
```

### Environment Variables (`.env`)

```env
GROQ_API_KEY=your_groq_api_key_here
SUPABASE_URL=your_supabase_project_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here
PORT=3000
VITE_API_URL=http://localhost:3000
```

> **Security note**: Never commit `.env` or hardcode API keys in `ai.py` or `ai.js`. If an older key was previously committed, revoke and rotate it immediately in the Groq Console.
