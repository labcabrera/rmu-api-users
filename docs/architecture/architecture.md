# Architecture

This document describes how rmu-api-users is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the service.

## Overview

rmu-api-users keeps the people of RMU Engine. Keycloak owns the identity of a user: credentials, email address and groups. This service owns what RMU adds to it: a profile with a unique display name, an image and settings, the friendships between users, the invite links that create them, the messages a user receives, and the activation codes that add a user to the Keycloak groups of a rule book. The other RMU APIs ask it who is a friend of whom before they share something between two users, and follow its events to keep their copies of a display name.

## Architectural style

The service follows hexagonal architecture with CQRS, on the template of rmu-api-core. Each feature is a module under `src/modules/<feature>/` with four layers:

- `domain`: aggregates, value objects, domain services and events. It imports nothing from the other layers.
- `application`: commands, queries and their handlers under `cqrs/`, and the ports the handlers depend on under `ports/`.
- `infrastructure`: adapters of the ports, such as the Mongo repositories, the Keycloak client and the guards that decide who may do what.
- `interfaces`: REST controllers with their DTOs under `http/`.

Dependencies point inwards. Each port is declared next to the token its module binds to an adapter.

`src/modules/shared/` holds what every module uses: the base aggregate and repository, the domain event publisher, RSQL search, the JWT strategy and guard, the service token, the HTTP client and the error filter.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). Players and game masters use the RMU Engine frontends, which call this API through the gateway. rmu-api-core and rmu-api-strategic read friendships and profiles with their service account. The service stores its data in MongoDB, validates tokens issued by Keycloak, changes groups and accounts through the Keycloak admin API and publishes events to Kafka.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| REST controllers | Expose the operations of the [OpenAPI contract](../apis/provided/rmu-api-users-v1.yaml), validate requests and map results to response DTOs. |
| Authentication | Validates access tokens and gives the handlers the id and the groups of the caller. |
| Command and query handlers | Run the use cases of each module, with the guards that check what the caller may do. |
| Domain model | Users, friendships, friend invites, messages and activation codes, with the rules that change them. |
| Profile provisioning | Creates and updates a profile from the claims of the access token. |
| Repository adapters | Load and save aggregates in MongoDB with a version check. |
| Domain event publisher | Publishes the events of users and friendships to Kafka. |
| Keycloak client | Reads groups, changes the groups of a user and enables or disables an account through the Keycloak admin API. |

The modules are `user`, `friendship` (friendships and friend invites), `user-message`, `activation-code` and `stats`.

## Profiles

A profile is created the first time its user calls `GET /v1/users/me`, from the claims of the access token and without any call to Keycloak. Later calls compare a hash of those claims with the stored one and write only when it differs, or to record the last visit, at most once per hour. A user that never opened RMU has no profile and cannot be found by other users.

The display name is unique ignoring case. A new profile takes it from the username of the token, or from the local part of the email address when the user signs in through an external identity provider, cleaned up and with a numeric suffix when it is taken. A user changes it later in the profile; the Keycloak account keeps its username.

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js | 24 | Runtime. |
| TypeScript | 6 | Language, as ES modules. |
| NestJS | 12 | Application framework, with its CQRS, Swagger, Terminus and throttler modules. |
| Mongoose | 9 | MongoDB object modelling. |
| kafkajs | 2 | Kafka producer. |
| Passport JWT and jwks-rsa | 4 | Access token validation. |
| Joi | 18 | Validation of the environment at start-up. |
| SWC | 1 | Build, without type checking. |
| Vitest | 5 | Unit and end-to-end tests. |
| pnpm | 10 | Package manager. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| MongoDB | Database | Stores profiles, friendships, friend invites, messages and activation codes. | [Persistence](persistence.md) |
| Kafka | Broker | Receives the events of users and friendships. | [Messaging](messaging.md) |
| Keycloak | Identity provider | Issues the access tokens the service validates and its own service token, and holds the groups and accounts the service changes. | [Security](security.md), [Integrations](integrations.md) |

## Related decisions

The project has no architectural decision records of its own under `docs/adr/` yet.
