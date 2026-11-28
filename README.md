# Sifara Overseas ERP

> **Project Status:** Foundation Stage — Only root project configuration files are currently present. Application code, database schemas, and infrastructure integrations are not yet implemented.

## Overview

Sifara Overseas ERP is a production-grade Enterprise Resource Planning (ERP) platform designed to support core business operations for Sifara Overseas.

## Business Purpose

The platform aims to centralize and streamline operational workflows, data management, and reporting across Sifara Overseas in a secure, auditable, and maintainable web application.

## Technology Architecture

- **Frontend:** Next.js + React + TypeScript
- **UI & Styling:** Tailwind CSS + Shadcn/UI
- **Backend:** Hono.js + TypeScript
- **Validation:** Zod
- **Database:** Neon PostgreSQL
- **ORM:** Prisma
- **Object Storage:** Cloudflare R2

## Folder Responsibilities

- `client/` — Frontend web application (Next.js, React, TypeScript, Tailwind CSS, Shadcn/UI). Currently empty pending scaffolding.
- `server/` — Backend API service and data layer (Hono.js, TypeScript, Zod, Prisma). Currently empty pending scaffolding.

## Development Environment Requirements

- **Node.js:** `>=24.0.0 <25` (verified baseline: `24.22.2`)
- **Package Manager:** `npm` only (verified baseline: `12.2.3`)
- **Version Control:** `Git` (verified baseline: `2.56.0`)

## Development Workflow

1. Work in small, explicitly approved tasks.
2. Keep `client/` and `server/` responsibilities strictly separated.
3. Validate all inputs and enforce strict TypeScript compilation before merging or committing.
4. Never commit environment secrets, credentials, or build artifacts; use `.env.example` templates for configuration documentation.

## Security Principles

- **Zero Secrets in Source Control:** All `.env` and `.dev.vars` files are excluded via `.gitignore`; only `.env.example` templates may be committed.
- **Strict Input Validation:** All API boundaries must validate payloads using Zod schemas.
- **Authentication & Authorization:** Follow least-privilege access control and secure session/token handling across all endpoints.
- **Type Safety:** Enforce strict TypeScript across both `client/` and `server/`.
