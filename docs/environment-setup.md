# Environment Setup — Windows 11 (PowerShell)

## 1. Python Virtual Environment
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r backend\requirements.txt
```
If PowerShell blocks script execution (`ExecutionPolicy`), invoke the venv interpreter directly without activating:
```powershell
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

## 2. PostgreSQL Local Setup
1. Install PostgreSQL 16+ for Windows and ensure the `postgresql-x64-16` service is running.
2. Create the local database:
```powershell
psql -U postgres -c "CREATE DATABASE farmer_fertilizer_demo;"
```
3. Copy `.env.example` to `.env` (at repo root and/or `backend/.env`) and set `DATABASE_URL`:
```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/farmer_fertilizer_demo
```
4. Test connection and run Alembic migrations:
```powershell
cd backend
..\.venv\Scripts\python.exe -m alembic upgrade head
..\.venv\Scripts\python.exe -m alembic current
```
5. Seed synthetic demo data (idempotent):
```powershell
cd ..
.\.venv\Scripts\python.exe scripts\seed_demo_data.py
```
6. Reset demo data cleanly:
```powershell
.\.venv\Scripts\python.exe scripts\seed_demo_data.py --reset
```

## 3. Running Backend & Frontend (Two PowerShell Terminals)
Terminal 1 (Backend):
```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Verify:
- Health: `http://localhost:8000/api/v1/health`
- Swagger UI: `http://localhost:8000/docs`

Terminal 2 (Frontend):
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
