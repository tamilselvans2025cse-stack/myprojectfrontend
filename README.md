# DemoApp

A small, responsive React application built with Vite.

The sign-in and create-account forms use Supabase Authentication. Todo data continues to use the existing backend API.

## Requirements

- Node.js 18 or later
- npm

## Install

```sh
npm install
```

## Run locally

Set the backend URL and Supabase project credentials in a local environment file:

```sh
copy .env.example .env.local
```

Set `VITE_API_URL` in `.env.local` to the existing task backend origin, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Restart Vite after changing environment variables.

```sh
npm run dev
```

Open [http://localhost:19000](http://localhost:19000). Vite listens on port `19000` and fails to start if that port is already in use.

## Build and preview

```sh
npm run build
npm run preview
```

The production build is written to `dist`. The preview server uses Vite's default preview port and is separate from the development server configuration.

## Deploy to Vercel

Set `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel. Use `npm run build` as the build command and `dist` as the output directory. No production port is hardcoded.

## Authentication session

Supabase handles registration, password sign-in, session persistence, token refresh, and sign out. Authenticated users are taken to `/dashboard`. The Supabase access token is sent as a Bearer token by `authenticatedRequest` for the existing authenticated task API calls.

After signing in, the todo list loads from `/api/tasks`. You can create tasks, mark them complete or incomplete, and delete them; the backend scopes task access to the authenticated user.
