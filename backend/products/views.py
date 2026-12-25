from django.db.models import Avg, Count, DecimalField, ExpressionWrapper, F, Q
from django.db.models.functions import Coalesce
from rest_framework import generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import (
    Banner,
    Brand,
    Category,
    ContactMessage,
    NewsletterSubscriber,
    Product,
    ProductVariant,
    Review,
    ShoeSize,
    SiteContent,
)
from .serializers import (
    BannerSerializer,
    BrandSerializer,
    CategorySerializer,
    ContactMessageSerializer,
    NewsletterSubscriberSerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ReviewSerializer,
    ShoeSizeSerializer,
    SiteContentSerializer,
)


def _annotated_products():
    return (
        Product.objects.filter(is_published=True)
        .select_related('category', 'brand')
        .prefetch_related('images', 'variants__size', 'variants__inventory')
        .annotate(
            effective_price=ExpressionWrapper(
                F('price') * (1 - F('discount_percent') / 100.0),
                output_field=DecimalField(max_digits=10, decimal_places=2),
            ),
            avg_rating_val=Avg('reviews__rating', filter=Q(reviews__is_approved=True)),
            review_count_val=Count('reviews', filter=Q(reviews__is_approved=True), distinct=True),
        )
    )


class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = _annotated_products()
        params = self.request.query_params

        search = (params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(short_description__icontains=search)
                | Q(description__icontains=search)
                | Q(brand__name__icontains=search)
                | Q(category__name__icontains=search)
                | Q(sku__icontains=search)
            )

        category = params.get('category')
        if category:
            slugs = [s.strip() for s in category.split(',') if s.strip()]
            qs = qs.filter(category__slug__in=slugs)

        brand = params.get('brand')
        if brand:
            slugs = [s.strip() for s in brand.split(',') if s.strip()]
            qs = qs.filter(brand__slug__in=slugs)

        gender = params.get('gender')
        if gender in ('men', 'women', 'unisex'):
            qs = qs.filter(Q(gender=gender) | Q(gender='unisex'))

        min_price = params.get('min_price')
        if min_price:
            try:
                qs = qs.filter(effective_price__gte=float(min_price))
            except ValueError:
                pass

        max_price = params.get('max_price')
        if max_price:
            try:
                qs = qs.filter(effective_price__lte=float(max_price))
            except ValueError:
                pass

        size = params.get('size')
        if size:
            qs = qs.filter(variants__size__label__iexact=size.strip(), variants__is_active=True)

        color = params.get('color')
        if color:
            qs = qs.filter(variants__color_name__iexact=color.strip(), variants__is_active=True)

        collection = params.get('collection')
        if collection == 'new':
            qs = qs.filter(is_new_arrival=True)
        elif collection == 'bestseller':
            qs = qs.filter(is_best_seller=True)
        elif collection == 'trending':
            qs = qs.filter(is_trending=True)
        elif collection == 'featured':
            qs = qs.filter(is_featured=True)
        elif collection == 'sale':
            qs = qs.filter(discount_percent__gt=0)

        qs = qs.distinct()

        sort = params.get('sort', 'newest')
        if sort == 'price_asc':
            qs = qs.order_by('effective_price', '-created_at')
        elif sort == 'price_desc':
            qs = qs.order_by('-effective_price', '-created_at')
        elif sort == 'popularity':
            qs = qs.order_by('-popularity_score', '-created_at')
        else:
            qs = qs.order_by('-created_at')

        return qs


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'

    def get_queryset(self):
        return (
            Product.objects.filter(is_published=True)
            .select_related('category', 'brand')
            .prefetch_related('images', 'variants__size', 'variants__inventory', 'reviews__user')
        )


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def related_products_view(request, slug):
    product = Product.objects.filter(slug=slug, is_published=True).first()
    if not product:
        return Response([], status=status.HTTP_200_OK)
    related = (
        _annotated_products()
        .filter(Q(category=product.category) | Q(brand=product.brand))
        .exclude(pk=product.pk)
        .order_by('-popularity_score')[:4]
    )
    return Response(ProductListSerializer(related, many=True, context={'request': request}).data)


