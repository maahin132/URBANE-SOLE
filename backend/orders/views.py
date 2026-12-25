import uuid
from decimal import Decimal
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from cart.models import Cart
from payments.models import Payment
from products.models import Inventory
from .models import Coupon, Order, OrderItem
from .serializers import CheckoutSerializer, OrderSerializer


def _compute_shipping(subtotal):
    if subtotal == 0 or subtotal >= Decimal(str(settings.FREE_SHIPPING_THRESHOLD)):
        return Decimal('0.00')
    return Decimal(str(settings.STANDARD_SHIPPING_FEE))


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def validate_coupon_view(request):
    code = (request.data.get('code') or '').strip().upper()
    if not code:
        return Response({'detail': 'Enter a coupon code.'}, status=status.HTTP_400_BAD_REQUEST)

    cart = Cart.objects.filter(user=request.user).first()
    if not cart or not cart.items.exists():
        return Response({'detail': 'Your cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

    subtotal = sum(
        (item.variant.unit_price * item.quantity for item in cart.items.select_related('variant__product')),
        Decimal('0.00'),
    )
    coupon = Coupon.objects.filter(code=code).first()
    if not coupon:
        return Response({'detail': 'Coupon code not found.'}, status=status.HTTP_404_NOT_FOUND)

    discount, error = coupon.calculate_discount(subtotal)
    if error:
        return Response({'detail': error}, status=status.HTTP_400_BAD_REQUEST)

    after_discount = max(Decimal('0.00'), subtotal - discount)
    shipping = _compute_shipping(after_discount)
    return Response({
        'code': coupon.code,
        'description': coupon.description,
        'discount_amount': str(discount),
        'subtotal': str(subtotal.quantize(Decimal('0.01'))),
        'shipping_fee': str(shipping),
        'total_amount': str((after_discount + shipping).quantize(Decimal('0.01'))),
    })


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def place_order_view(request):
    serializer = CheckoutSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    with transaction.atomic():
        cart = Cart.objects.filter(user=request.user).first()
        if not cart:
            return Response({'detail': 'Your cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        cart_items = list(
            cart.items.select_related('variant__product__brand', 'variant__size').prefetch_related('variant__product__images')
        )
        if not cart_items:
            return Response({'detail': 'Your cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        # Lock inventory rows and validate stock before creating the order
        subtotal = Decimal('0.00')
        locked_inventories = {}
        for item in cart_items:
            inv = Inventory.objects.select_for_update().filter(variant=item.variant).first()
            if not inv or inv.available_quantity < item.quantity:
                return Response(
                    {'detail': f'Insufficient stock for {item.variant.product.name} ({item.variant.size.label}).'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            locked_inventories[item.id] = inv
            subtotal += item.variant.unit_price * item.quantity

        subtotal = subtotal.quantize(Decimal('0.01'))

        coupon = None
        discount_amount = Decimal('0.00')
        coupon_code = (data.get('coupon_code') or '').strip().upper()
        if coupon_code:
            coupon = Coupon.objects.select_for_update().filter(code=coupon_code).first()
            if not coupon:
                return Response({'detail': 'Invalid coupon code.'}, status=status.HTTP_400_BAD_REQUEST)
            discount_amount, err = coupon.calculate_discount(subtotal)
            if err:
                return Response({'detail': err}, status=status.HTTP_400_BAD_REQUEST)

        after_discount = max(Decimal('0.00'), subtotal - discount_amount)
        shipping_fee = _compute_shipping(after_discount)
        total_amount = (after_discount + shipping_fee).quantize(Decimal('0.01'))

        payment_method = data['payment_method']
        initial_status = Order.STATUS_PENDING if payment_method == Payment.METHOD_COD else Order.STATUS_CONFIRMED

        order = Order.objects.create(
            user=request.user,
            coupon=coupon,
            status=initial_status,
            shipping_name=data['shipping_name'],
            shipping_email=data['shipping_email'],
            shipping_phone=data['shipping_phone'],
            shipping_address1=data['shipping_address1'],
            shipping_address2=data.get('shipping_address2', ''),
            shipping_city=data['shipping_city'],
            shipping_state=data['shipping_state'],
            shipping_postal_code=data['shipping_postal_code'],
            shipping_country=data.get('shipping_country', 'India'),
            subtotal=subtotal,
            discount_amount=discount_amount,
            shipping_fee=shipping_fee,
            total_amount=total_amount,
            notes=data.get('notes', ''),
            tracking_number=f"TRK-{uuid.uuid4().hex[:8].upper()}",
        )

        for item in cart_items:
            unit_price = item.variant.unit_price
            line_total = (unit_price * item.quantity).quantize(Decimal('0.01'))
            first_img = item.variant.product.images.first()
            OrderItem.objects.create(
                order=order,
                variant=item.variant,
                product_name=item.variant.product.name,
                brand_name=item.variant.product.brand.name,
                sku=item.variant.sku,
                size_label=item.variant.size.label,
                color_name=item.variant.color_name,
                unit_price=unit_price,
                quantity=item.quantity,
                line_total=line_total,
                image_url=first_img.image.url if first_img else '',
            )
            inv = locked_inventories[item.id]
            inv.quantity = F('quantity') - item.quantity
            inv.save(update_fields=['quantity'])
            item.variant.product.popularity_score = F('popularity_score') + item.quantity
            item.variant.product.save(update_fields=['popularity_score'])

        if coupon:
            coupon.used_count = F('used_count') + 1
            coupon.save(update_fields=['used_count'])

        Payment.objects.create(
            order=order,
            method=payment_method,
            status=Payment.STATUS_PENDING if payment_method == Payment.METHOD_COD else Payment.STATUS_COMPLETED,
            amount=total_amount,
            transaction_ref=f"TXN-{uuid.uuid4().hex[:10].upper()}" if payment_method != Payment.METHOD_COD else '',
            paid_at=None if payment_method == Payment.METHOD_COD else timezone.now(),
        )

        cart.items.all().delete()

    order = Order.objects.prefetch_related('items').select_related('payment', 'coupon', 'user').get(pk=order.pk)
    return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def my_orders_view(request):
    orders = (
        Order.objects.filter(user=request.user)
        .prefetch_related('items')
        .select_related('payment', 'coupon', 'user')
    )
    return Response(OrderSerializer(orders, many=True).data)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def order_detail_view(request, order_number):
    order = get_object_or_404(
        Order.objects.prefetch_related('items').select_related('payment', 'coupon', 'user'),
        order_number=order_number,
        user=request.user,
    )
    return Response(OrderSerializer(order).data)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def request_return_view(request, order_number):
    order = get_object_or_404(Order, order_number=order_number, user=request.user)
    if order.status != Order.STATUS_DELIVERED:
        return Response({'detail': 'Returns can only be requested for delivered orders.'}, status=status.HTTP_400_BAD_REQUEST)
    if order.return_status != Order.RETURN_NONE:
        return Response({'detail': 'A return request already exists for this order.'}, status=status.HTTP_400_BAD_REQUEST)
    reason = (request.data.get('reason') or '').strip()
    if not reason:
        return Response({'detail': 'Please provide a reason for the return.'}, status=status.HTTP_400_BAD_REQUEST)
    order.return_status = Order.RETURN_REQUESTED
    order.return_reason = reason
    order.save(update_fields=['return_status', 'return_reason', 'updated_at'])
    return Response(OrderSerializer(order).data)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def track_order_view(request, order_number):
    order = get_object_or_404(Order.objects.prefetch_related('items').select_related('payment'), order_number=order_number)
    # Require matching owner or signed-in admin for full details
    if not request.user.is_authenticated or (order.user_id != request.user.id and not request.user.is_admin_user):
        return Response({
            'order_number': order.order_number,
            'status': order.status,
            'tracking_number': order.tracking_number,
            'updated_at': order.updated_at,
        })
    return Response(OrderSerializer(order).data)
