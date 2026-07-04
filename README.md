# LearnAI LMS

A full-stack AI-powered learning management system with role-based workspaces for super administrators, administrators, teachers, and students.

## Included

- JWT authentication and role-based authorization
- User administration with activation controls
- Course, lesson, enrollment, and learning-progress workflows
- Quiz API with scored attempts and feedback
- Role-specific dashboard analytics
- Gemini AI tutor grounded in course content
- Gemini course-outline generator for teaching staff
- Responsive blue-and-white React interface
- MySQL migration and initial super-admin seed

## Requirements

- Node.js 20.19 or newer
- MySQL 8, or Docker Desktop
- A Gemini API key for AI features (the rest of the LMS works without one)

## Setup

1. Install packages from the project root:

   ```powershell
   npm install
   ```

2. Copy environment templates:

   ```powershell
   Copy-Item backend/.env.example backend/.env
   Copy-Item frontend/.env.example frontend/.env
   ```

3. Edit `backend/.env`. Set a strong `JWT_SECRET`, your MySQL credentials, and optionally `GEMINI_API_KEY`.

4. Start MySQL locally, or use Docker:

   ```powershell
   docker compose up -d
   ```

   The Docker credentials are user `root`, password `root`, database `ai_lms_db`.

5. Create the schema and seed the super administrator:

   ```powershell
   npm run db:migrate
   npm run db:seed
   ```

6. In two terminals, start both services:

   ```powershell
   npm run dev:backend
   npm run dev:frontend
   ```

Open `http://localhost:5173`. The API runs at `http://localhost:5000/api`.

Initial login: `owner@learnai.local` with the `SEED_ADMIN_PASSWORD` value (default: `ChangeMe123!`). Change it before any real deployment.

## Project structure

```text
frontend/src/
  api/          HTTP client
  components/   shared layout and interface components
  context/      authentication state
  pages/        role-aware application screens
backend/src/
  config/       environment and MySQL pool
  controllers/  request handlers
  database/     migration, schema, and seed
  middleware/   authentication and error handling
  models/       database-domain models
  routes/       feature-based REST endpoints
  services/     Gemini and PDF processing services
  uploads/      locally stored learning documents
  utils/        shared HTTP utilities
backend/app.js  Express configuration
backend/server.js API process entry point
```

Authenticated PDF extraction is available at `POST /api/documents/extract`. Send a
`multipart/form-data` request with the PDF in the `document` field.
