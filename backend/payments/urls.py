from django.urls import path
from . import views

urlpatterns = [
    path('', views.my_payments_view, name='my-payments'),
]
