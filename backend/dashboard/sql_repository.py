"""
Dedicated SQL repository for admin analytics, inventory reporting, and learning.
All queries use parameterized placeholders (%s) — never string concatenation.
"""
from django.db import connection


def _dictfetchall(cursor):
    columns = [col[0] for col in cursor.description]
    return [dict(zip(columns, row)) for row in cursor.fetchall()]


def get_sales_summary():
    """Aggregate KPI metrics across orders, users, products, and inventory."""
    sql = """
        SELECT
            COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_sales,
            COUNT(o.id) AS total_orders,
            SUM(CASE WHEN o.status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
            SUM(CASE WHEN o.status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders,
            COALESCE(AVG(CASE WHEN o.status != 'cancelled' THEN o.total_amount END), 0) AS avg_order_value
        FROM orders o
    """
    with connection.cursor() as cursor:
        cursor.execute(sql)
        summary = _dictfetchall(cursor)[0]

        cursor.execute("SELECT COUNT(*) FROM users WHERE role = %s", ['customer'])
        summary['total_customers'] = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM products")
        summary['total_products'] = cursor.fetchone()[0]

        cursor.execute(
            """
            SELECT COUNT(*)
            FROM inventory i
            JOIN product_variants pv ON pv.id = i.variant_id
            WHERE pv.is_active = %s AND (i.quantity - i.reserved_quantity) <= i.low_stock_threshold
            """,
            [True],
        )
        summary['low_stock_count'] = cursor.fetchone()[0]

    for key in ('total_sales', 'avg_order_value'):
        summary[key] = float(summary[key] or 0)
    summary['pending_orders'] = int(summary['pending_orders'] or 0)
    summary['delivered_orders'] = int(summary['delivered_orders'] or 0)
    return summary


def get_monthly_sales_chart(months=6):
    """GROUP BY + ORDER BY revenue trend per month using parameterized LIMIT."""
    if connection.vendor == 'mysql':
        sql = """
            SELECT
                DATE_FORMAT(created_at, '%%Y-%%m') AS period,
                COUNT(id) AS order_count,
                COALESCE(SUM(total_amount), 0) AS revenue
            FROM orders
            WHERE status != %s
            GROUP BY DATE_FORMAT(created_at, '%%Y-%%m')
            ORDER BY period DESC
            LIMIT %s
        """
    else:
        sql = """
            SELECT
                strftime('%%Y-%%m', created_at) AS period,
                COUNT(id) AS order_count,
                COALESCE(SUM(total_amount), 0) AS revenue
            FROM orders
            WHERE status != %s
            GROUP BY strftime('%%Y-%%m', created_at)
            ORDER BY period DESC
            LIMIT %s
        """

    with connection.cursor() as cursor:
        cursor.execute(sql, ['cancelled', int(months)])
        rows = _dictfetchall(cursor)

    rows.reverse()
    for r in rows:
        r['revenue'] = float(r['revenue'] or 0)
        r['order_count'] = int(r['order_count'] or 0)
    return rows


def get_sales_by_category(min_revenue=0):
    """JOIN + GROUP BY + HAVING + ORDER BY report showing revenue per shoe category."""
    sql = """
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
        ORDER BY total_revenue DESC
    """
    with connection.cursor() as cursor:
        cursor.execute(sql, ['cancelled', min_revenue])
        rows = _dictfetchall(cursor)
    for r in rows:
        r['total_revenue'] = float(r['total_revenue'] or 0)
    return rows, sql.strip()


def get_top_selling_products(limit=8):
    """Top footwear products ranked by units sold and revenue."""
    sql = """
        SELECT
            p.id AS product_id,
            p.name AS product_name,
            b.name AS brand_name,
            c.name AS category_name,
            SUM(oi.quantity) AS units_sold,
            SUM(oi.line_total) AS revenue
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        JOIN product_variants pv ON pv.id = oi.variant_id
        JOIN products p ON p.id = pv.product_id
        JOIN brands b ON b.id = p.brand_id
        JOIN categories c ON c.id = p.category_id
        WHERE o.status != %s
        GROUP BY p.id, p.name, b.name, c.name
        HAVING SUM(oi.quantity) >= %s
        ORDER BY units_sold DESC, revenue DESC
        LIMIT %s
    """
    with connection.cursor() as cursor:
        cursor.execute(sql, ['cancelled', 1, int(limit)])
        rows = _dictfetchall(cursor)
    for r in rows:
        r['revenue'] = float(r['revenue'] or 0)
    return rows, sql.strip()


