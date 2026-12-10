# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** using **Node.js, TypeScript, Express, SQLite (`better-sqlite3`), React, Vite, and Tailwind CSS**.

---

## Features

### Authentication & Role-Based Access Control
- User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT bearer authentication.
- Protected event and booking APIs with role-based authorization (`user` vs `admin`).
- Automatic idempotent seeding of demo User and Admin accounts on first server boot.

### Event Discovery & Management
- **Upcoming Events Dashboard**: Displays upcoming events sorted chronologically, with real-time seat availability badges, sold-out indicators, and past-event guards.
- **Multi-Criteria Search & Filtering**: Filter by keyword/name/event code, venue, category (`concert`, `conference`, `sports`, `theatre`), price range, date range, and optional past-event inclusion.
- **Admin Console**: Dedicated management view for administrators to create, update, and delete events, enforce unique `eventCode` values, and add seats to existing events.

### Ticket Booking & Cancellation Rules
- **Atomic Booking Transactions**: Ticket bookings verify whole-number ticket counts (`>= 1` and `<= seatsAvailable`), reject past events, lock the ticket price at booking time (`totalPrice = price * tickets`), record `bookedAt`, and decrement `seatsAvailable` atomically in SQLite.
- **Self-Service Cancellations**: Users can view their booking history (`My Bookings`) and cancel confirmed bookings before the event starts. Cancellations cannot be repeated and atomically return tickets to `seatsAvailable`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend API** | Node.js, TypeScript, Express 4, Zod, `jsonwebtoken`, `bcryptjs` |
| **Database** | SQLite persisted to disk via `better-sqlite3` (WAL mode + foreign keys) |
| **Frontend SPA** | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons |
| **Testing** | Vitest, Supertest, React Testing Library, `@vitest/coverage-v8` |

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/         # Environment configuration
│   │   ├── controllers/    # Request validation & HTTP handlers
│   │   ├── db/             # SQLite schema, mappers, and database seeder
│   │   ├── middleware/     # JWT auth, admin guard, and error handling
│   │   ├── models/         # Shared domain TypeScript interfaces
│   │   ├── repositories/   # Parameterized SQLite queries & transactions
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # Business rules & domain logic
│   │   ├── app.ts          # Express application factory
│   │   └── server.ts       # HTTP server entrypoint
│   └── tests/              # Supertest + Vitest integration suites
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, EventCard, EventFilters, Modals
│   │   ├── context/        # AuthContext (JWT persistence & session check)
│   │   ├── pages/          # AuthPage, EventsDashboard, MyBookingsPage, AdminConsolePage
│   │   ├── services/       # Typed API client
│   │   ├── test/           # Vitest + React Testing Library specs
│   │   └── utils/          # Formatting and category helpers
├── docs/screenshots/       # Application screenshots
└── prompts/                # Raw AI conversation history
```

---

## Local Setup & Running the Application

### Prerequisites
- **Node.js** v20+ (tested on Node v22.18.0) and **npm** v10+

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Optional: customize PORT, JWT_SECRET, or DATABASE_PATH
npm run build
npm start              # Or `npm run dev` for hot-reload during development
```

The backend API starts on `http://localhost:4000` and automatically initializes and seeds `./data/database.sqlite` on first run (you can also run `npm run seed` manually).

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite proxies `/api/*` requests directly to `http://localhost:4000`.

### Seeded Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| **User** | `alex@eventhub.com` | `User@123` |
| **Admin** | `admin@eventhub.com` | `Admin@123` |

---

## REST API Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new standard user account |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Protected | Fetch current authenticated user |
| `GET` | `/api/events` | Protected | List upcoming events (`?includePast=true` optional) |
| `GET` | `/api/events/search` | Protected | Search by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Protected | Fetch single event details |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": number }` for an upcoming event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": number }` to an event |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings with event metadata |
| `POST` | `/api/bookings/:id/cancel` | Protected (Owner) | Cancel a confirmed booking before the event starts |

---

## Screenshots

### 1. Sign In & Registration
![Sign In Screen](docs/screenshots/01-login.png)

### 2. Upcoming Events Dashboard & Filters
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Interactive Ticket Booking Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Cancellation View
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Console — Event & Seat Management
![Admin Console](docs/screenshots/05-admin-console.png)

---

## Test Report

### Backend Integration Tests (`cd backend && npm run test:coverage`)
- **Test Files:** `3 passed (3)` (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`)
- **Total Tests:** `30 passed (30)`
- **Code Coverage (`@vitest/coverage-v8`):**
  - Overall (`src/**/*.ts` excluding `server.ts` & `types.ts`): **84.31% Statements | 87.50% Branches | 98.75% Functions | 84.31% Lines**
  - Controllers: **96.59%**
  - Repositories: **97.46%**
  - Services: **94.76%**
  - Routes & Error Utilities: **100%**

### Frontend Component Tests (`cd frontend && npm test`)
- **Test Files:** `1 passed (1)` (`src/test/App.test.tsx`)
- **Total Tests:** `7 passed (7)` — covering `EventCard` (upcoming, sold-out, past-event, admin controls), `BookingModal` (dynamic price calculation & submission), `AuthPage` (mode toggle & registration submit), and `MyBookingsPage` (cancel eligibility & API mutation).

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used inside the workspace as a pair-programming assistant throughout architecture design, strict Red-Green-Refactor TDD cycles, frontend implementation, and verification.

### How AI Was Used
1. **Architecture & TDD Scaffolding**: Collaborated with Antigravity to structure the backend into clean repository, service, controller, and middleware layers backed by SQLite transactions, and to author failing integration tests first (`Red` phase) before writing implementation code (`Green` phase) and extracting shared row mappers (`Refactor` phase).
2. **Edge-Case & Concurrency Hardening**: Used AI to review business-rule edge cases—including case-insensitive `eventCode` uniqueness, price-at-booking-time immutability, atomic seat decrements in SQLite transactions, and owner-only cancellation guards.
3. **Frontend UI & Component Testing**: Leveraged AI to rapidly build a responsive Tailwind CSS v4 + React SPA (`AuthPage`, `EventsDashboard`, `MyBookingsPage`, `AdminConsolePage`) and React Testing Library tests, followed by automated headless browser verification and screenshot capture.
4. **Commit Discipline**: Recorded AI collaboration transparently with `Co-authored-by` trailers on all AI-assisted commits and exported the raw conversation log into `prompts/`.

### Reflection on Workflow Impact
Working with an AI assistant accelerated boilerplate setup, Tailwind styling, and comprehensive test matrix generation while preserving strict engineering discipline through TDD. Writing failing Supertest specs before implementing each endpoint ensured the AI's implementation always conformed to exact domain rules rather than guesswork, and reviewing TypeScript compiler feedback alongside live browser verification caught subtle issues (such as Express v5 `req.params` typing and Vite/Vitest config separation) early.
