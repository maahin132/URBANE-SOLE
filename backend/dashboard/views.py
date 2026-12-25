from django.db import transaction
from django.db.models import Count, DecimalField, Q, Sum
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework import permissions, status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from orders.models import Coupon, Order
from orders.serializers import CouponSerializer, OrderSerializer
from payments.models import Payment
from products.models import (
    Banner,
    Brand,
    Category,
    ContactMessage,
    Inventory,
    NewsletterSubscriber,
    Product,
    ProductImage,
    ProductVariant,
    Review,
    ShoeSize,
    SiteContent,
)
from products.serializers import (
    BannerSerializer,
    BrandSerializer,
    CategorySerializer,
    ProductDetailSerializer,
    ReviewSerializer,
    ShoeSizeSerializer,
    SiteContentSerializer,
)
from users.models import User
from users.permissions import IsAdminRole
from . import sql_repository


@api_view(['GET'])
@permission_classes([IsAdminRole])
def dashboard_overview_view(request):
    summary = sql_repository.get_sales_summary()
    sales_chart = sql_repository.get_monthly_sales_chart(months=6)
    low_stock = sql_repository.get_low_stock_variants()[:8]
    recent_orders = (
        Order.objects.select_related('user', 'payment')
        .prefetch_related('items')
        .order_by('-created_at')[:6]
    )
    return Response({
        'summary': summary,
        'sales_chart': sales_chart,
        'low_stock': low_stock,
        'recent_orders': OrderSerializer(recent_orders, many=True).data,
    })


@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_reports_view(request):
    min_revenue = float(request.query_params.get('min_revenue', 0) or 0)
    by_category, category_sql = sql_repository.get_sales_by_category(min_revenue=min_revenue)
    top_products, top_products_sql = sql_repository.get_top_selling_products(limit=10)
    top_customers, top_customers_sql = sql_repository.get_top_customers(min_orders=1, limit=10)
    monthly_sales = sql_repository.get_monthly_sales_chart(months=12)

    return Response({
        'monthly_sales': monthly_sales,
        'sales_by_category': by_category,
        'top_products': top_products,
        'top_customers': top_customers,
        'sql_reference': [
            {
                'title': 'Sales by Category (JOIN, GROUP BY, HAVING, ORDER BY)',
                'explanation': 'Joins categories, products, variants, order items, and orders to sum units sold and revenue per category. HAVING filters categories meeting a minimum revenue threshold.',
                'query': category_sql,
            },
            {
                'title': 'Top Selling Footwear (JOIN, Aggregates, ORDER BY, LIMIT)',
                'explanation': 'Ranks shoes by total units sold and revenue across all non-cancelled orders.',
                'query': top_products_sql,
            },
            {
                'title': 'Top Customers (JOIN, SUM, AVG, HAVING)',
                'explanation': 'Calculates order count, total spend, and average order value per customer account.',
                'query': top_customers_sql,
            },
        ],
    })


# ---------- Products Management ----------

