
from django.db import migrations


def initialize_blockchain_state(apps, schema_editor):
    BlockchainBlock = apps.get_model("blockchain", "BlockchainBlock")
    BlockchainState = apps.get_model("blockchain", "BlockchainState")

    database = schema_editor.connection.alias

    latest_block = (
        BlockchainBlock.objects.using(database)
        .order_by("-block_number")
        .first()
    )

    if latest_block:
        latest_number = latest_block.block_number
        latest_hash = latest_block.current_hash
    else:
        latest_number = 0
        latest_hash = "0" * 64

    BlockchainState.objects.using(database).update_or_create(
        id=1,
        defaults={
            "latest_block_number": latest_number,
            "latest_block_hash": latest_hash,
        },
    )


class Migration(migrations.Migration):

    dependencies = [
        ("blockchain", "0003_blockchainstate"),
    ]

    operations = [
        migrations.RunPython(
            initialize_blockchain_state,
            migrations.RunPython.noop,
        ),
    ]
