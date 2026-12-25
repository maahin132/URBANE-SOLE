from django.urls import path
from . import views

urlpatterns = [
    path('home/', views.home_data_view, name='home-data'),
    path('filters/', views.catalog_filters_view, name='catalog-filters'),
    path('categories/', views.categories_view, name='categories'),
    path('brands/', views.brands_view, name='brands'),
    path('sizes/', views.sizes_view, name='sizes'),
    path('products/', views.ProductListView.as_view(), name='product-list'),
    path('products/<slug:slug>/', views.ProductDetailView.as_view(), name='product-detail'),
    path('products/<slug:slug>/related/', views.related_products_view, name='product-related'),
    path('products/<slug:slug>/reviews/', views.product_reviews_view, name='product-reviews'),
    path('content/<slug:slug>/', views.site_content_view, name='site-content'),
    path('contact/', views.contact_submit_view, name='contact-submit'),
    path('newsletter/', views.newsletter_subscribe_view, name='newsletter-subscribe'),
]
