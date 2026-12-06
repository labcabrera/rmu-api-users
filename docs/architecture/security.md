# Security

This document describes how rmu-api-users authenticates and authorizes requests and protects secrets and personal data. It is intended for developers and security reviewers.

## Overview

The service exposes a REST API to the RMU Engine frontends and to two other RMU APIs, publishes Kafka events and calls the Keycloak admin API. Every REST operation needs a valid access token except `GET /v1/health`, an operational endpoint outside the contract. Requests pass through `helmet`, a request limit per client IP and, when `RMU_CORS_ORIGINS` is set, CORS for those origins only. Bodies are limited to 100 KB, and fields a request body does not declare are dropped.

## Inbound authentication

REST requests carry an OAuth 2.0 bearer access token issued by the Keycloak realm of RMU. The service validates its RS256 signature against the JWKS of `RMU_IAM_JWK_URI`, its issuer (`RMU_IAM_ISSUER_URI`), its audience (`RMU_IAM_AUDIENCE`) and its expiry. The keys are cached.

The caller is taken from the token: `sub` is the id of the user and `groups` their groups. The profile also reads `email`, `email_verified`, `preferred_username`, `given_name`, `family_name` and `identity_provider`.

## Authorization

Permissions come from the `groups` claim of the token and from whose data it is. The checks run in the command and query handlers, through a guard class per module.

| Who | What it allows |
| --- | --- |
| Any signed-in user | Read and change the own profile; read, answer, block and delete the own friendships; read and delete the own invites; read, mark as read and delete the messages received; check and redeem an activation code; check an invite token. |
| `rmu-user` | Also send friendship requests, create and accept friend invites, and send messages to accepted friends. |
| `rmu-admin` | Also read every profile, set the groups of a user, enable or disable an account, manage activation codes, read the statistics, read the friendship of any two users and send a message to any user. |
| Service account of another RMU API | What an administrator may do: it belongs to `rmu-admin`. |

What is personal stays personal, also for administrators:

- A friendship is read by its two participants. Anybody else gets `404`, as if it did not exist. An administrator reads one only by naming both users.
- Only the addressee accepts or rejects a request. Either participant blocks, and only who blocked lifts the block.
- A message is read, marked and deleted by its recipient only. Its sender cannot read it back.
- An invite is listed and deleted by its creator only.
- The listings of friendships and messages add the caller as a fixed filter, which the search expression cannot widen.

Limits against abuse: a user sends at most 20 friendship requests in 24 hours and has at most 10 active invites, an administrator creates at most 100 activation codes in a request, and an administrator can neither remove their own `rmu-admin` group nor disable their own account.

The contract declares the scopes `read` and `write`, but the service does not check scopes.

## Outbound credentials

Calls to the Keycloak admin API carry a service token obtained with the client credentials flow (`RMU_IAM_TOKEN_URI`, `RMU_IAM_CLIENT_ID`, `RMU_IAM_CLIENT_SECRET`), cached until shortly before it expires. The service uses it to read the groups of the realm, to change the group memberships of a user and to enable or disable an account, so that client needs those permissions in the realm and no others. The connections to MongoDB and Kafka use what their connection settings carry.

## Secrets management

| Secret | Store | Injection |
| --- | --- | --- |
| `RMU_IAM_CLIENT_SECRET` | Environment of the deployment | Environment variable at start-up |
| `RMU_MONGO_USERS_URI` | Environment of the deployment | Environment variable at start-up |

No rotation procedure is defined.

## Personal data

This is the RMU service that stores personal data. It holds no passwords and no payment data: credentials stay in Keycloak.

| Data | Where | Who reads it through the API |
| --- | --- | --- |
| Email address and whether it is verified | `users` | The user, and administrators. |
| Given and family name | `users` | The user, and administrators. |
| Keycloak id, display name, image address, settings | `users` | The user, and administrators. The display name also reaches the other participant of a friendship and whoever checks an invite token. |
| Groups, identity provider, enabled state, last visit | `users` | The user, and administrators. |
| Who is a friend of whom, and the message of a request | `friendship` | Its two participants; administrators by naming both users. |
| Messages between users | `user-messages` | The recipient. |
| Who created and who redeemed an activation code, and the free-text note of the administrator | `activation-codes` | Administrators. Whoever knows the value of an unused code gets its record, the note included, when they check or redeem it. |

Points a reviewer should know:

- Email addresses, given names and family names are copied from the access token on each change of its claims, so they follow Keycloak. They are stored in clear.
- There is no search of users for non-administrators. A friendship request finds its addressee only by the exact display name, never by email address or Keycloak username, so the answer does not tell whether an email address is registered.
- The profile published in the `user.created` and `user.updated` events carries the email address and the given and family name. Any consumer of those topics receives them. See [Messaging](messaging.md).
- An invite token is random (24 bytes), returned once and stored as a SHA-256 hash. It travels in the request body, not in the address, so it stays out of access logs. Unknown, expired and used tokens get the same answer.
- Activation codes are generated from a cryptographic source and stored in clear, since administrators list them to hand them out.
- The API has no operation to delete a profile or to export the data of a user. Disabling an account keeps its profile, friendships and messages.
- Logs carry user ids and, when a profile is created, its display name. A failed request is logged with its address and its error message, which names the activation code when one is rejected. Logs carry no email addresses, no access tokens and no invite tokens. Error responses carry a stable code and a message, never a stack trace.

## API security profile

Frontend-to-backend for the RMU Engine frontends, which sign in with Authorization Code and PKCE, and backend-to-backend for the calls from other RMU APIs. No exceptions are recorded.
