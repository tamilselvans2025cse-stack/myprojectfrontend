# DemoApp

A small, responsive React application built with Vite.

The sign-in and create-account screens are frontend demos only. Authentication is not connected to a service.

## Requirements

- Node.js 18 or later
- npm

## Install

```sh
npm install
```

## Run locally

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

Use `npm run build` as the build command and `dist` as the output directory. No production port is hardcoded.
