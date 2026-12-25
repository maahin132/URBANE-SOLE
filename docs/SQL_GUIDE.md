# SQL Query Reference Guide — URBANE SOLE

Regular CRUD operations use Django ORM. Dedicated reporting, inventory updates, and analytics queries live in [`backend/dashboard/sql_repository.py`](../backend/dashboard/sql_repository.py) and use **parameterized placeholders (`%s`)** so user input is never concatenated into SQL strings.

## 1. Dashboard Summary (`SELECT`, `SUM`, `COUNT`, `AVG`, `CASE WHEN`)
Calculates total non-cancelled sales, order counts, pending orders, delivered orders, and average order value in one table scan.
```sql
SELECT
    COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_sales,
    COUNT(o.id) AS total_orders,
    SUM(CASE WHEN o.status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
    COALESCE(AVG(CASE WHEN o.status != 'cancelled' THEN o.total_amount END), 0) AS avg_order_value
FROM orders o;
```
**Simple explanation**: `CASE WHEN` counts or sums only rows matching a condition, while `COALESCE(..., 0)` prevents `NULL` when there are no orders yet.

## 2. Revenue by Category (`JOIN`, `GROUP BY`, `HAVING`, `ORDER BY`)
```sql
SELECT
    c.id AS category_id,
    c.name AS category_name,
    COUNT(DISTINCT o.id) AS orders_count,
    COALESCE(SUM(oi.quantity), 0) AS units_sold,
    COALESCE(SUM(oi.line_total), 0) AS total_revenue
FROM categories c
JOIN products p ON p.category_id = c.id
JOIN product_variants pv ON pv.product_id = p.id
JOIN order_items oi ON oi.variant_id = pv.id
JOIN orders o ON o.id = oi.order_id
WHERE o.status != %s
GROUP BY c.id, c.name
HAVING COALESCE(SUM(oi.line_total), 0) >= %s
ORDER BY total_revenue DESC;
```
**Simple explanation**:
- `JOIN` connects categories -> products -> variants -> order items -> orders.
- `WHERE` filters out cancelled orders *before* grouping.
- `GROUP BY` creates one summary row per shoe category.
- `HAVING` filters groups *after* summing revenue (e.g., show only categories earning at least ₹5,000).
- `ORDER BY ... DESC` lists top-earning categories first.

## 3. Low Stock Variants (`JOIN`, `WHERE`, `COALESCE`, `ORDER BY`)
Finds variants where available stock (`quantity - reserved_quantity`) is at or below threshold.

## 4. Top Customers (`JOIN`, `GROUP BY`, `HAVING`, `LIMIT`)
Ranks customers by lifetime spend and average order value across non-cancelled orders.

## 5. Parameterized Write Queries (`INSERT`, `UPDATE`, `DELETE`)
- **UPDATE**: `UPDATE inventory SET quantity = %s, updated_at = CURRENT_TIMESTAMP WHERE variant_id = %s`
- **INSERT**: `INSERT INTO newsletter_subscribers (email, is_active, subscribed_at) VALUES (%s, %s, CURRENT_TIMESTAMP)`
- **DELETE**: `DELETE FROM newsletter_subscribers WHERE id = %s`
