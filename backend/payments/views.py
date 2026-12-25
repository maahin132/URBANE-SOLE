from rest_framework import permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import Payment


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def my_payments_view(request):
    qs = Payment.objects.filter(order__user=request.user).select_related('order')
    return Response([
        {
            'id': p.id,
            'order_number': p.order.order_number,
            'method': p.method,
            'status': p.status,
            'amount': str(p.amount),
            'transaction_ref': p.transaction_ref,
            'paid_at': p.paid_at,
            'created_at': p.created_at,
        }
        for p in qs
    ])
