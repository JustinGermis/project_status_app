# Status Update App

Executive project status tracking with AI-powered updates. Paste meeting transcripts and get instant RAG (Red/Amber/Green) status assessments with side-by-side comparison.

## Features

- **AI-Powered Status Generation**: Paste meeting transcripts, analyze against scope of work, generate executive summaries
- **RAG Status System**: Visual Red/Amber/Green status indicators for project health
- **Side-by-Side Comparison**: Review AI-generated updates and edit before publishing
- **Timeline Visualization**: 12-week RAG status history with interactive charts
- **Risk Dashboard**: Executive view of critical and at-risk projects
- **Responsive Design**: Mobile-first design that works on all devices
- **Smart Caching**: React Query-powered caching prevents unnecessary page reloads

## Tech Stack

- **Next.js 15.5**: App Router with Server Components and Turbopack
- **Supabase**: Database, authentication, and Row Level Security
- **OpenAI GPT-4o**: AI-powered status update generation
- **TypeScript**: Full type safety with auto-generated Supabase types
- **Tailwind CSS v4**: Responsive design with CSS variables
- **React Query**: Client-side caching and state management
- **Recharts**: Timeline and trend visualizations

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.local` and add your credentials:

```env
# Supabase (from your Supabase project dashboard)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# OpenAI (from https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-your_openai_key_here
```

### 3. Set Up Database

The database migrations are located in the shared Task Management App Supabase project:

```bash
cd "../Task Management App/supabase"
npx supabase db push
```

Or use the MCP Supabase tools to apply migrations directly.

### 4. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3001](http://localhost:3001)

## Database Schema

All tables use the `status_app_` prefix to keep them separate from other apps:

- `status_app_projects` - Project definitions with scope of work
- `status_app_status_updates` - Weekly status updates with AI analysis
- `status_app_rag_history` - Historical RAG status changes
- `status_app_comments` - Comments on status updates

## Project Structure

```
app/
├── layout.tsx                 # Root layout with navigation
├── page.tsx                   # Redirects to /projects
├── projects/
│   ├── page.tsx              # Project list dashboard
│   ├── [id]/
│   │   ├── page.tsx          # Project detail with timeline
│   │   └── update/
│   │       └── page.tsx      # Status update creation form
│   └── new/
│       └── page.tsx          # Create new project
└── risks/
    └── page.tsx              # Risk dashboard

components/
├── ui/                        # Reusable UI components (Card, Button, Badge)
├── status-app/               # Domain-specific components
│   ├── rag-badge.tsx         # RAG status indicators
│   ├── project-card.tsx      # Project summary cards
│   ├── status-timeline.tsx   # Timeline charts
│   └── status-update-card.tsx # Status update displays
└── navigation.tsx            # Main navigation bar

lib/
├── api/                      # Database query functions
│   ├── status-projects.ts
│   ├── status-updates.ts
│   └── rag-history.ts
├── hooks/                    # React Query hooks
│   ├── use-projects.ts
│   └── use-status-updates.ts
├── supabase/                 # Supabase client setup
│   ├── client.ts             # Browser client
│   └── server.ts             # Server client
└── utils/
    └── cn.ts                 # Utility functions
```

## Key Workflows

### Creating a Status Update

1. Navigate to a project detail page
2. Click "New Update"
3. Paste your meeting transcript or notes
4. Click "Generate Status Update"
5. AI analyzes transcript against project scope
6. Review side-by-side: AI-generated vs your edits
7. Adjust RAG status if needed (Red/Amber/Green buttons)
8. Click "Publish Update"

### Viewing Project Health

- **Projects Dashboard**: See all projects with latest RAG status
- **Project Detail**: View 12-week timeline and recent updates
- **Risk Dashboard**: Executive view of red/amber projects with identified risks

## API Routes

- `POST /api/generate-status` - Generate AI status update from transcript
- `POST /api/publish-status` - Publish status update to database

## Caching Strategy

React Query provides smart caching with:
- 5-minute stale time for queries
- 10-minute garbage collection
- Automatic invalidation on mutations
- Refetch on window focus for real-time updates

## RAG Status Colors

Defined as CSS variables in `globals.css`:

- **Green** (`--rag-green`): On track, no significant risks
- **Amber** (`--rag-amber`): At risk, concerns about timeline/scope/blockers
- **Red** (`--rag-red`): Critical issues, major delays or blockers

## Development

```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Generate TypeScript types from Supabase
npx supabase gen types typescript --local > lib/database.types.ts
```

## Deployment

This app is designed to run on Vercel with edge runtime support:

1. Push to GitHub
2. Connect to Vercel
3. Add environment variables
4. Deploy

## License

MIT
