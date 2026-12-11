from django.db import migrations


def grant_approved_roles(apps, schema_editor):
    RoleRequest = apps.get_model("accounts", "RoleRequest")
    UserRole = apps.get_model("accounts", "UserRole")

    for role_request in RoleRequest.objects.filter(status="APPROVED").iterator():
        UserRole.objects.get_or_create(
            user_id=role_request.user_id,
            role_id=role_request.role_id,
            defaults={"granted_by_id": role_request.reviewed_by_id},
        )


class Migration(migrations.Migration):
    dependencies = [("accounts", "0004_remove_rolerequest_one_pending_role_request_per_user_and_more")]

    operations = [migrations.RunPython(grant_approved_roles, migrations.RunPython.noop)]
