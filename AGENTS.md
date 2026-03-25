# AI Agent Guide - Edu-Eval Project

This document provides technical context and operational guidelines for AI Agents working on the **Edu-Eval** repository within the Google Antigravity environment.

## 1. Project Overview
**Edu-Eval** is a Next.js-based web application designed to automate the process of injecting student performance comments into Excel workbooks (specifically for teacher evaluation records).

- **Framework:** Next.js 15.3 (App Router).
- **Runtime:** Node.js with TypeScript.
- **Database:** SQLite managed via Prisma ORM.
- **Primary Function:** Process assessment data, select randomized comments from a library, and update Excel files.

## 2. Technical Stack & Dependencies
AI Agents should be aware of the following core libraries:
- **ORM:** `@prisma/client` (v7.1.0) for database interactions.
- **Excel Processing:** `exceljs`.
- **UI Components:** Radix UI primitives and Tailwind CSS (v4.0).
- **State Management:** Server-side caching for workbooks (`workbookCache`).

## 3. Data Architecture (Prisma Schema)
The system relies on two primary models defined in `prisma/schema.prisma`:

- **Student:** Stores basic student demographics (name, DOB, MOE ID).
- **CommentLibrary:** A repository of evaluation phrases.
    - `category`: Type of evaluation (e.g., Competency, Quality).
    - `level`: Completion status (e.g., "Good", "Complete").
    - `subject`: Specific subject filter (nullable for general comments).
    - `timePoint`: Evaluation period (e.g., "Mid-term", "End-term").

## 4. Core Business Logic
The assessment engine is located in `src/app/api/assessment/process/route.ts`. Agents must follow this logic when modifying the evaluation flow:
1. **Randomization:** Use `pickRandom` to select comments from `CommentLibrary` to ensure variety in generated reports.
2. **Filtering:** Comments are queried based on `category`, `level`, and `timePoint`. For `SUBJECT_ACTIVITY`, a partial match on the `subject` field is required.
3. **Injection:** Results are written back to the workbook via `injectComments` and stored in a temporary session cache (`resultCache`).

## 5. Standard Development Commands
Agents can use the following scripts to manage the environment:
- `npm run dev`: Start the development server.
- `npm run db:migrate`: Apply database schema changes.
- `npm run db:seed`: Populate the `CommentLibrary` and `Student` tables with initial data.
- `npm run db:studio`: Launch the Prisma GUI for data inspection.

## 6. Guidelines for Google Antigravity
When operating within Google Antigravity, AI Agents should:
- **File Access:** Prioritize reading `src/lib/constants.ts` to ensure consistency with evaluation categories and levels.
- **Context Persistence:** Note that `workbookCache` is an in-memory Map; server restarts will clear active sessions.
- **Database Integrity:** Always run `npx prisma generate` after schema modifications to update the generated client in `src/generated/prisma`.
- **UI Consistency:** Use the pre-configured Shadcn/UI components located in `src/components/ui/` for any interface additions.

---
*Last updated: March 2026*