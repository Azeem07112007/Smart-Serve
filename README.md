# SmartServe — AI-Powered Smart Service Booking System

SmartServe is a production-style MERN stack service booking platform where customers submit natural-language service requests, receive AI-powered service recommendations via **Advanced Hybrid RAG** (Google Gemini embeddings + keyword scoring + Gemini LLM), book available appointment slots, and track booking progress—while administrators manage services, requests, customers, and booking lifecycles.

## Live Deployment

- **Frontend (Vercel)**: https://smart-serve-client-o3gm.vercel.app
- **Backend API Health (Render)**: https://smart-serve-11y9.onrender.com/api/v1/health

---

## Features

- **Authentication & RBAC**: JWT authentication, `bcryptjs` password hashing, and role-based access (`customer` and `admin`).
- **Service Catalog & AI Smart Search (RAG)**: Browse, search, and filter available services, or describe your problem in plain English using **Advanced Hybrid RAG** (`POST /api/v1/ai/search`).
- **AI Request Triage**: Combines `gemini-embedding-001` vector cosine similarity (75%) and lexical keyword overlap (25%) stored in MongoDB to retrieve top candidate services, then uses `gemini-3.5-flash-lite` to classify category, priority, summary, and recommend **only verified services from MongoDB** (with automatic keyword fallback if AI is unavailable).
- **Appointment Booking & Conflict Prevention**: Real-time slot availability checking and database-backed partial unique indexing to prevent double-booking active time slots.
- **Booking Lifecycle Management**: Customers can cancel `Pending`/`Confirmed` bookings; admins manage transitions (`Pending` → `Confirmed`/`Rejected` → `In Progress` → `Completed`).
- **Admin Dashboard**: Platform metrics, recent bookings, customer directory, request queue, and full service CRUD management.

---

## System Architecture

```text
[ React + Vite + Tailwind CSS (Vercel: client/) ]
                  │  Same-origin /api/v1/* (Vercel Rewrite Proxy)
                  ▼
[ Node.js + Express API (Render: server/) ]
   ├── Middleware: Helmet, CORS, Rate Limiter, JWT Auth, Role Guard, Zod Validation
   ├── Controllers: HTTP request/response handling
   ├── Services: Hybrid RAG (ai.service.js), booking rules (booking.service.js), catalog
   └── Models: Mongoose schemas (User, Service, Request, AIRecommendation, Booking)
          │                        │
          ▼                        ▼
  [ MongoDB Atlas ]        [ Google Gemini API ]
```

---

## Technology Stack

- **Frontend**: React, Vite, Tailwind CSS, React Router, Axios, Lucide Icons
- **Backend**: Node.js, Express.js, Mongoose, Zod, Helmet, CORS, Express Rate Limit
- **Database**: MongoDB Atlas
- **Auth**: JWT (`jsonwebtoken`), `bcryptjs`
- **AI & RAG**: Google Gemini (`@google/genai`, `gemini-embedding-001`, `gemini-3.5-flash-lite`)
- **Testing**: Vitest, Supertest, `mongodb-memory-server`, React Testing Library
- **CI/CD & Hosting**: GitHub Actions, Vercel (Frontend + `/api/v1` Proxy), Render (Backend)

---

## Folder Structure

```text
Smart Service Booking/
├── .github/workflows/
│   ├── ci.yml                # Frontend lint/test/build & Backend lint/test (MongoDB 7 container)
│   └── cd.yml                # Backend verification gate + Render Deploy Hook
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── test/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json           # /api/v1 proxy to Render + SPA fallback rewrite
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

---

## Installation & Local Setup

### 1. Install Dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 2. Database Setup (MongoDB Atlas)
1. Create a free cluster in [MongoDB Atlas](https://cloud.mongodb.com).
2. Create a Database User under **Database Access**.
3. Under **Network Access**, allow your IP (or `0.0.0.0/0` for development & Render).
4. Copy the connection string and include the database name (`/smartserve`), e.g.:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smartserve?retryWrites=true&w=majority`

### 3. AI API Setup (Google Gemini)
1. Create an API key in [Google AI Studio](https://aistudio.google.com).
2. Set `GEMINI_API_KEY` and `AI_MODEL=gemini-3.5-flash-lite` in `server/.env`.

### 4. Configure Environment Variables
Copy the example files (never commit `.env` files):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`:**
- `PORT`: Backend port (default `5000`)
- `NODE_ENV`: `development` or `production`
- `MONGODB_URI`: Your MongoDB Atlas (or local MongoDB) connection URI
- `JWT_SECRET`: Random secret string (16+ characters)
- `JWT_EXPIRES_IN`: Token lifetime (e.g., `1d`)
- `AI_PROVIDER`: `gemini`
- `GEMINI_API_KEY`: Your Google AI Studio API key
- `AI_MODEL`: `gemini-3.5-flash-lite`
- `CLIENT_URL`: Frontend origin for CORS (e.g., `http://localhost:5173`)

**`client/.env`:**
- `VITE_API_BASE_URL`: Backend REST API URL for local dev (`http://localhost:5000/api/v1`)

### 5. Run Locally
```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

---

## REST API Reference (`/api/v1`)

- **Health**: `GET /health`
- **Auth**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- **Users**: `GET /users/me`, `PATCH /users/me`
- **Services**: `GET /services`, `GET /services/:id`, `POST /services` (Admin), `PATCH /services/:id` (Admin), `DELETE /services/:id` (Admin)
- **Requests**: `POST /requests`, `GET /requests/my`, `GET /requests/:id`, `GET /requests` (Admin)
- **AI (RAG)**: `POST /ai/classify`, `POST /ai/recommend`, `POST /ai/search`
- **Bookings**: `GET /bookings/slots`, `POST /bookings`, `GET /bookings/my`, `GET /bookings/:id`, `PATCH /bookings/:id/cancel`, `PATCH /bookings/:id/status` (Admin)
- **Admin**: `GET /admin/dashboard`, `GET /admin/bookings`, `GET /admin/customers`, `GET /admin/requests`

---

## Running Tests & Linting

```bash
# Backend
cd server
npm run lint
npm test

# Frontend
cd client
npm run lint
npm test
npm run build
```

---

## Git Workflow, CI/CD & Deployment

- **Git Workflow**: Develop features on `feature/*` branches, open Pull Requests into `develop`, and merge `develop` into `main` for production releases.
- **CI (`.github/workflows/ci.yml`)**: Runs on pushes and PRs to `main` and `develop`. Executes frontend lint/test/build and backend lint/test against a `mongo:7` service container.
- **CD (`.github/workflows/cd.yml`)**: On pushes to `main`, runs backend lint & tests (`verify-backend`) and triggers Render deployment via `RENDER_DEPLOY_HOOK_URL` (GitHub Repository Secret) only if backend tests pass.
- **Render (Backend)**: Root directory `server`, build command `npm install`, start command `npm start`, Auto-Deploy set to **No** (triggered by CD after tests pass), with production env vars configured in Render.
- **Vercel (Frontend)**: Root directory `client`, framework `Vite`, auto-deploys on commits to `main`. `client/vercel.json` proxies `/api/v1/*` requests directly to `https://smart-serve-11y9.onrender.com/api/v1/*`.
- **Branch Protection**: Enable "Require a pull request before merging" and "Require status checks to pass before merging" (`Frontend Lint, Test & Build`, `Backend Lint & Test`) on `main` in GitHub Repository Settings.
