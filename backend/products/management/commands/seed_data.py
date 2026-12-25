from datetime import timedelta
from decimal import Decimal
import uuid
from django.core.management.base import BaseCommand
from django.utils import timezone

from orders.models import Coupon, Order, OrderItem
from payments.models import Payment
from products.models import (
    Banner, Brand, Category, ContactMessage, Inventory,
    NewsletterSubscriber, Product, ProductImage, ProductVariant,
    Review, ShoeSize, SiteContent,
)
from users.models import Address, User, UserProfile


class Command(BaseCommand):
    help = 'Seed URBANE SOLE database with initial footwear catalog, users, banners, orders, and content.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding URBANE SOLE data...')

        # 1. Users
        admin, created = User.objects.get_or_create(
            email='admin@urbanesole.com',
            defaults={'username': 'admin', 'first_name': 'Urbane', 'last_name': 'Admin', 'role': User.ROLE_ADMIN, 'is_staff': True, 'is_superuser': True},
        )
        if created:
            admin.set_password('Admin@1234')
            admin.save()
            UserProfile.objects.get_or_create(user=admin)

        c1, c1_new = User.objects.get_or_create(
            email='aarav@example.com',
            defaults={'username': 'aarav', 'first_name': 'Aarav', 'last_name': 'Mehta', 'phone': '+91 98201 11223', 'role': User.ROLE_CUSTOMER},
        )
        if c1_new:
            c1.set_password('Customer@1234')
            c1.save()
            UserProfile.objects.get_or_create(user=c1, defaults={'preferred_size': 'UK 9', 'newsletter_opt_in': True})
            Address.objects.get_or_create(
                user=c1, address_line1='402 Bandra West, Linking Rd',
                defaults={'full_name': 'Aarav Mehta', 'phone': '+91 98201 11223', 'city': 'Mumbai', 'state': 'Maharashtra', 'postal_code': '400050', 'is_default': True},
            )

        c2, c2_new = User.objects.get_or_create(
            email='meera@example.com',
            defaults={'username': 'meera', 'first_name': 'Meera', 'last_name': 'Nair', 'phone': '+91 99002 33445', 'role': User.ROLE_CUSTOMER},
        )
        if c2_new:
            c2.set_password('Customer@1234')
            c2.save()
            UserProfile.objects.get_or_create(user=c2, defaults={'preferred_size': 'UK 7'})
            Address.objects.get_or_create(
                user=c2, address_line1='19 Indiranagar 100 Feet Rd',
                defaults={'full_name': 'Meera Nair', 'phone': '+91 99002 33445', 'city': 'Bengaluru', 'state': 'Karnataka', 'postal_code': '560038', 'is_default': True},
            )

        # 2. Categories
        cat_specs = [
            ('Sneakers', 'Minimalist everyday leather and canvas sneakers.', 'products/white-court-sneaker.jpg', 1),
            ('Runners', 'Lightweight knit and retro suede runners for motion.', 'products/sand-retro-runner.jpg', 2),
            ('Boots', 'Structured Chelsea and desert chukka boots.', 'products/espresso-chelsea-boot.jpg', 3),
            ('Loafers', 'Refined penny and suede driving silhouettes.', 'products/black-penny-loafer.jpg', 4),
            ('Formal', 'Hand-burnished leather derbies built for sharp dressing.', 'products/cognac-derby.jpg', 5),
        ]
        categories = {}
        for name, desc, img, order in cat_specs:
            cat, _ = Category.objects.get_or_create(
                name=name, defaults={'description': desc, 'image': img, 'display_order': order}
            )
            categories[name] = cat

        # 3. Brands
        brand_specs = [
            ('Urbane Atelier', 'Italy', 'Architectural staples crafted in small batches.'),
            ('Kanso Lab', 'Japan', 'Minimalist knit and technical sole engineering.'),
            ('Nordvik', 'Denmark', 'Clean Scandinavian leather boots and chukkas.'),
            ('Verve Craft', 'India', 'Hand-finished dress shoes and supple loafers.'),
            ('Solis', 'Portugal', 'Sun-washed suede runners and organic canvas.'),
        ]
        brands = {}
        for name, country, desc in brand_specs:
            brand, _ = Brand.objects.get_or_create(name=name, defaults={'country': country, 'description': desc})
            brands[name] = brand

        # 4. Shoe Sizes
        size_rows = [
            ('UK 6', 6, 40, 7, 25.0, 1),
            ('UK 7', 7, 41, 8, 25.8, 2),
            ('UK 8', 8, 42, 9, 26.7, 3),
            ('UK 9', 9, 43, 10, 27.5, 4),
            ('UK 10', 10, 44, 11, 28.4, 5),
            ('UK 11', 11, 45, 12, 29.2, 6),
        ]
        sizes = []
        for label, uk, eu, us, cm, order in size_rows:
            s, _ = ShoeSize.objects.get_or_create(
                label=label, defaults={'uk_size': uk, 'eu_size': eu, 'us_size': us, 'foot_length_cm': cm, 'sort_order': order}
            )
            sizes.append(s)

        # 5. Products
        catalog = [
            {
                'name': 'Atelier 01 Court Sneaker', 'sku': 'US-SNK-001', 'category': 'Sneakers', 'brand': 'Urbane Atelier',
                'gender': 'unisex', 'price': Decimal('6499.00'), 'discount': Decimal('0.00'),
                'short': 'Full-grain Italian leather low-top with stitched cream cupsole.',
                'desc': 'Cut from supple white full-grain calf leather with tonal waxed laces, calfskin lining, and a sidewall-stitched Margom-style rubber outsole engineered to soften beautifully over time.',
                'material': 'Full-grain calf leather', 'sole': 'Stitched natural rubber', 'closure': 'Lace-up', 'weight': 390,
                'img': 'products/white-court-sneaker.jpg', 'color': ('Chalk White', '#F2F0EB'),
                'flags': dict(is_featured=True, is_new_arrival=True, is_best_seller=True, is_trending=True, popularity_score=95),
            },
            {
                'name': 'Dune Suede Retro Runner', 'sku': 'US-RUN-002', 'category': 'Runners', 'brand': 'Solis',
                'gender': 'unisex', 'price': Decimal('5999.00'), 'discount': Decimal('10.00'),
                'short': 'Sand suede panels layered over breathable open-weave mesh.',
                'desc': 'Inspired by late-80s track geometry, the Dune pairs brushed sand suede with breathable mesh and a dual-density sculpted EVA midsole built for effortless urban mileage.',
                'material': 'Suede & breathable mesh', 'sole': 'Sculpted EVA / rubber tread', 'closure': 'Lace-up', 'weight': 320,
                'img': 'products/sand-retro-runner.jpg', 'color': ('Sand Beige', '#D7CBB8'),
                'flags': dict(is_featured=True, is_new_arrival=True, is_best_seller=True, is_trending=True, popularity_score=88),
            },
            {
                'name': 'Fjord Espresso Chelsea Boot', 'sku': 'US-BOT-003', 'category': 'Boots', 'brand': 'Nordvik',
                'gender': 'men', 'price': Decimal('8999.00'), 'discount': Decimal('0.00'),
                'short': 'Whole-cut espresso calfskin Chelsea with low stacked heel.',
                'desc': 'Weather-treated espresso brown calfskin shaped over a sleek almond last with high-recovery matte black elastic gussets and a Blake-stitched stacked leather sole.',
                'material': 'Waxed calfskin leather', 'sole': 'Stacked leather & rubber', 'closure': 'Pull-on elastic', 'weight': 510,
                'img': 'products/espresso-chelsea-boot.jpg', 'color': ('Espresso', '#422B22'),
                'flags': dict(is_featured=True, is_new_arrival=False, is_best_seller=True, is_trending=False, popularity_score=82),
            },
            {
                'name': 'Mercer Black Penny Loafer', 'sku': 'US-LOF-004', 'category': 'Loafers', 'brand': 'Verve Craft',
                'gender': 'unisex', 'price': Decimal('7499.00'), 'discount': Decimal('12.00'),
                'short': 'Polished box-calf penny loafer with hand-sewn apron seam.',
                'desc': 'A sharp modern loafer built on a refined low-profile last. Hand-stitched apron detailing, unlined heel counters for instant comfort, and slim dark leather soles.',
                'material': 'Polished box calfskin', 'sole': 'Leather with rubber half-sole', 'closure': 'Slip-on', 'weight': 415,
                'img': 'products/black-penny-loafer.jpg', 'color': ('Obsidian Black', '#1B1B19'),
                'flags': dict(is_featured=True, is_new_arrival=False, is_best_seller=True, is_trending=True, popularity_score=79),
            },
            {
                'name': 'Kanso Knit Pace Runner', 'sku': 'US-RUN-005', 'category': 'Runners', 'brand': 'Kanso Lab',
                'gender': 'unisex', 'price': Decimal('5499.00'), 'discount': Decimal('0.00'),
                'short': 'Seamless engineered knit upper on responsive cloud cushioning.',
                'desc': 'Featherweight stone-gray circular knit conforms naturally to your foot while a high-rebound cushioned midsole absorbs city pavement impact all day.',
                'material': 'Engineered recycled knit', 'sole': 'Responsive foam / carbon rubber', 'closure': 'Lace-up', 'weight': 265,
                'img': 'products/stone-knit-runner.jpg', 'color': ('Stone Gray', '#9A9893'),
                'flags': dict(is_featured=False, is_new_arrival=True, is_best_seller=False, is_trending=True, popularity_score=76),
            },
            {
                'name': 'Savile Cognac Derby', 'sku': 'US-FRM-006', 'category': 'Formal', 'brand': 'Verve Craft',
                'gender': 'men', 'price': Decimal('7999.00'), 'discount': Decimal('0.00'),
                'short': 'Hand-burnished cognac derby dress shoe with waxed laces.',
                'desc': 'Tailored for weddings, offices, and quiet evenings. Hand-burnished vegetable-tanned cognac leather resting on a durable Goodyear-welted outsole.',
                'material': 'Burnished vegetable-tanned leather', 'sole': 'Goodyear-welted leather', 'closure': 'Open lacing', 'weight': 460,
                'img': 'products/cognac-derby.jpg', 'color': ('Cognac Tan', '#8C522E'),
                'flags': dict(is_featured=False, is_new_arrival=False, is_best_seller=False, is_trending=False, popularity_score=64),
            },
            {
                'name': 'Moss Suede Desert Chukka', 'sku': 'US-BOT-007', 'category': 'Boots', 'brand': 'Nordvik',
                'gender': 'men', 'price': Decimal('6999.00'), 'discount': Decimal('15.00'),
                'short': 'Two-eyelet olive suede chukka anchored on natural crepe.',
                'desc': 'Water-repellent muted olive suede crafted for three-season versatility, finished with leather heel pulls and shock-absorbing natural plantation crepe soles.',
                'material': 'Water-repellent suede', 'sole': 'Natural crepe rubber', 'closure': 'Two-eyelet lace', 'weight': 440,
                'img': 'products/olive-chukka-boot.jpg', 'color': ('Olive Moss', '#5B5E48'),
                'flags': dict(is_featured=False, is_new_arrival=True, is_best_seller=False, is_trending=False, popularity_score=70),
            },
            {
                'name': 'Mariner Navy Canvas Low', 'sku': 'US-SNK-008', 'category': 'Sneakers', 'brand': 'Solis',
                'gender': 'unisex', 'price': Decimal('3499.00'), 'discount': Decimal('0.00'),
                'short': 'Heavyweight organic canvas sneaker with cream foxing tape.',
                'desc': 'Breathable 14oz organic cotton canvas paired with vulcanized cream rubber foxing, cork-lined footbeds, and crisp flat cotton laces.',
                'material': '14oz organic cotton canvas', 'sole': 'Vulcanized rubber', 'closure': 'Lace-up', 'weight': 330,
                'img': 'products/navy-canvas-sneaker.jpg', 'color': ('Deep Navy', '#25324A'),
                'flags': dict(is_featured=False, is_new_arrival=False, is_best_seller=False, is_trending=True, popularity_score=68),
            },
            {
                'name': 'Como Taupe Driving Loafer', 'sku': 'US-LOF-009', 'category': 'Loafers', 'brand': 'Urbane Atelier',
                'gender': 'women', 'price': Decimal('5799.00'), 'discount': Decimal('0.00'),
                'short': 'Buttery unlined taupe suede loafer with pebble grip sole.',
                'desc': 'Supple glove-like suede tailored with zero rigid backing so it molds effortlessly to your stride from day one. Ideal for travel and relaxed weekends.',
                'material': 'Unlined Italian suede', 'sole': 'Stitched rubber pebbles', 'closure': 'Slip-on', 'weight': 290,
                'img': 'products/taupe-driving-loafer.jpg', 'color': ('Warm Taupe', '#A4927E'),
                'flags': dict(is_featured=False, is_new_arrival=True, is_best_seller=False, is_trending=False, popularity_score=72),
            },
            {
                'name': 'Ridge Charcoal Trail Runner', 'sku': 'US-RUN-010', 'category': 'Runners', 'brand': 'Kanso Lab',
                'gender': 'unisex', 'price': Decimal('6799.00'), 'discount': Decimal('10.00'),
                'short': 'Technical ripstop trail runner with rugged lugged outsole.',
                'desc': 'Built for slick city rain and light gravel paths alike. Abrasion-resistant charcoal ripstop upper accented with warm bronze eyelets over high-traction rubber lugs.',
                'material': 'Ripstop textile & TPU overlays', 'sole': 'High-traction lugged rubber', 'closure': 'Speed lace', 'weight': 345,
                'img': 'products/charcoal-trail-runner.jpg', 'color': ('Charcoal', '#2E2F31'),
                'flags': dict(is_featured=False, is_new_arrival=True, is_best_seller=False, is_trending=True, popularity_score=84),
            },
        ]

        created_variants = []
        for idx, spec in enumerate(catalog):
            p, is_new = Product.objects.get_or_create(
                sku=spec['sku'],
                defaults={
                    'name': spec['name'],
                    'category': categories[spec['category']],
                    'brand': brands[spec['brand']],
                    'gender': spec['gender'],
                    'short_description': spec['short'],
                    'description': spec['desc'],
                    'price': spec['price'],
                    'discount_percent': spec['discount'],
                    'material': spec['material'],
                    'sole_material': spec['sole'],
                    'closure_type': spec['closure'],
                    'weight_grams': spec['weight'],
                    'care_instructions': 'Brush gently after wear. Use cedar shoe trees to preserve shape.',
                    'is_published': True,
                    **spec['flags'],
                },
            )
            if is_new:
                ProductImage.objects.create(product=p, image=spec['img'], alt_text=p.name, is_primary=True, sort_order=0)
            color_name, color_hex = spec['color']
            for s_idx, size in enumerate(sizes):
                v_sku = f"{p.sku}-{size.uk_size:.0f}"
                var, v_new = ProductVariant.objects.get_or_create(
                    product=p, size=size, color_name=color_name,
                    defaults={'color_hex': color_hex, 'sku': v_sku, 'is_active': True},
                )
                if v_new:
                    # Leave a few variants intentionally low-stock for admin alert visibility
                    qty = 3 if (idx in (0, 2) and s_idx == 2) else 12 + (idx + s_idx) % 9
                    Inventory.objects.create(variant=var, quantity=qty, low_stock_threshold=5)
                created_variants.append(var)

            if is_new and idx < 5:
                Review.objects.get_or_create(
                    product=p, user=c1 if idx % 2 == 0 else c2,
                    defaults={
                        'rating': 5 if idx != 3 else 4,
                        'title': 'Clean design and true-to-size fit',
                        'comment': 'Leather feels supple straight out of the box and the cushioning stays comfortable after a full day walking.',
                    },
                )

        # 6. Banners
        banner_specs = [
            ('hero', 'Architectural silhouettes built for daily wear.', 'Autumn / Winter 2026', 'Full-grain leathers, sculpted midsoles, and understated lines engineered to stay in rotation.', 'Shop Collection', '/shop', 'banners/hero-lifestyle.jpg', 1),
            ('promo_primary', 'The Boot Edit', 'Seasonal Craft', 'Weather-ready Chelsea boots and natural crepe chukkas shaped on slim lasts.', 'Shop Boots', '/shop?category=boots', 'banners/promo-boots.jpg', 2),
            ('promo_secondary', 'Everyday Runners', 'Movement Series', 'Balanced suede and engineered knit silhouettes designed for effortless pacing.', 'Shop Runners', '/shop?category=runners', 'banners/promo-runners.jpg', 3),
        ]
        for placement, title, eyebrow, subtitle, cta, link, img, order in banner_specs:
            Banner.objects.get_or_create(
                title=title,
                defaults={'placement': placement, 'eyebrow': eyebrow, 'subtitle': subtitle, 'cta_label': cta, 'cta_link': link, 'image': img, 'display_order': order, 'is_active': True},
            )

        # 7. Coupons
        Coupon.objects.get_or_create(code='WELCOME10', defaults={'description': '10% off your first footwear order', 'discount_type': 'percent', 'discount_value': Decimal('10'), 'min_order_amount': Decimal('2000')})
        Coupon.objects.get_or_create(code='SOLE500', defaults={'description': 'Flat ₹500 off orders above ₹5,999', 'discount_type': 'fixed', 'discount_value': Decimal('500'), 'min_order_amount': Decimal('5999')})

        # 8. Sample Orders for realistic dashboard charts & SQL reports
        if not Order.objects.exists() and len(created_variants) >= 24:
            samples = [
                (c1, created_variants[2], 1, 'delivered', 'upi', 75),
                (c2, created_variants[8], 1, 'delivered', 'card', 55),
                (c1, created_variants[14], 1, 'delivered', 'card', 35),
                (c2, created_variants[20], 1, 'shipped', 'upi', 12),
                (c1, created_variants[26], 1, 'pending', 'cod', 2),
            ]
            for user, var, qty, st, pm, days_ago in samples:
                unit = var.unit_price
                sub = unit * qty
                ship = Decimal('0.00') if sub >= 4999 else Decimal('199.00')
                tot = sub + ship
                order = Order.objects.create(
                    user=user, status=st,
                    shipping_name=f'{user.first_name} {user.last_name}',
                    shipping_email=user.email,
                    shipping_phone=user.phone or '+91 98000 00000',
                    shipping_address1='14 Kala Ghoda, Fort',
                    shipping_city='Mumbai' if user == c1 else 'Bengaluru',
                    shipping_state='Maharashtra' if user == c1 else 'Karnataka',
                    shipping_postal_code='400001' if user == c1 else '560038',
                    subtotal=sub, shipping_fee=ship, total_amount=tot,
                    tracking_number=f'TRK-{uuid.uuid4().hex[:8].upper()}',
                )
                created_dt = timezone.now() - timedelta(days=days_ago)
                Order.objects.filter(pk=order.pk).update(created_at=created_dt)
                first_img = var.product.images.first()
                OrderItem.objects.create(
                    order=order, variant=var, product_name=var.product.name,
                    brand_name=var.product.brand.name, sku=var.sku, size_label=var.size.label,
                    color_name=var.color_name, unit_price=unit, quantity=qty, line_total=sub,
                    image_url=first_img.image.url if first_img else '',
                )
                Payment.objects.create(
                    order=order, method=pm,
                    status=Payment.STATUS_PENDING if pm == 'cod' else Payment.STATUS_COMPLETED,
                    amount=tot,
                    transaction_ref=f'TXN-{uuid.uuid4().hex[:10].upper()}' if pm != 'cod' else '',
                    paid_at=None if pm == 'cod' else created_dt,
                )

        # 9. Site Content (About, FAQ, Policies)
        pages = [
            ('about', 'About URBANE SOLE', 'Understated footwear designed for everyday movement.', [
                {'heading': 'Quiet Design, Lasting Construction', 'text': 'Founded in Mumbai, URBANE SOLE exists to strip footwear back to what matters: balanced proportions, honest natural leathers, and soles built to go the distance.'},
                {'heading': 'Small-Batch Materials', 'text': 'We partner with responsible tanneries and textile mills across Italy, Portugal, Japan, and India to craft cohesive collections free from seasonal excess.'},
                {'heading': 'Built Around Your Fit', 'text': 'Each last is wear-tested over months so sneakers, loafers, and boots feel supportive straight out of the box.'},
            ]),
            ('faq', 'Frequently Asked Questions', 'Answers on sizing, delivery, care, and exchanges.', [
                {'heading': 'How do URBANE SOLE shoes fit?', 'text': 'Our silhouettes run true to UK sizing. If you are between sizes, we recommend sizing up for boots and runners.'},
                {'heading': 'How long does delivery take?', 'text': 'Orders ship within 24–48 business hours. Metro deliveries arrive in 2–4 business days; other regions take 4–7 days.'},
                {'heading': 'Can I exchange for a different size?', 'text': 'Yes. Unused pairs in their original box qualify for complimentary size exchanges within 30 days of delivery.'},
                {'heading': 'What payment methods are accepted?', 'text': 'We accept UPI, Credit/Debit cards, and Cash on Delivery across serviceable Indian pincodes.'},
            ]),
            ('shipping-policy', 'Shipping Policy', 'Fast, trackable nationwide delivery.', [
                {'heading': 'Shipping Rates', 'text': 'Orders above ₹4,999 ship free. Orders below ₹4,999 carry a flat ₹199 express shipping fee.'},
                {'heading': 'Dispatch & Tracking', 'text': 'All orders dispatch from our Mumbai warehouse with live tracking updates accessible inside your account.'},
            ]),
            ('return-policy', 'Return & Refund Policy', '30-day hassle-free size exchanges and returns.', [
                {'heading': 'Eligibility', 'text': 'Items must be unworn, clean, and returned in original packaging within 30 days of delivery.'},
                {'heading': 'Refund Timeline', 'text': 'Once inspected at our studio, approved refunds reflect to your original payment method within 5–7 business days.'},
            ]),
            ('privacy-policy', 'Privacy Policy', 'How we protect your personal information.', [
                {'heading': 'Data We Collect', 'text': 'We collect only the contact, shipping, and order details necessary to fulfill your purchases and support your account.'},
                {'heading': 'Security', 'text': 'Passwords are securely hashed using Django password hashers. We never store raw card credentials or sell customer data.'},
            ]),
            ('terms', 'Terms & Conditions', 'Guidelines for shopping with URBANE SOLE.', [
                {'heading': 'Pricing & Availability', 'text': 'All prices are listed in INR and verified on our backend before checkout. Inventory updates in real time upon order confirmation.'},
                {'heading': 'Warranty', 'text': 'Every pair is covered against manufacturing defects for 12 months from the original purchase date.'},
            ]),
        ]
        for slug, title, subtitle, body in pages:
            SiteContent.objects.get_or_create(slug=slug, defaults={'title': title, 'subtitle': subtitle, 'body': body})

        # 10. Sample contact & subscriber
        ContactMessage.objects.get_or_create(
            email='rohan@example.com', subject='Sizing advice for Fjord Chelsea Boot',
            defaults={'name': 'Rohan Verma', 'message': 'I normally wear UK 8 in sneakers. Should I take UK 8 in the Chelsea Boot?'},
        )
        NewsletterSubscriber.objects.get_or_create(email='aarav@example.com')
        NewsletterSubscriber.objects.get_or_create(email='meera@example.com')

        self.stdout.write(self.style.SUCCESS('URBANE SOLE database seeded successfully!'))
