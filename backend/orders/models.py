import uuid
from decimal import Decimal
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone
from products.models import ProductVariant


class Coupon(models.Model):
    TYPE_PERCENT = 'percent'
    TYPE_FIXED = 'fixed'
    TYPE_CHOICES = [
        (TYPE_PERCENT, 'Percentage'),
        (TYPE_FIXED, 'Fixed Amount'),
    ]

    code = models.CharField(max_length=40, unique=True)
    description = models.CharField(max_length=200, blank=True)
    discount_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default=TYPE_PERCENT)
    discount_value = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    min_order_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    max_discount_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    usage_limit = models.PositiveIntegerField(blank=True, null=True)
    used_count = models.PositiveIntegerField(default=0)
    valid_from = models.DateTimeField(default=timezone.now)
    valid_until = models.DateTimeField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'coupons'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def calculate_discount(self, subtotal):
        now = timezone.now()
        if not self.is_active:
            return Decimal('0.00'), 'This coupon is inactive.'
        if self.valid_from and now < self.valid_from:
            return Decimal('0.00'), 'This coupon is not active yet.'
        if self.valid_until and now > self.valid_until:
            return Decimal('0.00'), 'This coupon has expired.'
        if self.usage_limit is not None and self.used_count >= self.usage_limit:
            return Decimal('0.00'), 'This coupon has reached its usage limit.'
        if subtotal < self.min_order_amount:
            return Decimal('0.00'), f'Minimum order of ₹{self.min_order_amount:,.0f} required.'

        if self.discount_type == self.TYPE_PERCENT:
            discount = (subtotal * self.discount_value / Decimal('100.00')).quantize(Decimal('0.01'))
            if self.max_discount_amount is not None:
                discount = min(discount, self.max_discount_amount)
        else:
            discount = min(self.discount_value, subtotal)

        return discount.quantize(Decimal('0.01')), None

    def __str__(self):
        return self.code


def generate_order_number():
    return f"US-{timezone.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:6].upper()}"


class Order(models.Model):
    STATUS_PENDING = 'pending'
    STATUS_CONFIRMED = 'confirmed'
    STATUS_PROCESSING = 'processing'
    STATUS_SHIPPED = 'shipped'
    STATUS_DELIVERED = 'delivered'
    STATUS_CANCELLED = 'cancelled'

    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_CONFIRMED, 'Confirmed'),
        (STATUS_PROCESSING, 'Processing'),
        (STATUS_SHIPPED, 'Shipped'),
        (STATUS_DELIVERED, 'Delivered'),
        (STATUS_CANCELLED, 'Cancelled'),
    ]

    RETURN_NONE = 'none'
    RETURN_REQUESTED = 'requested'
    RETURN_APPROVED = 'approved'
    RETURN_REFUNDED = 'refunded'
    RETURN_REJECTED = 'rejected'
    RETURN_CHOICES = [
        (RETURN_NONE, 'None'),
        (RETURN_REQUESTED, 'Return Requested'),
        (RETURN_APPROVED, 'Return Approved'),
        (RETURN_REFUNDED, 'Refunded'),
        (RETURN_REJECTED, 'Rejected'),
    ]

    order_number = models.CharField(max_length=32, unique=True, default=generate_order_number, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='orders')
    coupon = models.ForeignKey(Coupon, on_delete=models.SET_NULL, blank=True, null=True, related_name='orders')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)
    return_status = models.CharField(max_length=20, choices=RETURN_CHOICES, default=RETURN_NONE)
    return_reason = models.TextField(blank=True)

    # Shipping snapshot
    shipping_name = models.CharField(max_length=120)
    shipping_email = models.EmailField()
    shipping_phone = models.CharField(max_length=20)
    shipping_address1 = models.CharField(max_length=255)
    shipping_address2 = models.CharField(max_length=255, blank=True)
    shipping_city = models.CharField(max_length=100)
    shipping_state = models.CharField(max_length=100)
    shipping_postal_code = models.CharField(max_length=20)
    shipping_country = models.CharField(max_length=100, default='India')

    # Server-calculated totals (never accepted from client)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)
    discount_amount = models.DecimalField(max_digits=12, decimal_places=2, default=Decimal('0.00'))
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)

    tracking_number = models.CharField(max_length=80, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'orders'
        ordering = ['-created_at']

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, blank=True, null=True, related_name='order_items')
    product_name = models.CharField(max_length=180)
    brand_name = models.CharField(max_length=100)
    sku = models.CharField(max_length=80)
    size_label = models.CharField(max_length=20)
    color_name = models.CharField(max_length=60)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    line_total = models.DecimalField(max_digits=12, decimal_places=2)
    image_url = models.CharField(max_length=300, blank=True)

    class Meta:
        db_table = 'order_items'

    def __str__(self):
        return f'{self.order.order_number} — {self.product_name} x {self.quantity}'
