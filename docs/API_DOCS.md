# REST API Reference — URBANE SOLE

Base URL: `/api` (proxied to `http://127.0.0.1:8000/api` in development).

Authentication uses **Django Session Authentication** with **CSRF protection** (`X-CSRFToken` header automatically attached by `frontend/src/services/api.js`).

---

## 1. Authentication & Account (`/api/auth/`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/auth/csrf/` | Public | Sets `csrftoken` cookie |
| `POST` | `/auth/register/` | Public | Creates customer account + `UserProfile`, starts session |
| `POST` | `/auth/login/` | Public | Authenticates via email & password |
| `POST` | `/auth/logout/` | Auth | Ends session |
| `GET` / `PATCH` | `/auth/me/` | Auth | Read or update profile details |
| `POST` | `/auth/change-password/` | Auth | Change signed-in user's password |
| `POST` | `/auth/forgot-password/` | Public | Sends password reset email (console backend in dev) |
| `POST` | `/auth/reset-password/` | Public | Completes password reset with `uid` + `token` |
| `GET` / `POST` | `/auth/addresses/` | Auth | List or create saved shipping addresses |
| `PATCH` / `DELETE` | `/auth/addresses/<id>/` | Auth | Update or delete saved address |

---

## 2. Catalog, Content & Forms (`/api/`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/home/` | Public | Hero banners, promo banners, categories, new/best/trending/featured products |
| `GET` | `/filters/` | Public | All categories, brands, shoe sizes, and colors for Shop filters |
| `GET` | `/products/` | Public | Filtered & paginated catalog (`search`, `category`, `brand`, `gender`, `min_price`, `max_price`, `size`, `color`, `collection`, `sort`, `page`) |
| `GET` | `/products/<slug>/` | Public | Full product detail with images, variants, stock, specs & reviews |
| `GET` | `/products/<slug>/related/` | Public | Related footwear suggestions |
| `GET` / `POST` | `/products/<slug>/reviews/` | Public / Auth | Read or submit customer review |
| `GET` | `/categories/` | Public | Active categories with product counts |
| `GET` | `/brands/` | Public | Active brands with product counts |
| `GET` | `/sizes/` | Public | Shoe size guide table (UK / EU / US / cm) |
| `GET` | `/content/<slug>/` | Public | CMS page content (`about`, `faq`, `shipping-policy`, `return-policy`, `privacy-policy`, `terms`) |
| `POST` | `/contact/` | Public | Submit contact message |
| `POST` | `/newsletter/` | Public | Subscribe email to newsletter |

---

## 3. Cart & Wishlist (`/api/cart/`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/cart/` | Public / Auth | Get cart items & server-calculated totals |
| `POST` | `/cart/items/` | Public / Auth | Add variant to cart (validates stock) |
| `PATCH` / `DELETE` | `/cart/items/<id>/` | Public / Auth | Update quantity / swap shoe size / remove item |
| `POST` | `/cart/clear/` | Public / Auth | Empty cart |
| `GET` | `/cart/wishlist/` | Auth | List wishlisted products |
| `POST` | `/cart/wishlist/toggle/` | Auth | Add or remove product from wishlist |

---

## 4. Orders & Payments (`/api/orders/`, `/api/payments/`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders/validate-coupon/` | Auth | Validate coupon & return server-calculated discount |
| `POST` | `/orders/checkout/` | Auth | Atomic checkout (`select_for_update` stock lock + server pricing) |
| `GET` | `/orders/` | Auth | Current user's order history |
| `GET` | `/orders/<order_number>/` | Auth | Order details |
| `GET` | `/orders/<order_number>/track/` | Public / Auth | Order tracking status |
| `POST` | `/orders/<order_number>/return/` | Auth | Submit return request for delivered order |
| `GET` | `/payments/` | Auth | Current user's payment history |

---

## 5. Custom Admin Dashboard (`/api/admin/`)

All endpoints require **`IsAdminRole`** (`role` in `admin`, `staff`, or `is_superuser`).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/overview/` | KPI cards, monthly sales chart, low stock alerts, recent orders |
| `GET` | `/admin/reports/?min_revenue=` | Raw SQL reports (category revenue, top shoes, top customers + SQL reference) |
| `GET` / `POST` | `/admin/products/` | List or create products (multipart image upload) |
| `GET` / `PATCH` / `DELETE` | `/admin/products/<id>/` | Read, update, publish/unpublish, or delete product |
| `POST` | `/admin/products/<id>/variants/` | Add size/color variant + inventory row |
| `DELETE` | `/admin/product-images/<id>/` | Delete product image |
| `GET` | `/admin/inventory/?low_only=&search=` | View inventory across all variants |
| `PATCH` | `/admin/inventory/<variant_id>/` | Parameterized SQL `UPDATE` for variant stock |
| `GET` / `POST` / `PATCH` / `DELETE` | `/admin/categories/`, `/admin/brands/` | Manage categories & brands |
| `GET` / `PATCH` | `/admin/orders/`, `/admin/orders/<id>/` | Manage order status, tracking & returns/refunds |
| `GET` / `PATCH` | `/admin/customers/`, `/admin/customers/<id>/` | Customer profiles, order history & active toggle |
| `GET` / `POST` / `PATCH` / `DELETE` | `/admin/coupons/` | Manage discount coupons |
| `GET` / `POST` / `PATCH` / `DELETE` | `/admin/banners/` | Manage hero & promo banners |
| `GET` / `PATCH` / `DELETE` | `/admin/reviews/` | Approve, hide, or delete reviews |
| `GET` / `PATCH` / `DELETE` | `/admin/messages/`, `/admin/subscribers/<id>/` | Manage contact messages & delete subscribers via SQL |
| `GET` / `PUT` | `/admin/content/<slug>/` | Edit About, FAQ & Policy pages |
