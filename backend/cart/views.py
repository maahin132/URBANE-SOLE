from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from products.models import Product, ProductVariant
from .models import Cart, CartItem, Wishlist
from .serializers import WishlistSerializer, build_cart_payload


def get_or_create_cart(request):
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
        # Merge any guest session cart items upon sign-in
        session_key = request.session.session_key
        if session_key:
            guest_cart = Cart.objects.filter(session_key=session_key, user__isnull=True).first()
            if guest_cart and guest_cart.id != cart.id:
                for g_item in guest_cart.items.select_related('variant__inventory'):
                    existing = CartItem.objects.filter(cart=cart, variant=g_item.variant).first()
                    available = g_item.variant.inventory.available_quantity if hasattr(g_item.variant, 'inventory') else 0
                    if existing:
                        existing.quantity = min(existing.quantity + g_item.quantity, max(available, 1))
                        existing.save()
                    else:
                        g_item.cart = cart
                        g_item.save()
                guest_cart.delete()
        return cart

    if not request.session.session_key:
        request.session.create()
    cart, _ = Cart.objects.get_or_create(session_key=request.session.session_key, user__isnull=True)
    return cart


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def cart_detail_view(request):
    cart = get_or_create_cart(request)
    return Response(build_cart_payload(cart, request))


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def cart_add_item_view(request):
    variant_id = request.data.get('variant_id')
    quantity = request.data.get('quantity', 1)

    try:
        quantity = int(quantity)
    except (TypeError, ValueError):
        return Response({'detail': 'Invalid quantity.'}, status=status.HTTP_400_BAD_REQUEST)

    if quantity < 1 or quantity > 20:
        return Response({'detail': 'Quantity must be between 1 and 20.'}, status=status.HTTP_400_BAD_REQUEST)

    variant = get_object_or_404(
        ProductVariant.objects.select_related('inventory', 'product'),
        id=variant_id, is_active=True, product__is_published=True,
    )
    available = variant.inventory.available_quantity if hasattr(variant, 'inventory') else 0
    if available < 1:
        return Response({'detail': 'This size is currently out of stock.'}, status=status.HTTP_400_BAD_REQUEST)

    cart = get_or_create_cart(request)
    item, created = CartItem.objects.get_or_create(cart=cart, variant=variant, defaults={'quantity': min(quantity, available)})
    if not created:
        new_qty = item.quantity + quantity
        if new_qty > available:
            return Response({'detail': f'Only {available} pairs available in stock.'}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = new_qty
        item.save()

    return Response(build_cart_payload(cart, request), status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


@api_view(['PATCH', 'DELETE'])
@permission_classes([permissions.AllowAny])
def cart_item_view(request, item_id):
    cart = get_or_create_cart(request)
    item = get_object_or_404(CartItem, id=item_id, cart=cart)

    if request.method == 'DELETE':
        item.delete()
        return Response(build_cart_payload(cart, request))

    new_variant_id = request.data.get('variant_id')
    new_quantity = request.data.get('quantity')

    if new_variant_id and int(new_variant_id) != item.variant_id:
        new_variant = get_object_or_404(
            ProductVariant.objects.select_related('inventory', 'product'),
            id=new_variant_id, product=item.variant.product, is_active=True,
        )
        available = new_variant.inventory.available_quantity if hasattr(new_variant, 'inventory') else 0
        target_qty = int(new_quantity) if new_quantity is not None else item.quantity
        if target_qty > available:
            return Response({'detail': f'Only {available} pairs available in that size.'}, status=status.HTTP_400_BAD_REQUEST)

        existing = CartItem.objects.filter(cart=cart, variant=new_variant).exclude(id=item.id).first()
        if existing:
            existing.quantity = min(existing.quantity + target_qty, available)
            existing.save()
            item.delete()
        else:
            item.variant = new_variant
            item.quantity = max(1, target_qty)
            item.save()
        return Response(build_cart_payload(cart, request))

    if new_quantity is not None:
        try:
            qty = int(new_quantity)
        except (TypeError, ValueError):
            return Response({'detail': 'Invalid quantity.'}, status=status.HTTP_400_BAD_REQUEST)
        if qty < 1:
            item.delete()
            return Response(build_cart_payload(cart, request))
        available = item.variant.inventory.available_quantity if hasattr(item.variant, 'inventory') else 0
        if qty > available:
            return Response({'detail': f'Only {available} pairs available in stock.'}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = qty
        item.save()

    return Response(build_cart_payload(cart, request))


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def cart_clear_view(request):
    cart = get_or_create_cart(request)
    cart.items.all().delete()
    return Response(build_cart_payload(cart, request))


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def wishlist_list_view(request):
    items = (
        Wishlist.objects.filter(user=request.user)
        .select_related('product__category', 'product__brand')
        .prefetch_related('product__images', 'product__variants__inventory')
    )
    return Response(WishlistSerializer(items, many=True, context={'request': request}).data)


@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def wishlist_toggle_view(request):
    product_id = request.data.get('product_id')
    product = get_object_or_404(Product, id=product_id, is_published=True)
    item = Wishlist.objects.filter(user=request.user, product=product).first()
    if item:
        item.delete()
        return Response({'wishlisted': False, 'product_id': product.id})
    Wishlist.objects.create(user=request.user, product=product)
    return Response({'wishlisted': True, 'product_id': product.id}, status=status.HTTP_201_CREATED)
