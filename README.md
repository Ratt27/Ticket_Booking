# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** using **Node.js, TypeScript, Express, MongoDB (`mongoose`), Brevo Transactional Email API, React, Vite, and Tailwind CSS**.

---

## Features

### Authentication & Role-Based Access Control
- User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT bearer authentication.
- Role-based access control backed by MongoDB (`role: 'user' | 'admin'` with a safe fallback to `'user'`). Admins route to `/admin` upon login; standard users route to `/` and are blocked from admin routes.
- Automatic idempotent seeding of demo User and Admin accounts on first server boot, with non-auto-submitting demo credential pre-fill buttons on the sign-in screen.

### Event Discovery, Interactive Seat Map & Management
- **Upcoming Events Dashboard**: Displays upcoming events in an editorial Boutique Box-Office aesthetic (`Fraunces` display serif + `Plus Jakarta Sans` humanist UI on warm alabaster `#FAF8F5` and stone `#F2EFE9` surfaces with terracotta `#C85A32` CTAs), real-time seat availability badges, sold-out indicators, and past-event guards.
- **Interactive Venue Seat Map**: Clicking **Book Now** opens a 6×8 interactive venue seat grid (`Rows A–F`, `1–8` with center aisle) below a curved stage header, color-coded for **Available** (`#2E6F40`), **Selected** (`#C85A32`), and **Reserved** (`#A8A29E`), syncing live seat counts and total pricing.
- **Multi-Criteria Search & Filtering**: Filter by keyword/name/event code, venue, category (`concert`, `conference`, `sports`, `theatre`), price range, date range, and optional past-event inclusion.
- **Admin Console**: Dedicated management view for administrators to create, update, and delete events, enforce unique `eventCode` values, and add seats to existing events.

### Ticket Booking, Email Confirmation & Cancellation Rules
- **Atomic Booking & Seat Reservations**: Ticket bookings verify whole-number ticket counts (`>= 1` and `<= seatsAvailable`), enforce unique `seatIds` (preventing double-booking of seats via MongoDB partial unique indexes), reject past events, lock `totalPrice = price * tickets` at booking time, and decrement `seatsAvailable` atomically using conditional MongoDB updates.
- **Transactional Email Receipts (Brevo)**: Immediately after a booking is persisted to MongoDB, `sendBookingConfirmationEmail` dispatches a formatted HTML booking confirmation email via Brevo (`https://api.brevo.com/v3/smtp/email`) wrapped in `try/catch` so email failures never break or roll back a successful booking.
- **Self-Service Cancellations**: Users can view their booking history (`My Bookings`) with seat badges and cancel confirmed bookings before the event starts. Cancellations cannot be repeated and atomically return tickets and reserved seats back to available inventory.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend API** | Node.js, TypeScript, Express 4, Zod, `jsonwebtoken`, `bcryptjs` |
| **Database** | MongoDB via `mongoose` (with unique & partial compound indexes; `mongodb-memory-server` for isolated tests) |
| **Email Delivery** | Brevo Transactional Email REST API (`https://api.brevo.com/v3/smtp/email`) |
| **Frontend SPA** | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Lucide Icons (`1.75px` stroke) |
| **Testing** | Vitest, Supertest, React Testing Library, `@vitest/coverage-v8` |

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/         # Environment configuration (MongoDB, JWT, Brevo)
│   │   ├── controllers/    # Request validation, HTTP handlers & email dispatch
│   │   ├── db/             # Mongoose connection, document mappers, and database seeder
│   │   ├── middleware/     # JWT auth, admin guard, and error handling
│   │   ├── models/         # Mongoose schemas & shared domain TypeScript interfaces
│   │   ├── repositories/   # Atomic Mongoose queries & aggregation helpers
│   │   ├── routes/         # Express route definitions
│   │   ├── services/       # Business rules & domain logic
│   │   ├── utils/          # Custom HTTP errors & Brevo email helper
│   │   ├── app.ts          # Express application factory
│   │   └── server.ts       # HTTP server entrypoint
│   └── tests/              # Supertest + Vitest + email unit/integration suites
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, EventCard, EventFilters, CategoryBadge, Modals
│   │   ├── context/        # AuthContext (JWT persistence & role normalization)
│   │   ├── pages/          # AuthPage, EventsDashboard, MyBookingsPage, AdminConsolePage
│   │   ├── services/       # Typed API client
│   │   ├── test/           # Vitest + React Testing Library specs
│   │   └── utils/          # Formatting and category helpers
├── .stitch/DESIGN.md       # Extracted Stitch design system specification
├── docs/screenshots/       # Application screenshots
└── prompts/                # Raw unedited AI conversation history
```

---

## Local Setup & Running the Application

### Prerequisites
- **Node.js** v20+ (tested on Node v22.18.0) and **npm** v10+
- **MongoDB** (local `mongod` or a **MongoDB Atlas** cluster URI)
- **Brevo Account** (optional, for live booking confirmation emails via `BREVO_API_KEY` and a verified `BREVO_SENDER_EMAIL`)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Set MONGODB_URI, PORT, JWT_SECRET, BREVO_API_KEY, BREVO_SENDER_EMAIL
npm run build
npm start              # Or `npm run dev` for hot-reload during development
```

