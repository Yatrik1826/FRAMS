# Face Recognition Attendance Management System

Enterprise-grade full-stack attendance platform using face recognition, built with FastAPI, React, and MongoDB.

## Features

- JWT authentication with RBAC (`admin`, `teacher`, `student`)
- Student lifecycle management
- Face registration and encoding persistence
- Real-time webcam recognition loop
- Unknown face + basic liveness checks
- Automatic attendance marking and manual override
- Daily/monthly analytics and dashboard charts
- CSV export for attendance
- Admin logs and platform stats
- Dark/light mode and responsive modern UI
- Backend + API + UI test suites

## Architecture

- Backend: FastAPI + Motor (async MongoDB) + OpenCV + `face_recognition`
- Frontend: React (Vite), Tailwind CSS, Zustand, Axios, Recharts + Chart.js
- Database collections:
  - `users`
  - `students`
  - `attendance`
  - `logs`

## Project Structure

```text
backend/
  app/
    auth/
    database/
    models/
    routes/
    schemas/
    services/
    utils/
  tests/

frontend/
  src/
    components/
    pages/
    services/
    hooks/
    store/
    layouts/
```

## Backend Setup

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# Linux/macOS
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

API docs:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend URL:
- `http://localhost:5173`

## Seed Admin User (first run)

Use `POST /api/v1/auth/register` with:

```json
{
  "name": "System Admin",
  "email": "admin@attendance.com",
  "password": "admin123",
  "role": "admin"
}
```

Then login from the UI.

## Recognition Flow

1. Add student from Student Management.
2. Register face from Face Registration page.
3. Open Attendance Monitoring page.
4. Webcam frame is sent to `/attendance/recognize`.
5. If known + liveness passed, frontend calls `/attendance/auto-mark`.

## Attendance Rules

- `present` if marked on or before configured office start time.
- `late` if marked after office start time.
- `absent` inferred in dashboard/report when no attendance is present.

## Testing

Backend tests:

```bash
cd backend
pytest
```

Frontend tests:

```bash
cd frontend
npm run test
```

## Production Notes

- Use HTTPS and secure reverse proxy.
- Rotate `SECRET_KEY` and manage secrets via vault/secret manager.
- Store face embeddings encrypted-at-rest where required by policy.
- Add rate limiting and audit retention policy.
- Replace basic liveness with dedicated anti-spoofing model for high-security deployments.
