# Ethara Task Manager

A full-stack Team Task Manager with **AI-powered priority suggestions**, built for Ethara AI.

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | FastAPI (Python) |
| Database | PostgreSQL |
| Auth | JWT (python-jose + bcrypt) |
| ORM | SQLAlchemy |
| AI | NLP-based task priority engine |
| Deployment | Railway |

## ✨ Features

- **Authentication** — Signup/Login with JWT, role-based access (Admin/Member)
- **Projects** — Create, manage, view projects; add/remove members
- **Tasks** — Full CRUD with Kanban board (Todo / In Progress / Done)
- **AI Priority Engine** — Automatically suggests task priority using NLP keyword analysis
- **Dashboard** — Stats overview, progress tracking, overdue alerts
- **Role-Based Access** — Admins see all projects/tasks; members see only their own

## 🛠️ Local Development

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your DATABASE_URL and SECRET_KEY
uvicorn main:app --reload
```

API docs at: http://localhost:8000/docs

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

App at: http://localhost:5173

## 🚢 Railway Deployment

### 1. Backend on Railway
1. Create new project → Deploy from GitHub repo
2. Set root directory to `backend`
3. Set start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add PostgreSQL plugin
5. Set environment variables:
   - `DATABASE_URL` = Railway's Postgres URL
   - `SECRET_KEY` = a long random string
   - `ALGORITHM` = HS256

### 2. Frontend on Railway
1. Add new service → same repo
2. Set root directory to `frontend`
3. Build command: `npm install && npm run build`
4. Start command: `npx serve dist -p $PORT`
5. Set environment variable:
   - `VITE_API_URL` = your backend Railway URL

## 🤖 AI Feature

The AI Priority Engine analyzes task title and description using NLP keyword matching:

- **Critical**: urgent, emergency, blocker, production down, security breach
- **High**: important, customer, release, deadline, bug, regression
- **Medium**: feature, enhancement, planned, review
- **Low**: nice to have, cleanup, documentation, cosmetic

Each new task gets an `ai_suggested_priority` field shown on the Kanban board (in blue badge).

## 📁 Project Structure

```
ethara-task-manager/
├── backend/
│   ├── main.py              # FastAPI app entry
│   ├── database.py          # SQLAlchemy setup
│   ├── requirements.txt
│   ├── models/              # DB models (User, Project, Task)
│   ├── schemas/             # Pydantic schemas
│   ├── routers/             # API routes (auth, projects, tasks, users)
│   ├── core/                # Security, config, deps
│   └── ai/                  # AI priority engine
└── frontend/
    ├── src/
    │   ├── pages/           # Login, Register, Dashboard, Projects, ProjectDetail
    │   ├── components/      # Layout, etc.
    │   ├── contexts/        # AuthContext
    │   └── api/             # Axios instance
    └── package.json
```

## 📄 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user |
| GET | /api/projects/ | List projects |
| POST | /api/projects/ | Create project |
| GET | /api/projects/{id} | Get project |
| PUT | /api/projects/{id} | Update project |
| DELETE | /api/projects/{id} | Delete project |
| POST | /api/projects/{id}/members | Add member |
| GET | /api/tasks/project/{id} | Get project tasks |
| POST | /api/tasks/project/{id} | Create task |
| PUT | /api/tasks/{id} | Update task |
| DELETE | /api/tasks/{id} | Delete task |
| POST | /api/tasks/{id}/ai-analyze | AI priority analysis |
| GET | /api/tasks/dashboard/stats | Dashboard stats |
| GET | /api/tasks/my-tasks | My assigned tasks |