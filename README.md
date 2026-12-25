# URBANE SOLE — Full-Stack Footwear E-Commerce

A modern, minimalist full-stack footwear e-commerce platform built with **React + Vite + Framer Motion** and **Django 5.2 + Django REST Framework + MySQL 8**.

Includes a **scroll-scrubbed hero video**, cohesive editorial storefront, cart & checkout with server-side pricing validation, full customer account portal, and a custom **Admin Dashboard** with parameterized raw SQL reporting.

---

## Documentation

| Guide | Description |
| :--- | :--- |
| [REQUIREMENTS.md](docs/REQUIREMENTS.md) | System prerequisites, download links, and package lists |
| [SETUP_GUIDE.md](docs/SETUP_GUIDE.md) | Step-by-step installation guide (MySQL, Django, React, FFmpeg) |
| [API_DOCS.md](docs/API_DOCS.md) | Complete REST API endpoint reference |
| [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Relational MySQL tables, relationships & ER diagram |
| [SQL_GUIDE.md](docs/SQL_GUIDE.md) | Plain-language guide to the parameterized SQL reporting queries |

---

## Project Structure

```text
URBANE SOLE/
├── requirements.txt            # Root shortcut (-r backend/requirements.txt)
├── backend/
│   ├── requirements.txt        # Pinned Python dependencies
│   ├── .env.example            # Environment variable template
│   ├── urbane_sole/            # Django settings, MySQL config & root URLs
│   ├── users/                  # Custom User, UserProfile, Address, Session+CSRF Auth
│   ├── products/               # Categories, Brands, Products, Images, Sizes, Variants, Inventory, Reviews, Banners, CMS
│   ├── cart/                   # Guest & User Cart, CartItems, Wishlist
│   ├── orders/                 # Coupons, Orders, OrderItems, atomic checkout & returns
│   ├── payments/               # Payment records linked 1:1 with Orders
│   ├── dashboard/              # Custom Admin APIs + parameterized SQL repository
│   └── media/                  # Product & banner photography
├── frontend/
│   ├── public/videos/          # Scroll-scrubbed hero.mp4 & hero-poster.jpg
│   └── src/
│       ├── components/         # Header, Footer, CartDrawer, ProductCard, ProtectedRoute, MotionPrimitives
│       ├── context/            # AuthContext, CartContext, ToastContext
│       ├── layouts/            # StoreLayout, AdminLayout
│       ├── pages/              # Storefront, Auth, Account, Info & Custom Admin Panel pages
│       ├── services/           # Axios client with automatic CSRF handling
│       ├── styles/             # Modular CSS3 stylesheets & design tokens
│       └── utils/              # Currency, date, and status formatting
└── docs/                       # Markdown documentation
```

---

## Quick Start

### 1. Create MySQL Database
```sql
CREATE DATABASE urbane_sole CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (Django + MySQL)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
# Edit backend\.env with your MySQL DB_USER and DB_PASSWORD
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_data
.\venv\Scripts\python.exe manage.py runserver
```

### 3. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Accounts (from `seed_data`)
- **Admin Dashboard (`/admin-panel`)**: `admin@urbanesole.com` / `Admin@1234`
- **Customer Account**: `aarav@example.com` / `Customer@1234`
- **Sample Coupons**: `WELCOME10` (10% off ≥ ₹2,000), `SOLE500` (₹500 off ≥ ₹5,999)

---

## Replacing the Hero Scroll Video
Encode any custom video with all-I keyframes (`-g 1`) for instant frame-accurate scroll scrubbing:
```bash
ffmpeg -i input.mp4 -an -vf scale=1920:-2 -g 1 -crf 26 -movflags +faststart frontend/public/videos/hero.mp4
```
