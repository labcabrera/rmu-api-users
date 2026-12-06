# Integrations

This document describes the external APIs rmu-api-users consumes. It is intended for developers of the service and of the APIs it calls.

## Overview

The service calls no other RMU API. Its only outbound calls go to Keycloak: the token endpoint, for its own service token, and the admin API of the realm. They are synchronous and carry the service token, obtained with client credentials and cached until shortly before it expires. Every call has a timeout of `RMU_HTTP_TIMEOUT_MS`: a Keycloak that does not answer in time is a `504` `upstream-timeout`, one that cannot be reached or fails a `502` `bad-gateway`, and a `400` or `422` of Keycloak a `400`.

The client is `src/modules/user/infrastructure/api-clients/keycloak.iam-user.adapter.ts`, behind the `IamUserPort` of the `user` module. It uses `shared/infrastructure/http/http-client.ts` and `shared/infrastructure/security/token.service.ts`.

## Consumed APIs

| API | Purpose | Owner | Contract |
| --- | --- | --- | --- |
| Keycloak admin REST API | Read the groups of the realm and of a user, add a user to a group or remove them from it, and enable or disable an account. | Keycloak | The Admin REST API documentation of Keycloak. |
| Keycloak token endpoint | Get the service token with the client credentials flow. | Keycloak | OpenID Connect. |

The admin API is called in three cases only:

- Redeeming an activation code adds the caller to the group of each feature of the code. When a call fails the code is released, so it can be redeemed again.
- An administrator sets the groups of a user. Only the managed groups are added or removed: `rmu-user`, `rmu-admin`, `rmu-core-law`, `rmu-spell-law`, `rmu-treasure-law` and `rmu-creature-law-i`.
- An administrator enables or disables an account.

Reading and updating the own profile makes no call to Keycloak: the profile follows the claims of the access token.

No contract is copied to `docs/apis/consumed/`.

## Consumers of this API

- The RMU Engine frontends, with the token of the user.
- rmu-api-core, which asks for the friendship of two users before a realm is shared between them.
- rmu-api-strategic, which asks for the friendship of two users and for the profile of a user.

The two APIs call with their service account, which belongs to the `rmu-admin` group.
