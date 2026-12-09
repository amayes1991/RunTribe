# RunTribe - Full Stack Running Community App

[![CI](https://github.com/amayes1991/RunTribe/actions/workflows/ci.yml/badge.svg)](https://github.com/amayes1991/RunTribe/actions/workflows/ci.yml)

A full-stack application for runners to connect, organize group runs, chat in real time, and track their own running.

## Features

- **Groups**: create, discover and join running groups
- **Group runs and RSVPs**: schedule runs with a time, place, pace and distance; members mark Going / Maybe / Not Going and comment
- **Real-time group chat** over SignalR
- **Run log**: record runs with distance, duration, pace, notes and shoes, and see totals and average pace
- **Shoe tracking**: mileage per pair (starting miles plus logged runs) against a retirement limit
- **Challenges**: distance challenges (currently hidden from navigation)

Short screen recordings of these features play on the home page ("See It In Action"). See [Feature demo videos](#feature-demo-videos) to regenerate them.

## Project Structure

```
RunApp/
├── RunTribe.Api/          # .NET 8 Web API backend
│   ├── Controllers/       # API endpoints
│   ├── Hubs/              # SignalR chat hub
│   ├── Models/            # EF Core entities
│   ├── DbContext/         # Entity Framework context
│   ├── Migrations/        # Database migrations (PostgreSQL)
│   └── Program.cs         # Startup, DB/CORS config, auto-migration
├── runtribe/              # Next.js 15 frontend (App Router)
│   ├── app/               # Pages and components
│   ├── public/videos/     # Feature demo videos shown on the home page
│   └── env.example        # Frontend environment template
├── scripts/               # Dev tooling: demo data seeding, video recording
├── docker-compose.yml     # Local PostgreSQL for development
└── .github/workflows/     # CI
```

## Technology Stack

### Backend
- ASP.NET Core 8 Web API, Entity Framework Core
- **PostgreSQL** (Npgsql) in development and production; hosted on Railway
- SignalR for real-time chat
- Image uploads to Supabase Storage

### Frontend
- Next.js 15 (App Router), React 19
- Tailwind CSS 4, shadcn/ui components
- NextAuth.js (credentials provider backed by the API)
- Google Maps, Google Analytics (optional)
- Deployed on Vercel

## Getting Started

Prerequisites: Node 22 (see `.nvmrc`), .NET 8 SDK, and Docker (or a local PostgreSQL).

### 1. Database

```bash
docker compose up -d db
```

The API applies migrations on startup.

> **Known issue on a brand-new database:** the second migration (`AddPasswordHashToUser`) was generated for SQLite and fails on PostgreSQL, so the `passwordhash` column is never created and login/registration return 500s. Until that migration is regenerated, add the column by hand after the first API start:
>
> ```sql
> ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS passwordhash character varying(255) NOT NULL DEFAULT '';
> INSERT INTO "__EFMigrationsHistory" VALUES ('20251205063308_AddPasswordHashToUser', '8.0.11') ON CONFLICT DO NOTHING;
> ```

### 2. Backend

```bash
cd RunTribe.Api
export ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=runtribe;Username=runtribe;Password=runtribe"
dotnet run            # http://localhost:5071, Swagger at /swagger
```

### 3. Frontend

```bash
cd runtribe
cp env.example .env.local   # then fill in NEXTAUTH_SECRET etc.
npm install
npm run dev                 # http://localhost:3000
```

### 4. Demo data (optional)

```bash
cd scripts
API_URL=http://localhost:5071 node seed-demo.mjs
```

This creates sample users, groups, group runs, chat messages, runs and shoes. Log in as `demo@runtribe.test` / `DemoRun2026!`. Use it on local databases only.

## Feature demo videos

The home page videos live in `runtribe/public/videos/` (`<feature>.webm` plus a `<feature>.jpg` poster). They are recorded with Playwright by `scripts/record-demos.mjs`, which drives the real app with a visible cursor and captions.

To re-record after UI changes:

1. Run the API, the frontend and a **freshly seeded** database (the scenes change data).
2. Install `ffmpeg` (e.g. `brew install ffmpeg`).
3. Record:

   ```bash
   cd scripts
   npm install && npx playwright install chromium
   npm run record              # all scenes
   npm run record -- chat      # or one: groups | chat | log-run | shoes
   ```

To add a scene, add a function to `scenes` in `record-demos.mjs` and an entry to `DEMOS` in `runtribe/app/components/FeatureDemos.js`.

## Continuous Integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and on pull requests:

- **Frontend**: `npm ci`, `npm run lint`, `npm run build`
- **API**: `dotnet build`

## Key Files

### Backend
- `RunTribe.Api/Program.cs`: configuration, connection-string handling, CORS, auto-migration
- `RunTribe.Api/Controllers/`: API endpoints
- `RunTribe.Api/Hubs/ChatHub.cs`: real-time chat
- `RunTribe.Api/DbContext/ApplicationDbContext.cs`: database context

### Frontend
- `runtribe/app/page.js`: home page
- `runtribe/app/components/FeatureDemos.js`: "See It In Action" video section
- `runtribe/app/dashboard/page.js`: user dashboard
- `runtribe/app/groups/[id]/page.js`: group detail, runs, RSVPs, chat
- `runtribe/app/api/auth/[...nextauth]/route.js`: authentication

## Database Schema

Main entities: **Users**, **Groups**, **GroupMembers**, **GroupRuns**, **RunAttendances** (RSVPs), **Comments**, **Messages** (group chat), **IndividualRuns**, **Shoes**, **RunChallenges**, **UserChallengeProgresses**, **Meetups**, **Cities**.