@api_view(['GET', 'POST'])
@permission_classes([IsAdminRole])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def admin_products_view(request):
    if request.method == 'GET':
        qs = Product.objects.select_related('category', 'brand').prefetch_related('images', 'variants__size', 'variants__inventory')
        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(sku__icontains=search) | Q(brand__name__icontains=search))
        category_id = request.query_params.get('category')
        if category_id:
            qs = qs.filter(category_id=category_id)
        published = request.query_params.get('is_published')
        if published in ('true', 'false'):
            qs = qs.filter(is_published=(published == 'true'))
        return Response(ProductDetailSerializer(qs, many=True, context={'request': request}).data)

    data = request.data
    with transaction.atomic():
        category = get_object_or_404(Category, id=data.get('category_id'))
        brand = get_object_or_404(Brand, id=data.get('brand_id'))
        product = Product.objects.create(
            name=data.get('name', '').strip(),
            sku=data.get('sku', '').strip().upper(),
            category=category,
            brand=brand,
            gender=data.get('gender', 'unisex'),
            short_description=data.get('short_description', ''),
            description=data.get('description', ''),
            price=data.get('price'),
            discount_percent=data.get('discount_percent') or 0,
            material=data.get('material', ''),
            sole_material=data.get('sole_material', ''),
            closure_type=data.get('closure_type', ''),
            weight_grams=data.get('weight_grams') or None,
            care_instructions=data.get('care_instructions', ''),
            is_featured=str(data.get('is_featured', 'false')).lower() == 'true',
            is_new_arrival=str(data.get('is_new_arrival', 'false')).lower() == 'true',
            is_best_seller=str(data.get('is_best_seller', 'false')).lower() == 'true',
            is_trending=str(data.get('is_trending', 'false')).lower() == 'true',
            is_published=str(data.get('is_published', 'true')).lower() == 'true',
        )

        # Optional initial variant batch sent as JSON string or list
        import json
        variants_raw = data.get('variants')
        if variants_raw:
            variants_list = json.loads(variants_raw) if isinstance(variants_raw, str) else variants_raw
            for v in variants_list:
                size = ShoeSize.objects.get(id=v['size_id'])
                color_name = v['color_name'].strip()
                var_sku = f"{product.sku}-{slugify(color_name)[:4].upper()}-{str(size.uk_size).replace('.', '')}"
                variant = ProductVariant.objects.create(
                    product=product,
                    size=size,
                    color_name=color_name,
                    color_hex=v.get('color_hex', '#1F1E1C'),
                    sku=var_sku,
                )
                Inventory.objects.create(
                    variant=variant,
                    quantity=int(v.get('stock', 0)),
                    low_stock_threshold=int(v.get('low_stock_threshold', 5)),
                )

        # Uploaded images
        files = request.FILES.getlist('images')
        for idx, img_file in enumerate(files):
            ProductImage.objects.create(
                product=product,
                image=img_file,
                alt_text=product.name,
                is_primary=(idx == 0),
                sort_order=idx,
            )

    product = Product.objects.select_related('category', 'brand').prefetch_related('images', 'variants__size', 'variants__inventory').get(pk=product.pk)
    return Response(ProductDetailSerializer(product, context={'request': request}).data, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def admin_product_detail_view(request, product_id):
    product = get_object_or_404(Product, id=product_id)

    if request.method == 'GET':
        return Response(ProductDetailSerializer(product, context={'request': request}).data)

    if request.method == 'DELETE':
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    data = request.data
    simple_fields = [
        'name', 'sku', 'gender', 'short_description', 'description',
        'price', 'discount_percent', 'material', 'sole_material',
        'closure_type', 'care_instructions',
    ]
    for field in simple_fields:
        if field in data:
            setattr(product, field, data[field])

    if 'weight_grams' in data:
        product.weight_grams = data['weight_grams'] or None
    if 'category_id' in data:
        product.category = get_object_or_404(Category, id=data['category_id'])
    if 'brand_id' in data:
        product.brand = get_object_or_404(Brand, id=data['brand_id'])
    for bool_field in ('is_featured', 'is_new_arrival', 'is_best_seller', 'is_trending', 'is_published'):
        if bool_field in data:
            val = data[bool_field]
            setattr(product, bool_field, val if isinstance(val, bool) else str(val).lower() == 'true')
    product.save()

    files = request.FILES.getlist('images')
    existing_count = product.images.count()
    for idx, img_file in enumerate(files):
        ProductImage.objects.create(
            product=product,
            image=img_file,
            alt_text=product.name,
            is_primary=(existing_count == 0 and idx == 0),
            sort_order=existing_count + idx,
        )

    product = Product.objects.select_related('category', 'brand').prefetch_related('images', 'variants__size', 'variants__inventory').get(pk=product.pk)
    return Response(ProductDetailSerializer(product, context={'request': request}).data)


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def admin_delete_product_image_view(request, image_id):
    img = get_object_or_404(ProductImage, id=image_id)
    product = img.product
    was_primary = img.is_primary
    img.delete()
    if was_primary:
        next_img = product.images.first()
        if next_img:
            next_img.is_primary = True
            next_img.save(update_fields=['is_primary'])
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_add_variant_view(request, product_id):
    product = get_object_or_404(Product, id=product_id)
    size = get_object_or_404(ShoeSize, id=request.data.get('size_id'))
    color_name = (request.data.get('color_name') or '').strip()
    color_hex = request.data.get('color_hex', '#1F1E1C')
    stock = int(request.data.get('stock', 0))
    threshold = int(request.data.get('low_stock_threshold', 5))

    sku = request.data.get('sku') or f"{product.sku}-{slugify(color_name)[:4].upper()}-{str(size.uk_size).replace('.', '')}"
    variant, created = ProductVariant.objects.get_or_create(
        product=product, size=size, color_name=color_name,
        defaults={'color_hex': color_hex, 'sku': sku.upper(), 'is_active': True},
    )
    if not created:
        return Response({'detail': 'Variant for this size and color already exists.'}, status=status.HTTP_400_BAD_REQUEST)
    Inventory.objects.create(variant=variant, quantity=stock, low_stock_threshold=threshold)
    return Response(ProductDetailSerializer(product, context={'request': request}).data, status=status.HTTP_201_CREATED)


# ---------- Inventory Management ----------

@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_inventory_view(request):
    low_only = request.query_params.get('low_only') == 'true'
    search = (request.query_params.get('search') or '').strip().lower()
    if low_only:
        rows = sql_repository.get_low_stock_variants()
    else:
        rows = []
        qs = Inventory.objects.select_related('variant__product__brand', 'variant__size').order_by('quantity')
        for inv in qs:
            rows.append({
                'inventory_id': inv.id,
                'variant_id': inv.variant_id,
                'sku': inv.variant.sku,
                'product_id': inv.variant.product_id,
                'product_name': inv.variant.product.name,
                'brand_name': inv.variant.product.brand.name,
                'size_label': inv.variant.size.label,
                'color_name': inv.variant.color_name,
                'quantity': inv.quantity,
                'reserved_quantity': inv.reserved_quantity,
                'available_quantity': inv.available_quantity,
                'low_stock_threshold': inv.low_stock_threshold,
            })
    if search:
        rows = [
            r for r in rows
            if search in r['product_name'].lower() or search in r['sku'].lower() or search in r['brand_name'].lower()
        ]
    return Response(rows)


@api_view(['PATCH'])
@permission_classes([IsAdminRole])
def admin_update_inventory_view(request, variant_id):
    quantity = request.data.get('quantity')
    if quantity is None or int(quantity) < 0:
        return Response({'detail': 'Valid non-negative quantity required.'}, status=status.HTTP_400_BAD_REQUEST)
    threshold = request.data.get('low_stock_threshold')
    updated = sql_repository.update_inventory_stock_sql(variant_id, quantity, threshold)
    if not updated:
        return Response({'detail': 'Inventory record not found.'}, status=status.HTTP_404_NOT_FOUND)
    return Response({'variant_id': variant_id, 'quantity': int(quantity)})


# ---------- Categories, Brands & Sizes ----------

@api_view(['GET', 'POST'])
@permission_classes([IsAdminRole])
def admin_categories_view(request):
    if request.method == 'GET':
        qs = Category.objects.annotate(product_count=Count('products'))
        return Response(CategorySerializer(qs, many=True, context={'request': request}).data)
    ser = CategorySerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data, status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
def admin_category_detail_view(request, pk):
    cat = get_object_or_404(Category, pk=pk)
    if request.method == 'DELETE':
        if cat.products.exists():
            return Response({'detail': 'Cannot delete category with existing products.'}, status=status.HTTP_400_BAD_REQUEST)
        cat.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    ser = CategorySerializer(cat, data=request.data, partial=True)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data)


