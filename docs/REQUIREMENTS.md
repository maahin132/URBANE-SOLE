# Requirements & Downloads — URBANE SOLE

Everything required to install and run **URBANE SOLE** locally.

---

## 1. System Software (Download Links)

| Software | Version | Download Link |
| :--- | :--- | :--- |
| **Python** | 3.11+ (tested on 3.15) | https://www.python.org/downloads/ |
| **Node.js (includes npm)** | 18+ LTS | https://nodejs.org/ |
| **MySQL Server** | 8.0+ | https://dev.mysql.com/downloads/mysql/ |
| **MySQL Workbench** *(optional GUI)* | 8.0+ | https://dev.mysql.com/downloads/workbench/ |
| **Git** | Latest | https://git-scm.com/downloads |
| **FFmpeg** *(optional, for re-encoding `hero.mp4`)* | Latest | https://ffmpeg.org/download.html |

> **Tip:** On Windows, during Python setup check **"Add python.exe to PATH"**. Note that `imageio-ffmpeg` is already included in `backend/requirements.txt` as a bundled fallback.

---

## 2. Backend Python Packages (`backend/requirements.txt`)

Install directly from project root or `backend/`:

```powershell
# From project root
pip install -r requirements.txt

# Or inside virtual environment (recommended)
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

Pinned packages:
- `Django==5.2.20` — Web framework & ORM
- `djangorestframework==3.18.3` — REST API layer
- `PyMySQL==1.2.4` — Pure-Python MySQL driver (works cleanly on Python 3.11–3.15)
- `cryptography==51.0.1` — Required by MySQL 8 `caching_sha2_password` auth
- `django-cors-headers==4.9.0` — Cross-origin & credential support
- `python-dotenv==1.2.4` — Environment variable loading from `.env`
- `pillow==13.0.0` — Image upload handling (`ImageField`)
- `imageio-ffmpeg==0.8.2` — Bundled FFmpeg binary for hero video optimization

---

## 3. Frontend Node Packages (`frontend/package.json`)

Install inside `frontend/`:

```powershell
cd frontend
npm install
```

Core dependencies:
- `react` & `react-dom` (`^18.3.1`)
- `react-router-dom` (`^7.1.1`)
- `framer-motion` (`^11.15.0`) — Scroll hero video scrubbing, page transitions, interactive UI
- `axios` (`^1.7.9`) — API client with automatic CSRF token cookie handling
- `lucide-react` (`^0.468.0`) — Crisp UI icons
- `vite` (`^6.0.5`) — Fast dev server & production bundler
