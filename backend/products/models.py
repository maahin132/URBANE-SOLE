from decimal import Decimal
from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to='categories/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'categories'
        ordering = ['display_order', 'name']
        verbose_name_plural = 'Categories'

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Brand(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    description = models.TextField(blank=True)
    country = models.CharField(max_length=80, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'brands'
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class ShoeSize(models.Model):
    label = models.CharField(max_length=20, unique=True)  # e.g. UK 7
    uk_size = models.DecimalField(max_digits=4, decimal_places=1)
    eu_size = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    us_size = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    foot_length_cm = models.DecimalField(max_digits=4, decimal_places=1, blank=True, null=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'shoe_sizes'
        ordering = ['sort_order', 'uk_size']

    def __str__(self):
        return self.label


class Product(models.Model):
    GENDER_CHOICES = [
        ('men', 'Men'),
        ('women', 'Women'),
        ('unisex', 'Unisex'),
    ]

    name = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    sku = models.CharField(max_length=60, unique=True)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name='products')
    brand = models.ForeignKey(Brand, on_delete=models.PROTECT, related_name='products')
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default='unisex')
    short_description = models.CharField(max_length=280, blank=True)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    discount_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal('0.00'),
        validators=[MinValueValidator(Decimal('0.00')), MaxValueValidator(Decimal('90.00'))],
    )
    material = models.CharField(max_length=120, blank=True)
    sole_material = models.CharField(max_length=120, blank=True)
    closure_type = models.CharField(max_length=80, blank=True)
    weight_grams = models.PositiveIntegerField(blank=True, null=True)
    care_instructions = models.CharField(max_length=255, blank=True)
    is_featured = models.BooleanField(default=False)
    is_new_arrival = models.BooleanField(default=False)
    is_best_seller = models.BooleanField(default=False)
    is_trending = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)
    popularity_score = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'products'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['is_published', 'created_at']),
            models.Index(fields=['is_published', 'popularity_score']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base
            counter = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f'{base}-{counter}'
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def sale_price(self):
        if self.discount_percent and self.discount_percent > 0:
            discounted = self.price * (Decimal('1.00') - (self.discount_percent / Decimal('100.00')))
            return discounted.quantize(Decimal('0.01'))
        return self.price.quantize(Decimal('0.01'))

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='products/')
    alt_text = models.CharField(max_length=180, blank=True)
    is_primary = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'product_images'
        ordering = ['-is_primary', 'sort_order', 'id']

    def __str__(self):
        return f'{self.product.name} image {self.id}'


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    size = models.ForeignKey(ShoeSize, on_delete=models.PROTECT, related_name='variants')
    color_name = models.CharField(max_length=60)
    color_hex = models.CharField(max_length=7, default='#1F1E1C')
    sku = models.CharField(max_length=80, unique=True)
    price_override = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'product_variants'
        unique_together = ('product', 'size', 'color_name')
        ordering = ['color_name', 'size__sort_order']

    @property
    def unit_price(self):
        if self.price_override is not None:
            return self.price_override.quantize(Decimal('0.01'))
        return self.product.sale_price

    @property
    def stock_quantity(self):
        inv = getattr(self, 'inventory', None)
        return inv.quantity if inv else 0

    def __str__(self):
        return f'{self.product.name} ({self.color_name}, {self.size.label})'


class Inventory(models.Model):
    variant = models.OneToOneField(ProductVariant, on_delete=models.CASCADE, related_name='inventory')
    quantity = models.PositiveIntegerField(default=0)
    reserved_quantity = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=5)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'inventory'
        verbose_name_plural = 'Inventory'

    @property
    def available_quantity(self):
        return max(0, self.quantity - self.reserved_quantity)

    @property
    def is_low_stock(self):
        return self.available_quantity <= self.low_stock_threshold

    def __str__(self):
        return f'{self.variant.sku}: {self.available_quantity} available'


class Review(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=120)
    comment = models.TextField()
    is_approved = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'reviews'
        ordering = ['-created_at']
        unique_together = ('product', 'user')

    def __str__(self):
        return f'{self.product.name} — {self.rating}/5 by {self.user.email}'


class Banner(models.Model):
    PLACEMENT_CHOICES = [
        ('hero', 'Hero Banner'),
        ('promo_primary', 'Primary Promo'),
        ('promo_secondary', 'Secondary Promo'),
        ('collection', 'Collection Spotlight'),
    ]

    title = models.CharField(max_length=160)
    subtitle = models.CharField(max_length=280, blank=True)
    eyebrow = models.CharField(max_length=80, blank=True)
    image = models.ImageField(upload_to='banners/')
    cta_label = models.CharField(max_length=60, default='Shop Collection')
    cta_link = models.CharField(max_length=200, default='/shop')
    placement = models.CharField(max_length=30, choices=PLACEMENT_CHOICES, default='hero')
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'banners'
        ordering = ['display_order', '-created_at']

    def __str__(self):
        return f'{self.title} ({self.placement})'


class ContactMessage(models.Model):
    STATUS_CHOICES = [
        ('new', 'New'),
        ('read', 'Read'),
        ('replied', 'Replied'),
    ]

    name = models.CharField(max_length=120)
    email = models.EmailField()
    subject = models.CharField(max_length=180)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    admin_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'contact_messages'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.subject} — {self.email}'


class NewsletterSubscriber(models.Model):
    email = models.EmailField(unique=True)
    is_active = models.BooleanField(default=True)
    subscribed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'newsletter_subscribers'
        ordering = ['-subscribed_at']

    def __str__(self):
        return self.email


class SiteContent(models.Model):
    slug = models.SlugField(max_length=80, unique=True)
    title = models.CharField(max_length=160)
    subtitle = models.CharField(max_length=260, blank=True)
    body = models.JSONField(default=list, help_text='Structured sections or FAQ items')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'site_content'
        ordering = ['slug']

    def __str__(self):
        return self.title
