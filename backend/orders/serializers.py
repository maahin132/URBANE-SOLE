from rest_framework import serializers
from payments.models import Payment
from .models import Coupon, Order, OrderItem


class PaymentSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = ['id', 'method', 'status', 'amount', 'transaction_ref', 'paid_at', 'created_at']


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id', 'variant', 'product_name', 'brand_name', 'sku',
            'size_label', 'color_name', 'unit_price', 'quantity',
            'line_total', 'image_url',
        ]


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            'id', 'code', 'description', 'discount_type', 'discount_value',
            'min_order_amount', 'max_discount_amount', 'usage_limit',
            'used_count', 'valid_from', 'valid_until', 'is_active', 'created_at',
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payment = PaymentSummarySerializer(read_only=True)
    coupon_code = serializers.CharField(source='coupon.code', read_only=True, default=None)
    customer_email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'customer_email', 'status', 'return_status', 'return_reason',
            'shipping_name', 'shipping_email', 'shipping_phone',
            'shipping_address1', 'shipping_address2', 'shipping_city',
            'shipping_state', 'shipping_postal_code', 'shipping_country',
            'subtotal', 'discount_amount', 'shipping_fee', 'total_amount',
            'coupon_code', 'tracking_number', 'notes', 'items', 'payment',
            'created_at', 'updated_at',
        ]


class CheckoutSerializer(serializers.Serializer):
    shipping_name = serializers.CharField(max_length=120)
    shipping_email = serializers.EmailField()
    shipping_phone = serializers.CharField(max_length=20)
    shipping_address1 = serializers.CharField(max_length=255)
    shipping_address2 = serializers.CharField(max_length=255, required=False, allow_blank=True)
    shipping_city = serializers.CharField(max_length=100)
    shipping_state = serializers.CharField(max_length=100)
    shipping_postal_code = serializers.CharField(max_length=20)
    shipping_country = serializers.CharField(max_length=100, default='India')
    coupon_code = serializers.CharField(max_length=40, required=False, allow_blank=True)
    payment_method = serializers.ChoiceField(choices=Payment.METHOD_CHOICES)
    notes = serializers.CharField(required=False, allow_blank=True)
