---
name: vk-mini-apps-launch-security
description: >-
  Use when migrating a game from another platform, creating, changing, or reviewing
  VK launch-parameter sign-in, server authentication and authorization for a game,
  mini app, or plugin, and access to user or community data. Apply to launch
  signature checks, leaked keys, JWT errors in this authentication flow, and
  permission requests for a protected feature.
---

# VK Mini Apps Launch Security

Integrate VK launch-parameter sign-in. Verify user access to data and actions
on the server. For review-only requests, do not change source code.

For reading pages and searching dev.vk.ru documentation, strongly prefer the connected VK Dev MCP.

Handle identity verification, server authorization, and key protection.
When available, use `vk-mini-apps-sdk-integration` for SDK setup and Bridge/API calls,
and `vk-mini-apps-monetization` for payment and purchase fulfillment. Verify payment
callbacks against their own contract, not the launch signature contract.
Each package works independently; do not repeat one check with different helpers.

For a suspected platform bug or feature request, suggest reporting it;
when available, use `vk-mini-apps-platform-feedback` for the draft and channel selection.
Do not disclose a possible vulnerability in a public issue.

## Locate files and verification points

Resolve `references/` and `scripts/` relative to this `SKILL.md`, and nested links
relative to the reference's folder. Use the actual installation path in commands;
check it before declaring a file missing.

Identify the product type, platform, and existing sign-in method. Find handlers
that read personal data, save progress, change balances, or change community
settings. Trace their sources for user, community, and role. Scope checks to the
task; perform a full audit only when requested. Trace sign-in through the API in
use and loading/saving player data. Find every client of this feature; after
editing, check their routes and server responses.

## Read relevant instructions before editing

| Task | Read |
| --- | --- |
| Migrate an existing game or another app edition to VK | [Migration](references/migration.md) |
| Sign-in, launch signatures, server sessions, JWTs, or keys | [Authentication](references/launch-auth.md) |
| Community data/actions and plugin roles | [Community access](references/community-access.md) and authentication above |
| Token acquisition, VK API scopes, or device permissions | [Permissions](references/permissions.md) |
| Changes to sign-in or access checks | [Handler checks](references/testing.md) |

Preserve suitable project authentication and stack. For games, use launch
parameters without third-party sign-in or phone/email collection. Do not add
unnecessary registration to mini apps or replace launch parameters with VK ID
sign-in. If a mini app needs an existing service account, preserve its linkage
and explain why it is needed.

On every sensitive server method, verify authentication and access to the requested
data or action. Derive the user from verified launch parameters or a server session
created after their verification. A request-body ID or hidden button is not a check.

Keep the app secret and server tokens on the server. If there is no backend, do
not claim to have verified it. Ordinary progress in VK Storage needs no custom
backend. For OK, follow the
[OK launch contract](https://dev.vk.ru/en/ok/development/launch-parameters)
and its signature verification method.
This package's helper checks only VK launch parameters.

## Check the result

Save and run feature checks: valid sign-in, tampered parameters, missing
authentication, and requests for another user's data. For communities, check roles
and community substitution; for permissions, refusal and missing required access.
Use project tests; if coverage is missing, connect the applicable
[helper to the handler](references/testing.md).

Report changes, commands, results, and unverified parts. Distinguish `pass`, `fail`,
`not_applicable`, `not_verified`, and recommendations. Local tests do not establish
live client operation or a moderation decision.
