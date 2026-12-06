# Testing

This document describes how rmu-api-users is tested and how to run its test suites. It is intended for developers working on the service.

## Strategy

Unit tests cover the domain, the handlers, the guards and the shared module, without infrastructure. End-to-end tests start the whole application against an in-memory MongoDB and call it over HTTP, one file per resource, with real tokens checked against a local JWKS. The Kafka publisher and the Keycloak admin API are replaced by in-memory ones that record what they receive.

## Test types

| Type | Scope | Location | Tooling |
| --- | --- | --- | --- |
| Unit | Domain, handlers, guards and shared module | `test/unit/` | Vitest |
| End-to-end | The whole application over HTTP | `test/e2e/` | Vitest, supertest, mongodb-memory-server |

## Running the tests

| Command | What it runs |
| --- | --- |
| `pnpm test` | Unit tests. |
| `pnpm test:e2e` | End-to-end tests. The first run downloads a `mongod` binary. |
| `pnpm test:cov` | Both suites with coverage. CI runs this. |
| `pnpm check` | Lint, type check and the unit tests. |
| `make check` | `pnpm check` and the end-to-end tests. |
| `make test` | `make test-unit` and `make test-integration`, which run `pnpm test` and `pnpm test:e2e`. |
| `make test-coverage` | `pnpm test:cov`. |
| `pnpm openapi:check` | Fails when the committed OpenAPI contract differs from the one the code generates. |
| `pnpm openapi:lint` | Validates the committed OpenAPI contract with Spectral and the rules of `.spectral.yaml`. |

## Test data

Tests create their own data. The end-to-end support under `test/e2e/support/` starts the application, signs the tokens of a fixed set of users (an administrator, two users and one without groups) and replaces Keycloak and Kafka. There is no `testdata/` directory.

## Quality criteria

Coverage of both suites together must stay at or above 88 % of lines, 86 % of statements, 90 % of functions and 79 % of branches (`vitest.config.ts`). The build fails on any test failure, on a lint or type error, and on a high or critical advisory in a production dependency.
