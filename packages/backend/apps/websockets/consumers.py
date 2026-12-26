import channels_graphql_ws
from graphql import GraphQLError, OperationType, get_operation_ast, parse

from config.schema import schema as graphql_schema


class DefaultGraphqlWsConsumer(channels_graphql_ws.GraphqlWsConsumer):
    """Channels WebSocket consumer which provides GraphQL subscriptions."""

    schema = graphql_schema

    async def on_operation(self, op_id, payload):
        """
        SECURITY: The permission classes, the tenant middleware and the introspection block only run over HTTP.
        Subscriptions check the user themselves; queries and mutations must not get in through the WebSocket.
        """
        operation = get_operation_ast(parse(payload.get("query") or ""), payload.get("operationName"))
        if operation is None or operation.operation is not OperationType.SUBSCRIPTION:
            raise GraphQLError("The WebSocket only accepts subscriptions.")
