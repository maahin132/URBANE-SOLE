from django.db.models import Avg
from rest_framework import serializers
from .models import (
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


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'image', 'is_active', 'display_order', 'product_count']


class BrandSerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug', 'description', 'country', 'is_active', 'product_count']


class ShoeSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShoeSize
        fields = ['id', 'label', 'uk_size', 'eu_size', 'us_size', 'foot_length_cm', 'sort_order']


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'image', 'alt_text', 'is_primary', 'sort_order']


class ProductVariantSerializer(serializers.ModelSerializer):
    size = ShoeSizeSerializer(read_only=True)
    stock = serializers.SerializerMethodField()
    low_stock = serializers.SerializerMethodField()
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = ProductVariant
        fields = ['id', 'sku', 'size', 'color_name', 'color_hex', 'unit_price', 'stock', 'low_stock', 'is_active']

    def get_stock(self, obj):
        inv = getattr(obj, 'inventory', None)
        return inv.available_quantity if inv else 0

    def get_low_stock(self, obj):
        inv = getattr(obj, 'inventory', None)
        return inv.is_low_stock if inv else True


class ReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'rating', 'title', 'comment', 'user_name', 'is_approved', 'created_at']
        read_only_fields = ['id', 'user_name', 'is_approved', 'created_at']

    def get_user_name(self, obj):
        full = f'{obj.user.first_name} {obj.user.last_name}'.strip()
        return full or obj.user.username


class ProductListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    brand = BrandSerializer(read_only=True)
    sale_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    primary_image = serializers.SerializerMethodField()
    hover_image = serializers.SerializerMethodField()
    colors = serializers.SerializerMethodField()
    total_stock = serializers.SerializerMethodField()
    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'sku', 'category', 'brand', 'gender',
            'short_description', 'price', 'discount_percent', 'sale_price',
            'primary_image', 'hover_image', 'colors', 'total_stock',
            'avg_rating', 'review_count', 'is_featured', 'is_new_arrival',
            'is_best_seller', 'is_trending', 'is_published', 'created_at',
        ]

    def _get_images(self, obj):
        return list(obj.images.all())

    def get_primary_image(self, obj):
        imgs = self._get_images(obj)
        if not imgs:
            return None
        request = self.context.get('request')
        url = imgs[0].image.url
        return request.build_absolute_uri(url) if request else url

    def get_hover_image(self, obj):
        imgs = self._get_images(obj)
        if len(imgs) < 2:
            return None
        request = self.context.get('request')
        url = imgs[1].image.url
        return request.build_absolute_uri(url) if request else url

    def get_colors(self, obj):
        seen = {}
        for v in obj.variants.all():
            if v.is_active and v.color_name not in seen:
                seen[v.color_name] = {'name': v.color_name, 'hex': v.color_hex}
        return list(seen.values())

    def get_total_stock(self, obj):
        total = 0
        for v in obj.variants.all():
            if v.is_active:
                inv = getattr(v, 'inventory', None)
                if inv:
                    total += inv.available_quantity
        return total

    def get_avg_rating(self, obj):
        if hasattr(obj, 'avg_rating_val') and obj.avg_rating_val is not None:
            return round(float(obj.avg_rating_val), 1)
        return 0.0

    def get_review_count(self, obj):
        if hasattr(obj, 'review_count_val'):
            return obj.review_count_val
        return obj.reviews.filter(is_approved=True).count()


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    reviews = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            'description', 'material', 'sole_material', 'closure_type',
            'weight_grams', 'care_instructions', 'images', 'variants', 'reviews',
        ]

    def get_reviews(self, obj):
        qs = obj.reviews.filter(is_approved=True).select_related('user')
        return ReviewSerializer(qs, many=True).data

    def get_avg_rating(self, obj):
        avg = obj.reviews.filter(is_approved=True).aggregate(avg=Avg('rating'))['avg']
        return round(float(avg), 1) if avg else 0.0


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = ['id', 'title', 'subtitle', 'eyebrow', 'image', 'cta_label', 'cta_link', 'placement', 'display_order']


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'subject', 'message', 'created_at']
        read_only_fields = ['id', 'created_at']


class NewsletterSubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ['email']

    def validate_email(self, value):
        return value.strip().lower()


class SiteContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteContent
        fields = ['slug', 'title', 'subtitle', 'body', 'updated_at']
