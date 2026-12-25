# Database Schema — URBANE SOLE (MySQL 8)

All tables are created and maintained via Django migrations (`backend/*/migrations/`). Regular queries use Django ORM; reporting and stock update queries live in `backend/dashboard/sql_repository.py`.

## Tables Overview

| App | Model | MySQL Table | Purpose |
| :--- | :--- | :--- | :--- |
| `users` | `User` | `users` | Email-based auth & role (`customer`, `staff`, `admin`) |
| `users` | `UserProfile` | `user_profiles` | Avatar, DOB, preferred shoe size, newsletter opt-in |
| `users` | `Address` | `addresses` | Saved customer shipping addresses |
| `products` | `Category` | `categories` | Footwear categories (Sneakers, Runners, Boots, Loafers, Formal) |
| `products` | `Brand` | `brands` | Footwear brands |
| `products` | `ShoeSize` | `shoe_sizes` | UK / EU / US / cm size chart |
| `products` | `Product` | `products` | Core shoe details, pricing, discount, specs & collection flags |
| `products` | `ProductImage` | `product_images` | Multiple images per shoe |
| `products` | `ProductVariant` | `product_variants` | Unique `(product, size, color_name)` SKU combination |
| `products` | `Inventory` | `inventory` | Real-time `quantity`, `reserved_quantity`, `low_stock_threshold` |
| `products` | `Review` | `reviews` | Customer ratings & review moderation |
| `products` | `Banner` | `banners` | Hero & promotional campaign banners |
| `products` | `ContactMessage` | `contact_messages` | Customer inquiries from Contact Us page |
| `products` | `NewsletterSubscriber` | `newsletter_subscribers` | Email list subscribers |
| `products` | `SiteContent` | `site_content` | Editable JSON sections for About, FAQ & Policies |
| `cart` | `Cart` | `carts` | Persistent user or guest session cart |
| `cart` | `CartItem` | `cart_items` | Selected variant + quantity |
| `cart` | `Wishlist` | `wishlist` | Saved customer favorites |
| `orders` | `Coupon` | `coupons` | Percentage / fixed coupons with validity & usage limits |
| `orders` | `Order` | `orders` | Order snapshot, server-calculated totals, tracking & returns |
| `orders` | `OrderItem` | `order_items` | Line-item snapshot (price locked at purchase time) |
| `payments` | `Payment` | `payments` | 1:1 payment record (`cod`, `card`, `upi`) |

## Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--|| user_profiles : has
    users ||--o{ addresses : saves
    users ||--o| carts : owns
    users ||--o{ wishlist : saves
    users ||--o{ orders : places
    users ||--o{ reviews : writes

    categories ||--o{ products : contains
    brands ||--o{ products : makes
    products ||--o{ product_images : displays
    products ||--o{ product_variants : offers
    products ||--o{ reviews : receives
    products ||--o{ wishlist : listed_in
    shoe_sizes ||--o{ product_variants : defines
    product_variants ||--|| inventory : tracks

    carts ||--o{ cart_items : holds
    product_variants ||--o{ cart_items : added_as

    coupons ||--o{ orders : applied_to
    orders ||--o{ order_items : contains
    orders ||--|| payments : paid_by
    product_variants ||--o{ order_items : ordered_as
```
