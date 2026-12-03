# CSULB Campus Resource Finder (Phase 1 & Phase 2)

A campus web application and PWA for California State University, Long Beach (CSULB) students featuring interactive campus and indoor navigation, live bus tracking, class schedule parsing (`.ics` and image OCR), authentication with MFA/SSO, marketplace listings, seller chat, study groups, live events, a basic needs directory, and a rewards/gamification engine[cite: 1].

---

## Tech Stack & Architecture Overview

* **Frontend**: React, TypeScript, Vite, Service Worker (`public/sw.js`), Jest (`jest.config.ts`, `tests/jest.config.js`, `tests/jest.config.cjs`)
* **Backend**: Node.js, TypeScript (`src/server.ts`), Python services (`icsParser.py`, `imageParser.py`, `scheduleCrud.py`, `db_demo.py`)
* **Database & ORM**: PostgreSQL (NeonDB), Prisma (`prisma/schema.prisma`, `prisma.config.ts`), raw SQL (`src/backend/schema.sql`), database utilities (`src/backend/db.ts`, `src/utils/db.ts`, `test-db.ts`)
* **CI/CD**: GitHub Actions (`.github/workflows/neon_workflow.yml`, `.github/workflows/phase2-ci.yml`)
* **OCR Asset**: Tesseract English traineddata (`eng.traineddata`) for image-based schedule parsing[cite: 1]

---

## Project Structure

```text
Phase1-main/
├── .github/workflows/       # CI/CD workflows (neon_workflow.yml, phase2-ci.yml)
├── prisma/                  # Prisma schema (schema.prisma)
├── public/                  # PWA service worker (sw.js)
├── src/
│   ├── auth/                # Auth, MFA, middleware, SSO, schedule routing
│   ├── backend/             # Express auth/schedule routes, DB helpers, schema.sql, Python parsers/CRUD
│   ├── config/              # Security configuration
│   ├── controllers/         # Study group controllers
│   ├── events/              # Events & live events services
│   ├── frontend/            # React views (App.tsx, CampusMap.tsx, IndoorNavigator.tsx, ScheduleViewer.tsx, Auth/MFA, etc.)
│   ├── gamification/        # Rewards engine
│   ├── marketplace/         # Marketplace service
│   ├── routes/              # API routes (busTrackRouter.ts, studyGroup.routes.ts, marketplaceAuthRoutes.ts, index.ts)
│   ├── services/            # Chat service
│   ├── types/               # TypeScript type definitions
│   ├── utils/               # DB, email, and marketplace auth helpers
│   └── server.ts            # Main backend server entry point
├── src/__tests__/           # Phase 1 Jest test suite
├── tests/                   # Phase 2 Jest test suite & configs
├── db_demo.py               # Python database demo script
├── package.json             # Node dependencies and npm scripts
└── tsconfig.json            # TypeScript configuration
```[cite: 1]

---

## Prerequisites

* **Node.js & npm** (for TypeScript/React frontend, Express/Node backend, Prisma, and Jest)
* **Python 3** (for `icsParser.py`, `imageParser.py`, `scheduleCrud.py`, and `db_demo.py`, plus OCR dependencies if running image parsing locally)
* **PostgreSQL** (local instance or hosted database such as NeonDB)[cite: 1]

---

## Setup & Installation

1. **Extract and enter the project directory**
   ```bash
   unzip Phase1and2.zip
   cd Phase1-main
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Set up Python environment (for schedule parsing & DB scripts)**
   Create and activate a virtual environment, then install the required Python packages for `.ics` parsing, image OCR (`eng.traineddata`), schedule CRUD, and database scripts[cite: 1].

4. **Configure environment variables**
   Create a `.env` file in `Phase1-main/` using the template below and follow the instructions on how to obtain each value[cite: 1].

5. **Initialize the database**
   * Apply Prisma schema or SQL definitions (`prisma/schema.prisma` and `src/backend/schema.sql`) to your PostgreSQL database[cite: 1].
   * Run `test-db.ts` or `db_demo.py` to verify database connectivity[cite: 1].

---

## `.env` Template & How to Get Each Value

Create a `.env` file in the root of `Phase1-main/`[cite: 1]:

```env
DATABASE_URL=postgresql://neondb_owner:npg_WCJAVgXD2Z3j@ep-silent-field-b5tmfrcp-pooler.c-7.us-east-2.aws.neon.tech/neondb?sslmode=require
MFA_ENCRYPTION_KEY=