@api_view(['GET', 'POST'])
@permission_classes([IsAdminRole])
def admin_brands_view(request):
    if request.method == 'GET':
        qs = Brand.objects.annotate(product_count=Count('products'))
        return Response(BrandSerializer(qs, many=True).data)
    ser = BrandSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data, status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
def admin_brand_detail_view(request, pk):
    brand = get_object_or_404(Brand, pk=pk)
    if request.method == 'DELETE':
        if brand.products.exists():
            return Response({'detail': 'Cannot delete brand with existing products.'}, status=status.HTTP_400_BAD_REQUEST)
        brand.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    ser = BrandSerializer(brand, data=request.data, partial=True)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data)


@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_sizes_view(request):
    return Response(ShoeSizeSerializer(ShoeSize.objects.all(), many=True).data)


# ---------- Orders Management ----------

@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_orders_view(request):
    qs = Order.objects.select_related('user', 'payment', 'coupon').prefetch_related('items').order_by('-created_at')
    status_filter = request.query_params.get('status')
    if status_filter:
        qs = qs.filter(status=status_filter)
    return_filter = request.query_params.get('return_status')
    if return_filter:
        qs = qs.filter(return_status=return_filter)
    search = (request.query_params.get('search') or '').strip()
    if search:
        qs = qs.filter(
            Q(order_number__icontains=search)
            | Q(shipping_name__icontains=search)
            | Q(shipping_email__icontains=search)
        )
    return Response(OrderSerializer(qs, many=True).data)


