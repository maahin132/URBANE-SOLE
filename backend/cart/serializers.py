from decimal import Decimal
from django.conf import settings
from rest_framework import serializers
from products.serializers import ProductListSerializer, ProductVariantSerializer
from .models import Cart, CartItem, Wishlist


class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='variant.product.name', read_only=True)
    product_slug = serializers.CharField(source='variant.product.slug', read_only=True)
    brand_name = serializers.CharField(source='variant.product.brand.name', read_only=True)
    original_price = serializers.DecimalField(source='variant.product.price', max_digits=10, decimal_places=2, read_only=True)
    discount_percent = serializers.DecimalField(source='variant.product.discount_percent', max_digits=5, decimal_places=2, read_only=True)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    line_total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    variant = ProductVariantSerializer(read_only=True)
    image = serializers.SerializerMethodField()
    available_variants = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = [
            'id', 'product_name', 'product_slug', 'brand_name',
            'original_price', 'discount_percent', 'unit_price', 'line_total',
            'quantity', 'variant', 'image', 'available_variants',
        ]

    def get_image(self, obj):
        img = obj.variant.product.images.first()
        if not img:
            return None
        request = self.context.get('request')
        return request.build_absolute_uri(img.image.url) if request else img.image.url

    def get_available_variants(self, obj):
        # Allow changing shoe size directly from the cart page for the same color
        siblings = obj.variant.product.variants.filter(
            color_name=obj.variant.color_name, is_active=True
        ).select_related('size', 'inventory')
        return [
            {
                'id': v.id,
                'size_label': v.size.label,
                'stock': v.inventory.available_quantity if hasattr(v, 'inventory') else 0,
            }
            for v in siblings
        ]


def build_cart_payload(cart, request):
    items = (
        cart.items.select_related(
            'variant__product__brand',
            'variant__product__category',
            'variant__size',
            'variant__inventory',
        )
        .prefetch_related('variant__product__images', 'variant__product__variants__size', 'variant__product__variants__inventory')
        .all()
    )
    serialized = CartItemSerializer(items, many=True, context={'request': request}).data
    subtotal = sum((item.line_total for item in items), Decimal('0.00'))
    original_subtotal = sum((item.variant.product.price * item.quantity for item in items), Decimal('0.00'))
    product_discount = (original_subtotal - subtotal).quantize(Decimal('0.01'))
    shipping_fee = Decimal('0.00') if (subtotal == 0 or subtotal >= Decimal(str(settings.FREE_SHIPPING_THRESHOLD))) else Decimal(str(settings.STANDARD_SHIPPING_FEE))
    total = (subtotal + shipping_fee).quantize(Decimal('0.01'))
    item_count = sum(item.quantity for item in items)

    return {
        'id': cart.id,
        'items': serialized,
        'item_count': item_count,
        'original_subtotal': str(original_subtotal.quantize(Decimal('0.01'))),
        'product_discount': str(product_discount),
        'subtotal': str(subtotal.quantize(Decimal('0.01'))),
        'shipping_fee': str(shipping_fee),
        'free_shipping_threshold': settings.FREE_SHIPPING_THRESHOLD,
        'total': str(total),
    }


class WishlistSerializer(serializers.ModelSerializer):
    product = ProductListSerializer(read_only=True)

    class Meta:
        model = Wishlist
        fields = ['id', 'product', 'created_at']
