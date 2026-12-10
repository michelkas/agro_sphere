from django.db import migrations


def seed_roles_and_assignments(apps, schema_editor):
    Role = apps.get_model("accounts", "Role")
    Profile = apps.get_model("accounts", "Profiles")
    UserRole = apps.get_model("accounts", "UserRole")

    buyer, _ = Role.objects.get_or_create(
        name="buyer",
        defaults={"description": "Compte acheteur AgroSphere"},
    )
    Role.objects.get_or_create(
        name="seller",
        defaults={"description": "Compte vendeur AgroSphere"},
    )

    for profile in Profile.objects.select_related("role").iterator():
        if not profile.role_id:
            profile.role = buyer
            profile.save(update_fields=("role",))
        UserRole.objects.get_or_create(user_id=profile.user_id, role=buyer)
        if profile.role_id:
            UserRole.objects.get_or_create(user_id=profile.user_id, role_id=profile.role_id)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0002_rolerequest_userrole")]

    operations = [migrations.RunPython(seed_roles_and_assignments, migrations.RunPython.noop)]