@api_view(['GET', 'PATCH'])
@permission_classes([IsAdminRole])
def admin_order_detail_view(request, order_id):
    order = get_object_or_404(
        Order.objects.select_related('user', 'payment', 'coupon').prefetch_related('items'),
        id=order_id,
    )
    if request.method == 'GET':
        return Response(OrderSerializer(order).data)

    new_status = request.data.get('status')
    new_return = request.data.get('return_status')
    tracking = request.data.get('tracking_number')

    if new_status and new_status in dict(Order.STATUS_CHOICES):
        order.status = new_status
        if new_status == Order.STATUS_DELIVERED and hasattr(order, 'payment') and order.payment.method == Payment.METHOD_COD:
            order.payment.status = Payment.STATUS_COMPLETED
            order.payment.save(update_fields=['status'])
    if new_return and new_return in dict(Order.RETURN_CHOICES):
        order.return_status = new_return
        if new_return == Order.RETURN_REFUNDED and hasattr(order, 'payment'):
            order.payment.status = Payment.STATUS_REFUNDED
            order.payment.save(update_fields=['status'])
    if tracking is not None:
        order.tracking_number = tracking
    order.save()
    return Response(OrderSerializer(order).data)


# ---------- Customers Management ----------

@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_customers_view(request):
    qs = User.objects.filter(role=User.ROLE_CUSTOMER).annotate(
        order_count=Count('orders', distinct=True),
        total_spent=Coalesce(
            Sum('orders__total_amount', filter=~Q(orders__status=Order.STATUS_CANCELLED)),
            0, output_field=DecimalField(max_digits=12, decimal_places=2),
        ),
    )
    search = (request.query_params.get('search') or '').strip()
    if search:
        qs = qs.filter(Q(email__icontains=search) | Q(first_name__icontains=search) | Q(last_name__icontains=search))
    return Response([
        {
            'id': u.id,
            'email': u.email,
            'full_name': f'{u.first_name} {u.last_name}'.strip() or u.username,
            'phone': u.phone,
            'is_active': u.is_active,
            'date_joined': u.date_joined,
            'order_count': u.order_count,
            'total_spent': float(u.total_spent),
        }
        for u in qs
    ])


@api_view(['GET', 'PATCH'])
@permission_classes([IsAdminRole])
def admin_customer_detail_view(request, user_id):
    user = get_object_or_404(User, id=user_id, role=User.ROLE_CUSTOMER)
    if request.method == 'PATCH':
        if 'is_active' in request.data:
            user.is_active = bool(request.data['is_active'])
            user.save(update_fields=['is_active'])
    orders = Order.objects.filter(user=user).prefetch_related('items').select_related('payment')
    return Response({
        'id': user.id,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'phone': user.phone,
        'is_active': user.is_active,
        'date_joined': user.date_joined,
        'orders': OrderSerializer(orders, many=True).data,
    })


# ---------- Coupons ----------

@api_view(['GET', 'POST'])
@permission_classes([IsAdminRole])
def admin_coupons_view(request):
    if request.method == 'GET':
        return Response(CouponSerializer(Coupon.objects.all(), many=True).data)
    ser = CouponSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data, status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
def admin_coupon_detail_view(request, pk):
    coupon = get_object_or_404(Coupon, pk=pk)
    if request.method == 'DELETE':
        coupon.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    ser = CouponSerializer(coupon, data=request.data, partial=True)
    ser.is_valid(raise_exception=True)
    ser.save()
    return Response(ser.data)