EMAIL_USER=
EMAIL_PASS=
JWT_SECRET_KEY=
JWT_SECRET=
VITE_GOOGLE_MAPS_API_KEY=
```

### How to Fill In Each Variable

* **`DATABASE_URL`**
  * In the [Neon Console](https://console.neon.tech/), open your project and database (`neondb`), then go to **Dashboard / Connection Details** and copy the pooled PostgreSQL connection string (`?sslmode=require`).
  * Keep your real password private and never commit `.env` to Git; if a connection string was ever shared publicly or in chat, reset the role password in Neon and update `DATABASE_URL`.

* **`MFA_ENCRYPTION_KEY`**
  * Generate a strong random encryption key (for example, a 32-byte hex or base64 string) using a cryptographic generator rather than typing a guess or word.
  * For example, in a terminal with OpenSSL or Node.js:
    ```bash
    openssl rand -hex 32
    ```
    *(Or `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.)*

* **`JWT_SECRET_KEY` and `JWT_SECRET`**
  * Generate strong, random signing secrets (for example, `openssl rand -hex 32` or `openssl rand -base64 48`).
  * Check `src/config/security.ts`, `src/auth/authService.ts`, and `src/backend/authRouter.ts` to confirm whether your code reads `JWT_SECRET_KEY`, `JWT_SECRET`, or both—you can set each to its own strong random value or match what your auth modules expect[cite: 1].

* **`EMAIL_USER` and `EMAIL_PASS`**
  * Set `EMAIL_USER` to the sender email address configured in `src/utils/emailService.ts` (such as a Gmail address if using Gmail SMTP)[cite: 1].
  * If using an email provider that requires an **App Password** (such as Gmail with 2-Step Verification enabled), generate an App Password in your account security settings and paste it into `EMAIL_PASS` rather than using your regular login password.

* **`VITE_GOOGLE_MAPS_API_KEY`**
  * Go to the [Google Cloud Console](https://console.cloud.google.com/), create or select a project, and enable billing.
  * Under **APIs & Services → Enabled APIs & Services**, enable the Google Maps APIs used by `CampusMap.tsx` and `IndoorNavigator.tsx` (such as **Maps JavaScript API**)[cite: 1].
  * Go to **APIs & Services → Credentials → Create Credentials → API key**, copy the key into `VITE_GOOGLE_MAPS_API_KEY`, and restrict the key (by HTTP referrers for frontend/Vite usage and by allowed APIs) in Google Cloud.

---

## Running the Application

Run the backend and frontend in separate terminals[cite: 1]:

* **Backend**:
  ```bash
  npm run dev
  ```
* **Frontend** (exposed on your network so the app can be run on any device):
  ```bash
  npx vite --host
  ```[cite: 1]

---

## Running Tests & CI

* **Jest Test Suites**: Run unit/integration tests located in `src/__tests__/phase1-features.test.ts` and `tests/phase2.test.ts` using Jest (`jest.config.ts`, `tests/jest.config.js`, `tests/jest.config.cjs`)[cite: 1].
* **GitHub Actions Workflows**: Check `.github/workflows/neon_workflow.yml` and `.github/workflows/phase2-ci.yml` to see the automated build, database, and test steps configured for the repository[cite: 1].

---

## Notes & Current Status

* The archive (`Phase1and2.zip`) contains code and test files across Phase 1 and Phase 2, including sample/test artifacts (`src/testschedule.ics`, `neon-test.txt`, `neon-migration-test.txt`)[cite: 1].
* Check `package.json`, `prisma.config.ts`, `src/config/security.ts`, `src/backend/db.ts`, `src/utils/emailService.ts`, and the Python scripts directly if any additional variables or scripts are referenced in your local code[cite: 1].
