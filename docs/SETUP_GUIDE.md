# Local Setup Guide — URBANE SOLE

Follow these steps to run the complete project on your computer.

---

## Step 1: Clone the Repository
```powershell
git clone https://github.com/maahin132/URBANE-SOLE.git
cd URBANE-SOLE
```

## Step 2: Create the MySQL Database
Open MySQL Workbench or the MySQL terminal and run:
```sql
CREATE DATABASE urbane_sole CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Step 3: Set Up the Django Backend
```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

Open `backend\.env` and fill in your local MySQL credentials:
```env
DEBUG=True
SECRET_KEY=replace-with-a-random-long-string
ALLOWED_HOSTS=localhost,127.0.0.1

DB_ENGINE=django.db.backends.mysql
DB_NAME=urbane_sole
DB_USER=root
DB_PASSWORD=your_actual_mysql_password
DB_HOST=127.0.0.1
DB_PORT=3306
```

Run migrations, seed sample footwear data, and launch the server:
```powershell
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_data
.\venv\Scripts\python.exe manage.py runserver
```

Backend runs at: **http://127.0.0.1:8000**

## Step 4: Set Up the React Frontend
Open a **second terminal**:
```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:5173**

The Vite dev server automatically proxies `/api` and `/media` requests to `http://127.0.0.1:8000`, so session cookies and CSRF tokens work seamlessly.

---

## Quick Preview Without MySQL (Optional)
If you want to preview the app temporarily on SQLite without touching `settings.py`:
```powershell
cd backend
$env:DB_ENGINE="django.db.backends.sqlite3"
$env:DB_NAME="preview.sqlite3"
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_data
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

## Updating the Scroll Hero Video
Replace `frontend/public/videos/hero.mp4` with any MP4 encoded using all-intra keyframes (`-g 1`) for instant forward/backward scroll scrubbing:
```bash
ffmpeg -i input.mp4 -an -vf scale=1920:-2 -g 1 -crf 26 -movflags +faststart frontend/public/videos/hero.mp4
```

## Production Build
```powershell
cd frontend
npm run build
```
Output is generated in `frontend/dist/`.
