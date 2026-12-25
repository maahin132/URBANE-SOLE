# URBANE SOLE — Full-Stack Footwear E-Commerce

A modern, minimalist full-stack footwear e-commerce platform built with **React + Vite + Framer Motion** and **Django + Django REST Framework + MySQL**.

## Project Structure

```text
URBANE SOLE/
├── backend/
│   ├── urbane_sole/        # Django project settings, MySQL config & root URLs
│   ├── users/              # Custom User, UserProfile, Address, Session + CSRF Auth
│   ├── products/           # Categories, Brands, Products, Images, Sizes, Variants, Inventory, Reviews, Banners, CMS
│   ├── cart/               # Guest & User Cart, CartItems, Wishlist
│   ├── orders/             # Coupons, Orders, OrderItems, atomic checkout & returns
│   ├── payments/           # Payment records linked 1:1 with Orders
│   ├── dashboard/          # Custom Admin APIs + dedicated parameterized SQL repository
│   └── media/              # Studio footwear & banner photography
├── frontend/
│   └── src/
│       ├── components/     # Header, Footer, CartDrawer, ProductCard, ProtectedRoute, MotionPrimitives
│       ├── context/        # AuthContext, CartContext, ToastContext
│       ├── layouts/        # StoreLayout, AdminLayout
│       ├── pages/          # Home, Shop, ProductDetail, Cart, Checkout, Auth, Account, Info & Admin pages
│       ├── services/       # Axios API client with CSRF cookie handling
│       ├── styles/         # Design tokens & modular CSS3 stylesheets
│       └── utils/          # Currency, date, and status formatting
└── docs/
    └── SQL_GUIDE.md        # Plain-language guide to every raw SQL query used
```

## Quick Start

### 1. MySQL Database
Create the database in MySQL 8:
```sql
CREATE DATABASE urbane_sole CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend Setup
```powershell
cd backend
copy .env.example .env
# Edit .env with your MySQL DB_USER and DB_PASSWORD
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe manage.py makemigrations users products cart orders payments
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_data
.\venv\Scripts\python.exe manage.py runserver
```

### 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173`.

## Demo Credentials (created by `seed_data`)
- **Admin Dashboard (`/admin-panel`)**: `admin@urbanesole.com` / `Admin@1234`
- **Customer Account**: `aarav@example.com` / `Customer@1234`
- **Sample Coupons**: `WELCOME10` (10% off ≥ ₹2,000), `SOLE500` (₹500 off ≥ ₹5,999)
