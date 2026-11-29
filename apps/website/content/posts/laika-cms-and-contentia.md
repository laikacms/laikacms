---
title: Laika CMS and Contentia are now separate projects
description: The content API behind Laika is now its own project, Contentia. Laika CMS is the headless CMS built on top of it.
date: 2026-11-28T09:00:00.000Z
author: Laika contributors
tags:
  - announcement
---

Laika started as two things in one repository: a content API, and a headless CMS that edits content
through it. We have split them. The content API is now its own project,
[Contentia](https://contentia.dev/). Laika CMS is the editor.

## Why

A content API is useful without an editor. You can use it to deliver content to a site, to move
content between systems, or to give an LLM access to your content. A separate name and repository
make that clear, and let Laika CMS focus on editing.

## What Laika CMS is now

Laika CMS is a headless CMS for any backend:

- The admin, built on Decap CMS and published as `@laikacms/decap-cms`.
- `@laikacms/server`, with an all-in-one filesystem backend (`createEmbeddedLaika`) and the
  endpoints behind the editor's AI assistant.
- `laikacli`, which scaffolds a site from a starter (`laika create`) and turns your Decap config
  into typed TypeScript (`laika generate`).
- The starters and the [guides](/docs/guides/) on this site.

## What moved to Contentia

Everything that is not about the editor: the repositories and storage backends, the serializers, the
JSON:API server, the OAuth 2.0 login server, the Vite and Astro integrations and the Git host
adapters. It is published as `contentia` and `@contentia/*`, documented on
[contentia.dev](https://contentia.dev/), and developed at
[contentia-dev/contentia](https://github.com/contentia-dev/contentia).

## What stays the same

Decap still saves through the same content API, under its new name. Laika CMS works with every
backend Contentia supports, and the [list of backends](https://contentia.dev/adapters/) is on
contentia.dev. Both projects are MIT licensed.

The [release notes](https://github.com/laikacms/laikacms/releases) for `@laikacms/server` and
`laikacli` list what moved and what to use instead.
