# Persistence

This document describes how rmu-api-users stores its data. It is intended for developers and for whoever administers the database.

## Database

MongoDB, reached through Mongoose with the connection string of `RMU_MONGO_USERS_URI`. Locally it is the `rmu-mongo` container started from rmu-platform. The end-to-end tests use an in-memory server.

## Schema ownership

The service owns the `rmu-users` database. No other application reads or writes it: the other RMU APIs get this data through the REST API and its events.

## Data model

Every stored document carries its `id` as `_id`, a `version` and `createdAt`.

| Collection | Content |
| --- | --- |
| `users` | One profile per user that has opened RMU, with the id of its Keycloak account as `_id`: display name, email address, given and family name, groups, identity provider, whether the account is enabled, image address, settings, last visit and the hash of the token claims it was last updated from. |
| `friendship` | One document per pair of users: requester and addressee with the display names they had, status, who blocked it, the message of the request and when the request was sent. |
| `friend_invite` | Invite links: the SHA-256 hash of the token, the inviter with their display name and the expiry date. The token itself is not stored. |
| `user-messages` | Messages: recipient, sender, text, type and when it was read. |
| `activation-codes` | Activation codes: value, features, the administrator that created it, a note, expiry date, and who redeemed it and when. |

Indexes that carry a rule:

- `users.name` is unique with a case-insensitive collation, so two profiles never share a display name.
- `activation-codes.code` is unique.
- `friend_invite.tokenHash` is unique, and a TTL index on `expiresAt` makes MongoDB remove an invite once it has expired.

A friendship and a friend invite keep a copy of the display names of their users. When a user changes their display name the service updates those copies.

Writes use optimistic concurrency: an update is applied only while the stored `version` is still the one that was loaded, and each write adds one to it. The last visit of a profile is written apart, without changing the version.

## Migrations

The service runs no migrations at start-up. Mongoose creates the collections and indexes it declares, but it does not replace an index that exists with another definition, and it cannot create a unique index over data that already repeats a value. Three scripts under `scripts/` bring a database created by an earlier version up to date. Each reads the connection string from `RMU_MONGO_USERS_URI` in the environment, reports without writing when `DRY_RUN=1` is set, and can be run again safely:

| Script | What it does |
| --- | --- |
| `activation-code-unique-index.mjs` | Lists the code values that several activation codes share and, when there are none, replaces the old indexes with the unique one on `code`. |
| `friendship-blocked-by.mjs` | Sets who blocked on the blocked friendships that do not say it, as the addressee. |
| `user-name-unique-index.mjs` | Renames the profiles that share a display name, all but the one that visited last, and creates the unique index. |

Other changes to stored documents are scripts applied with `make mongo-migrate` of rmu-platform, which records the ones already run.

## Data retention

The API has no operation that deletes a profile. A friendship is kept until one of its participants deletes it, and a message until its recipient deletes it. A friend invite is removed when it is used, when its creator deletes it, or by MongoDB after it expires. An activation code that was redeemed cannot be deleted; an unused one is kept until an administrator deletes it. There is no scheduled purge.
