from django.urls import path
from . import views

urlpatterns = [
    path('validate-coupon/', views.validate_coupon_view, name='validate-coupon'),
    path('checkout/', views.place_order_view, name='place-order'),
    path('', views.my_orders_view, name='my-orders'),
    path('<str:order_number>/track/', views.track_order_view, name='track-order'),
    path('<str:order_number>/return/', views.request_return_view, name='request-return'),
    path('<str:order_number>/', views.order_detail_view, name='order-detail'),
]
