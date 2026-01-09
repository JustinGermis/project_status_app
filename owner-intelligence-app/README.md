# Owner Intelligence Dashboard

A standalone React application that visualizes population-level insights derived from cross-company pet data.

## Features

- **Population Overview** - Total owners, pets, dog/cat breakdown, multi-pet households
- **Anxiety & Health Vigilance** - Owner profiles derived from triage booking patterns
- **Financial Personality** - Risk profiles based on insurance policy choices
- **Geographic Distribution** - London vs non-London with postcode area visualization
- **Triage Timing Patterns** - When owners worry (late night, weekends, hour-by-hour)
- **Claim Submission Behavior** - How quickly owners file claims
- **Engagement Metrics** - Active, dormant, and churned user breakdown

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file with your Supabase credentials:
   ```bash
   cp .env.example .env
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

The app will run on http://localhost:5174

## Build

```bash
npm run build
```

## Tech Stack

- React 19
- TypeScript
- Vite
- Supabase
- Lucide React Icons
