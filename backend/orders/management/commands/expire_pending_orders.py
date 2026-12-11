from django.core.management.base import BaseCommand

from orders.services import expire_due_order_reservations


class Command(BaseCommand):
    help = "Expire les commandes impayées dont la réservation de stock est arrivée à échéance."

    def handle(self, *args, **options):
        expired_count = expire_due_order_reservations()
        self.stdout.write(self.style.SUCCESS(f"{expired_count} commande(s) expirée(s)."))