# ---------- Banners ----------

@api_view(['GET', 'POST'])
@permission_classes([IsAdminRole])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def admin_banners_view(request):
    if request.method == 'GET':
        qs = Banner.objects.all().order_by('display_order', '-created_at')
        return Response([
            {
                **BannerSerializer(b, context={'request': request}).data,
                'is_active': b.is_active,
            }
            for b in qs
        ])
    ser = BannerSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    banner = ser.save(is_active=str(request.data.get('is_active', 'true')).lower() == 'true')
    return Response({**BannerSerializer(banner, context={'request': request}).data, 'is_active': banner.is_active}, status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def admin_banner_detail_view(request, pk):
    banner = get_object_or_404(Banner, pk=pk)
    if request.method == 'DELETE':
        banner.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    for field in ('title', 'subtitle', 'eyebrow', 'cta_label', 'cta_link', 'placement', 'display_order'):
        if field in request.data:
            setattr(banner, field, request.data[field])
    if 'is_active' in request.data:
        val = request.data['is_active']
        banner.is_active = val if isinstance(val, bool) else str(val).lower() == 'true'
    if 'image' in request.FILES:
        banner.image = request.FILES['image']
    banner.save()
    return Response({**BannerSerializer(banner, context={'request': request}).data, 'is_active': banner.is_active})


# ---------- Reviews ----------

@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_reviews_view(request):
    qs = Review.objects.select_related('product', 'user').order_by('-created_at')
    return Response([
        {
            **ReviewSerializer(r).data,
            'product_name': r.product.name,
            'product_slug': r.product.slug,
            'user_email': r.user.email,
        }
        for r in qs
    ])


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
def admin_review_detail_view(request, pk):
    review = get_object_or_404(Review, pk=pk)
    if request.method == 'DELETE':
        review.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    if 'is_approved' in request.data:
        review.is_approved = bool(request.data['is_approved'])
        review.save(update_fields=['is_approved'])
    return Response(ReviewSerializer(review).data)


# ---------- Contact Messages & Newsletter ----------

@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_messages_view(request):
    msgs = ContactMessage.objects.all().order_by('-created_at')
    subs = NewsletterSubscriber.objects.all().order_by('-subscribed_at')
    return Response({
        'messages': [
            {
                'id': m.id,
                'name': m.name,
                'email': m.email,
                'subject': m.subject,
                'message': m.message,
                'status': m.status,
                'admin_note': m.admin_note,
                'created_at': m.created_at,
            }
            for m in msgs
        ],
        'subscribers': [
            {'id': s.id, 'email': s.email, 'is_active': s.is_active, 'subscribed_at': s.subscribed_at}
            for s in subs
        ],
    })


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAdminRole])
def admin_message_detail_view(request, pk):
    msg = get_object_or_404(ContactMessage, pk=pk)
    if request.method == 'DELETE':
        msg.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    if 'status' in request.data and request.data['status'] in dict(ContactMessage.STATUS_CHOICES):
        msg.status = request.data['status']
    if 'admin_note' in request.data:
        msg.admin_note = request.data['admin_note']
    msg.save()
    return Response({'id': msg.id, 'status': msg.status, 'admin_note': msg.admin_note})


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def admin_subscriber_delete_view(request, pk):
    deleted = sql_repository.delete_inactive_subscriber_sql(pk)
    if not deleted:
        return Response({'detail': 'Subscriber not found.'}, status=status.HTTP_404_NOT_FOUND)
    return Response(status=status.HTTP_204_NO_CONTENT)


# ---------- Site Content CMS ----------

@api_view(['GET', 'PUT'])
@permission_classes([IsAdminRole])
def admin_content_view(request, slug=None):
    if request.method == 'GET':
        if slug:
            content = get_object_or_404(SiteContent, slug=slug)
            return Response(SiteContentSerializer(content).data)
        return Response(SiteContentSerializer(SiteContent.objects.all(), many=True).data)
    content, _ = SiteContent.objects.update_or_create(
        slug=slug,
        defaults={
            'title': request.data.get('title', slug.title()),
            'subtitle': request.data.get('subtitle', ''),
            'body': request.data.get('body', []),
        },
    )
    return Response(SiteContentSerializer(content).data)
