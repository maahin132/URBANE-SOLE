from django.contrib import admin
from .models import (
    Banner, Brand, Category, ContactMessage, Inventory,
    NewsletterSubscriber, Product, ProductImage, ProductVariant,
    Review, ShoeSize, SiteContent,
)

admin.site.register(Category)
admin.site.register(Brand)
admin.site.register(ShoeSize)
admin.site.register(Product)
admin.site.register(ProductImage)
admin.site.register(ProductVariant)
admin.site.register(Inventory)
admin.site.register(Review)
admin.site.register(Banner)
admin.site.register(ContactMessage)
admin.site.register(NewsletterSubscriber)
admin.site.register(SiteContent)
