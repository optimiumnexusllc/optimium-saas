import graphene

from . import acl as graphql_acl


def graphql_query(queries):
    @graphql_acl.permission_classes(*graphql_acl.get_default_permission_classes())
    # SECURITY: no `node(id:)` field. It would read any object of any organization, with no permission but a session.
    class Query(*queries, graphene.ObjectType):
        pass

    return Query


def graphql_mutation(mutations):
    @graphql_acl.permission_classes(*graphql_acl.get_default_permission_classes())
    class ApiMutation(*mutations, graphene.ObjectType):
        pass

    return ApiMutation


def graphql_subscription(subscriptions):
    class ApiSubscription(*subscriptions, graphene.ObjectType):
        pass

    return ApiSubscription
