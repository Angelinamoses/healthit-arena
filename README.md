# HealthIT Arena

A practical learning and problem-solving platform for Healthcare IT and Health Informatics.

## Tech stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase (planned for authentication and persistence)
- Vercel (planned deployment)

## Getting started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

```text
src/
├── app/              # App Router pages and routes
├── components/
│   ├── layout/       # Navigation and page layout components
│   ├── problems/     # Challenge-library UI components
│   └── ui/           # Reusable interface components
├── data/             # Local seed data used during early development
├── lib/
│   └── supabase/     # Supabase clients and helpers (not configured yet)
└── types/            # Shared TypeScript types
```

## Current development scope

- Landing page
- Challenge library with search and difficulty filtering
- Individual challenge routes
- Login and registration route placeholders

Authentication, saved progress, submissions, daily challenges and database persistence will be implemented in subsequent milestones.
