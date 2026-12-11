# SmartServe — AI-Powered Smart Service Booking System

SmartServe is a production-style MERN stack service booking platform where customers submit natural-language service requests, receive AI-powered service recommendations (via Google Gemini), book available appointment slots, and track booking progress—while administrators manage services, requests, customers, and booking lifecycles.

---

## Features

- **Authentication & RBAC**: JWT authentication, `bcryptjs` password hashing, and role-based access (`customer` and `admin`).
- **Service Catalog**: Browse, search, and filter available services; admins can create, edit, and delete/deactivate services.
- **AI Request Triage**: Google Gemini classifies customer problem descriptions (category, priority, summary) and recommends **only verified services from MongoDB**. Includes timeout handling, Zod schema validation, and graceful manual fallback if AI is unavailable.
- **Appointment Booking & Conflict Prevention**: Real-time slot availability checking and database-backed partial unique indexing to prevent double-booking active time slots.
- **Booking Lifecycle Management**: Customers can cancel `Pending`/`Confirmed` bookings; admins manage transitions (`Pending` → `Confirmed`/`Rejected` → `In Progress` → `Completed`).
- **Admin Dashboard**: Platform metrics, recent bookings, customer directory, request queue, and full CRUD management.

---

## System Architecture

```text
[ React + Vite + Tailwind CSS (client/) ]
                  │  REST API (/api/v1) + Bearer JWT
                  ▼
[ Node.js + Express API (server/) ]
   ├── Middleware: Helmet, CORS, Rate Limiter, JWT Auth, Role Guard, Zod Validation
   ├── Controllers: HTTP request/response handling
   ├── Services: AI triage (ai.service.js), booking rules (booking.service.js), catalog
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
- **AI**: Google Gemini (`@google/genai`)
- **Testing**: Vitest, Supertest, `mongodb-memory-server`, React Testing Library
- **CI/CD & Hosting**: GitHub Actions, Vercel (Frontend), Render (Backend)

---

## Folder Structure

```text
Smart Service Booking/
├── .github/workflows/
│   ├── ci.yml
│   └── cd.yml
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

### 2. Configure Environment Variables

Copy the example files (never commit `.env` files):
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env`:**
- `PORT`: Backend port (default `5000`)
- `NODE_ENV`: `development` or `production`
- `MONGODB_URI`: Your MongoDB Atlas connection string
- `JWT_SECRET`: Random secret string (at least 16+ characters)
- `JWT_EXPIRES_IN`: Token lifetime (e.g., `1d`)
- `AI_PROVIDER`: `gemini`
- `GEMINI_API_KEY`: Your Google AI Studio API key
- `AI_MODEL`: `gemini-3.5-flash-lite` (free-tier compatible)
- `CLIENT_URL`: Frontend origin for CORS (e.g., `http://localhost:5173`)

**`client/.env`:**
- `VITE_API_BASE_URL`: Backend REST API URL (e.g., `http://localhost:5000/api/v1`)

### 3. Run Locally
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

- **Auth**: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- **Users**: `GET /users/me`, `PATCH /users/me`
- **Services**: `GET /services`, `GET /services/:id`, `POST /services` (Admin), `PATCH /services/:id` (Admin), `DELETE /services/:id` (Admin)
- **Requests**: `POST /requests`, `GET /requests/my`, `GET /requests/:id`, `GET /requests` (Admin)
- **AI**: `POST /ai/classify`, `POST /ai/recommend`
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

## Git Workflow & CI/CD

- **Branches**: Develop features on `feature/*` branches, open Pull Requests into `develop`, and merge `develop` into `main` for production releases.
- **CI (`.github/workflows/ci.yml`)**: Runs on pushes and PRs to `main` and `develop`. Executes frontend lint/test/build and backend lint/test.
- **CD (`.github/workflows/cd.yml`)**: Runs after CI passes on `main`. Requires GitHub Secrets:
  - `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
  - `RENDER_DEPLOY_HOOK_URL`
- **Branch Protection**: Enable "Require a pull request before merging" and "Require status checks to pass before merging" (`Frontend Lint, Test & Build`, `Backend Lint & Test`) on `main` in GitHub Repository Settings.
