import pytest
from asgiref.sync import async_to_sync, sync_to_async
from channels.testing import WebsocketCommunicator
from django.db import connections
from graphql_relay import to_global_id

from apps.demo.models import CrudDemoItem

pytestmark = pytest.mark.django_db(transaction=True)

QUERY = "query($id: ID!) { allCrudDemoItems(tenantId: $id, first: 5) { edges { node { name } } } }"
MUTATION = """
    mutation($input: CreateCrudDemoItemMutationInput!) {
        createCrudDemoItem(input: $input) { crudDemoItem { id } }
    }
"""


@async_to_sync
async def execute(query, variables):
    """Run one operation over an anonymous WebSocket and return the first answer."""
    from config.asgi import application

    communicator = WebsocketCommunicator(application, "/api/graphql/", subprotocols=["graphql-ws"])
    connected, _ = await communicator.connect(timeout=10)
    assert connected
    await communicator.send_json_to({"type": "connection_init", "payload": {}})
    assert (await communicator.receive_json_from(timeout=10))["type"] == "connection_ack"
    payload = {"query": query, "variables": variables}
    await communicator.send_json_to({"id": "1", "type": "start", "payload": payload})
    answer = await communicator.receive_json_from(timeout=10)
    await communicator.disconnect()
    await sync_to_async(connections.close_all)()
    return answer


def test_queries_are_refused(tenant):
    CrudDemoItem.objects.create(tenant=tenant, name="secret")
    answer = str(execute(QUERY, {"id": to_global_id("TenantType", tenant.pk)}))
    assert "secret" not in answer
    assert "only accepts subscriptions" in answer


def test_mutations_are_refused(tenant):
    execute(MUTATION, {"input": {"tenantId": to_global_id("TenantType", tenant.pk), "name": "x"}})
    assert not CrudDemoItem.objects.exists()