def get_low_stock_variants(threshold=None):
    """Variants where available stock is at or below threshold."""
    sql = """
        SELECT
            i.id AS inventory_id,
            pv.id AS variant_id,
            pv.sku,
            p.id AS product_id,
            p.name AS product_name,
            b.name AS brand_name,
            s.label AS size_label,
            pv.color_name,
            i.quantity,
            i.reserved_quantity,
            (i.quantity - i.reserved_quantity) AS available_quantity,
            i.low_stock_threshold
        FROM inventory i
        JOIN product_variants pv ON pv.id = i.variant_id
        JOIN products p ON p.id = pv.product_id
        JOIN brands b ON b.id = p.brand_id
        JOIN shoe_sizes s ON s.id = pv.size_id
        WHERE pv.is_active = %s
          AND (i.quantity - i.reserved_quantity) <= COALESCE(%s, i.low_stock_threshold)
        ORDER BY available_quantity ASC, p.name ASC
    """
    with connection.cursor() as cursor:
        cursor.execute(sql, [True, threshold])
        return _dictfetchall(cursor)


def get_top_customers(min_orders=1, limit=10):
    """Customer lifetime value using JOIN, GROUP BY, HAVING, ORDER BY, and aggregates."""
    sql = """
        SELECT
            u.id AS user_id,
            u.email,
            u.first_name,
            u.last_name,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(o.total_amount), 0) AS total_spent,
            COALESCE(AVG(o.total_amount), 0) AS avg_order_value
        FROM users u
        JOIN orders o ON o.user_id = u.id
        WHERE o.status != %s AND u.role = %s
        GROUP BY u.id, u.email, u.first_name, u.last_name
        HAVING COUNT(o.id) >= %s
        ORDER BY total_spent DESC
        LIMIT %s
    """
    with connection.cursor() as cursor:
        cursor.execute(sql, ['cancelled', 'customer', int(min_orders), int(limit)])
        rows = _dictfetchall(cursor)
    for r in rows:
        r['total_spent'] = float(r['total_spent'] or 0)
        r['avg_order_value'] = float(r['avg_order_value'] or 0)
    return rows, sql.strip()


def update_inventory_stock_sql(variant_id, new_quantity, low_stock_threshold=None):
    """Parameterized UPDATE query for inventory adjustments."""
    with connection.cursor() as cursor:
        if low_stock_threshold is not None:
            cursor.execute(
                """
                UPDATE inventory
                SET quantity = %s, low_stock_threshold = %s, updated_at = CURRENT_TIMESTAMP
                WHERE variant_id = %s
                """,
                [int(new_quantity), int(low_stock_threshold), int(variant_id)],
            )
        else:
            cursor.execute(
                """
                UPDATE inventory
                SET quantity = %s, updated_at = CURRENT_TIMESTAMP
                WHERE variant_id = %s
                """,
                [int(new_quantity), int(variant_id)],
            )
        return cursor.rowcount


def insert_contact_note_or_audit_example(email):
    """Parameterized INSERT example used for newsletter quick-add from admin."""
    with connection.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO newsletter_subscribers (email, is_active, subscribed_at)
            VALUES (%s, %s, CURRENT_TIMESTAMP)
            """,
            [email.strip().lower(), True],
        )
        return cursor.lastrowid


def delete_inactive_subscriber_sql(subscriber_id):
    """Parameterized DELETE query for cleaning up newsletter subscribers."""
    with connection.cursor() as cursor:
        cursor.execute(
            "DELETE FROM newsletter_subscribers WHERE id = %s",
            [int(subscriber_id)],
        )
        return cursor.rowcount
