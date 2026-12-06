# Messaging

This document describes the Kafka topics rmu-api-users produces. It is intended for developers of the service and of the services that read its events.

## Overview

The service publishes an event when a profile is created or changes, and when a friendship changes status or is deleted. It consumes no topic. There is no AsyncAPI contract for these topics yet.

Every event is JSON with the same envelope: `eventType`, `eventVersion`, `eventTime`, `producer` (the value of `RMU_KAFKA_CLIENT_ID`) and `data` with the state of the entity.

## Produced topics

Topic names are `internal.rmu-users.<aggregate>.<event>.v1`.

| Topic | Key | Schema | Contract |
| --- | --- | --- | --- |
| `internal.rmu-users.user.created.v1` | None | JSON, the profile | None |
| `internal.rmu-users.user.updated.v1` | None | JSON, the profile | None |
| `internal.rmu-users.friendship.updated.v1` | None | JSON, the friendship | None |
| `internal.rmu-users.friendship.deleted.v1` | None | JSON, the friendship | None |

`user.updated` is published when the claims of the token change the profile, when the user changes their display name, settings or image, and when an administrator changes the groups or the enabled state. Recording the last visit publishes nothing. The profile of an event is the stored one without the hash of the claims: it carries the email address and the given and family name of the user.

`friendship.updated` is published when a friendship is accepted, rejected or blocked, also through an invite that accepts an existing friendship. A new request and a friendship created by an invite publish nothing.

Known consumers: rmu-api-core and rmu-api-strategic read `user.updated` to follow a change of display name, and rmu-api-core reads the two friendship topics to remove what two users shared when their friendship is blocked or deleted.

## Consumed topics

None.

## Delivery and ordering

Messages have no key. The producer chooses the partition itself, from a hash of the entity id over `RMU_KAFKA_DEFAULT_PARTITIONS`, so the events of one entity keep their order.

Events are published after the change is saved, outside any transaction. A publication that fails is logged and the request succeeds, so a consumer can miss an event.

## Error handling

The service defines no dead letter topics and no retry topics. A failed publication is not retried.