Configure `backend/.env` (excluded from Git via `.gitignore`):

```env
PORT=4000
JWT_SECRET=change-this-to-a-strong-random-secret
JWT_EXPIRES_IN=24h
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/eventhub?retryWrites=true&w=majority
BREVO_API_KEY=xkeysib-your-brevo-api-key-here
BREVO_SENDER_EMAIL=your-verified-sender@example.com
```

The backend API starts on `http://localhost:4000`, connects to MongoDB, syncs indexes, and automatically seeds demo accounts and sample events if the `users` collection is empty (you can also run `npm run seed` manually).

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
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": number, "seatIds"?: string[] }` and trigger confirmation email |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": number }` to an event |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings with event metadata |
| `POST` | `/api/bookings/:id/cancel` | Protected (Owner) | Cancel a confirmed booking before the event starts |

---

## Screenshots

### 1. Sign In & Registration
![Sign In Screen](docs/screenshots/01-login.png)

### 2. Upcoming Events Dashboard & Filters
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Interactive Venue Seat Map Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Cancellation View
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Console — Event & Seat Management
![Admin Console](docs/screenshots/05-admin-console.png)

---

## Test Report

### Backend Tests (`cd backend && npm run test:coverage`)
- **Test Files:** `4 passed (4)` (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`, `tests/email.test.ts`)
- **Total Tests:** `36 passed (36)`
- **Code Coverage (`@vitest/coverage-v8`):**
  - Overall (`src/**/*.ts` excluding `server.ts` & `types.ts`): **86.31% Statements | 82.84% Branches | 97.70% Functions | 86.31% Lines**
  - Controllers: **97.05%**
  - Utils (`email.ts`, `errors.ts`): **96.21%**
  - Repositories: **94.47%**
  - Services: **94.05%**
  - Routes & Schemas: **100%**

### Frontend Component Tests (`cd frontend && npm test`)
- **Test Files:** `1 passed (1)` (`src/test/App.test.tsx`)
- **Total Tests:** `11 passed (11)` — covering `EventCard` (upcoming, sold-out, past-event, admin controls), `BookingModal` (interactive 6×8 seat map toggling, live seat count & price calculation, disabled reserved seats), `AuthPage` (mode toggle, registration submit, non-auto-submitting demo credential fill, role-based `/` vs `/admin` routing), and `MyBookingsPage` (cancel eligibility & API mutation).

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Used inside the workspace as a pair-programming assistant throughout architecture design, strict Red-Green-Refactor TDD cycles, MongoDB migration, Brevo transactional email integration, editorial UI design, and automated verification.

### How AI Was Used
1. **Architecture & TDD Scaffolding**: Collaborated with Antigravity to structure the backend into clean repository, service, controller, and middleware layers (starting on SQLite and migrating to MongoDB/Mongoose), authoring failing tests first (`Red` phase) before writing implementation code (`Green` phase) and extracting shared mappers (`Refactor` phase).
2. **Edge-Case & Concurrency Hardening**: Used AI to implement case-insensitive `eventCode` uniqueness, price-at-booking-time immutability, atomic conditional updates (`findOneAndUpdate`) and partial unique indexes on confirmed `seatIds`, safe `'user'` role fallbacks, and non-blocking `try/catch` Brevo email dispatch.
3. **Frontend UI, Interactive Seat Map & Testing**: Leveraged AI to build a responsive Tailwind CSS v4 + React SPA with an Editorial Boutique Box-Office palette (`#FAF8F5` / `#F2EFE9` / `#C85A32`), `Fraunces` + `Plus Jakarta Sans` typography, `1.75px` Lucide outline icons, an interactive 6×8 venue seat map, and React Testing Library component specs verified with headless Chrome screenshots.
4. **Commit Discipline & Transparency**: Recorded AI collaboration with `Co-authored-by` trailers on commits and exported the unedited raw conversation log into `prompts/`.

### Reflection on Workflow Impact
Working with an AI assistant accelerated scaffolding, UI iteration, and test matrix generation while preserving strict engineering discipline through TDD. Writing failing Supertest and React Testing Library specs before implementing each feature kept every change grounded in verifiable behavior, and pairing automated test suites with live headless browser verification caught subtle issues—such as Express v5 `req.params` typing, `Fraunces` variable-font ampersand (`WONK`) overlap, and role-based post-login routing—early.