@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticatedOrReadOnly])
def product_reviews_view(request, slug):
    product = Product.objects.filter(slug=slug, is_published=True).first()
    if not product:
        return Response({'detail': 'Product not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        reviews = product.reviews.filter(is_approved=True).select_related('user')
        return Response(ReviewSerializer(reviews, many=True).data)

    existing = Review.objects.filter(product=product, user=request.user).first()
    serializer = ReviewSerializer(existing, data=request.data) if existing else ReviewSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    review = serializer.save(product=product, user=request.user, is_approved=True)
    return Response(ReviewSerializer(review).data, status=status.HTTP_200_OK if existing else status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def home_data_view(request):
    ctx = {'request': request}
    base_qs = _annotated_products()
    categories = Category.objects.filter(is_active=True).annotate(
        product_count=Count('products', filter=Q(products__is_published=True))
    )
    banners = Banner.objects.filter(is_active=True).order_by('display_order', '-created_at')

    return Response({
        'hero_banners': BannerSerializer(banners.filter(placement='hero'), many=True, context=ctx).data,
        'promo_banners': BannerSerializer(banners.filter(placement__in=['promo_primary', 'promo_secondary']), many=True, context=ctx).data,
        'categories': CategorySerializer(categories, many=True, context=ctx).data,
        'featured': ProductListSerializer(base_qs.filter(is_featured=True)[:4], many=True, context=ctx).data,
        'new_arrivals': ProductListSerializer(base_qs.filter(is_new_arrival=True)[:4], many=True, context=ctx).data,
        'best_sellers': ProductListSerializer(base_qs.filter(is_best_seller=True)[:4], many=True, context=ctx).data,
        'trending': ProductListSerializer(base_qs.filter(is_trending=True)[:4], many=True, context=ctx).data,
    })


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def catalog_filters_view(request):
    categories = Category.objects.filter(is_active=True).annotate(
        product_count=Count('products', filter=Q(products__is_published=True))
    )
    brands = Brand.objects.filter(is_active=True).annotate(
        product_count=Count('products', filter=Q(products__is_published=True))
    )
    sizes = ShoeSize.objects.all()
    colors_raw = (
        ProductVariant.objects.filter(is_active=True, product__is_published=True)
        .values('color_name', 'color_hex')
        .distinct()
        .order_by('color_name')
    )
    seen = {}
    for item in colors_raw:
        if item['color_name'] not in seen:
            seen[item['color_name']] = {'name': item['color_name'], 'hex': item['color_hex']}

    return Response({
        'categories': CategorySerializer(categories, many=True, context={'request': request}).data,
        'brands': BrandSerializer(brands, many=True, context={'request': request}).data,
        'sizes': ShoeSizeSerializer(sizes, many=True).data,
        'colors': list(seen.values()),
    })


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def categories_view(request):
    qs = Category.objects.filter(is_active=True).annotate(
        product_count=Count('products', filter=Q(products__is_published=True))
    )
    return Response(CategorySerializer(qs, many=True, context={'request': request}).data)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def brands_view(request):
    qs = Brand.objects.filter(is_active=True).annotate(
        product_count=Count('products', filter=Q(products__is_published=True))
    )
    return Response(BrandSerializer(qs, many=True, context={'request': request}).data)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def sizes_view(request):
    return Response(ShoeSizeSerializer(ShoeSize.objects.all(), many=True).data)


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def site_content_view(request, slug):
    content = SiteContent.objects.filter(slug=slug).first()
    if not content:
        return Response({'detail': 'Page content not found.'}, status=status.HTTP_404_NOT_FOUND)
    return Response(SiteContentSerializer(content).data)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def contact_submit_view(request):
    serializer = ContactMessageSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response({'message': 'Thank you for reaching out. Our team will respond within 1 business day.'}, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def newsletter_subscribe_view(request):
    serializer = NewsletterSubscriberSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    email = serializer.validated_data['email']
    sub, created = NewsletterSubscriber.objects.get_or_create(email=email, defaults={'is_active': True})
    if not created and not sub.is_active:
        sub.is_active = True
        sub.save()
    return Response(
        {'message': 'Subscribed to URBANE SOLE updates.' if created else 'You are already subscribed.'},
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )
