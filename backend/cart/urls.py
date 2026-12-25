from django.urls import path
from . import views

urlpatterns = [
    path('', views.cart_detail_view, name='cart-detail'),
    path('items/', views.cart_add_item_view, name='cart-add-item'),
    path('items/<int:item_id>/', views.cart_item_view, name='cart-item'),
    path('clear/', views.cart_clear_view, name='cart-clear'),
    path('wishlist/', views.wishlist_list_view, name='wishlist-list'),
    path('wishlist/toggle/', views.wishlist_toggle_view, name='wishlist-toggle'),
]
