# Free Zero-Card Deployment Guide (All-in-One Vercel + Neon Postgres)

Deploy **Placement Hub** with **\$0** and **no credit card required** using **Vercel (Fluid Compute)** for both the Next.js frontend and `/api/*` Express backend, connected to **Neon Postgres**.

## Architecture
- **Frontend & Backend (`/api/*`)**: Single Next.js deployment on Vercel (`src/app/api/[[...slug]]/route.ts` wrapping the Express API in `server/src/app.ts`) running on Node.js with Vercel Fluid Compute.
- **Database**: Neon Serverless PostgreSQL (`DATABASE_URL` / `DATABASE_URL_POOLED`). On first API request, `ensureDbInitialized()` automatically creates all tables from `server/src/db/schema.sql`.

## Step 1: PostgreSQL Database on Neon (Free, No Card)
- **Option A (Recommended — Vercel Marketplace):** In your Vercel project dashboard, open **Integrations → Neon** (or run `vercel install neon`) and connect it to all environments (`production`, `preview`, `development`). Vercel automatically injects `DATABASE_URL`.
- **Option B (Direct Neon Console):** Sign up/in at https://console.neon.tech, create a project named `placementhub`, and copy the pooled **Connection String** (`postgresql://...?sslmode=require`).

## Step 2: Configure Environment Variables on Vercel
In **Vercel Project Settings → Environment Variables** (or via CLI / `vercel env add`):
- `DATABASE_URL` = your Neon PostgreSQL connection string (already set automatically if connected via Vercel Marketplace Neon).
- `JWT_SECRET` = a long random secret string used to sign login JWT tokens.

## Step 3: Deploy & Verify
1. Connect **`ashteachintern-crypto/Placementhub`** in Vercel and push to `main` (or run `vercel --prod`).
2. Open `/api/health` on your Vercel URL (e.g. `https://placementhub-peach.vercel.app/api/health`).
   - Confirm `"status": "ok"`, `"service": "placement-hub-api"`, and `"databaseConfigured": true`.
3. Register a college, company, or student account cleanly through the UI to verify live PostgreSQL persistence.

## Step 4: Connect a Custom Domain (Optional)
1. Go to **Project Settings → Domains** and add your domain (`domain.com` and `www.domain.com`).
2. Configure the DNS **A** and **CNAME** records shown in Vercel. HTTPS/SSL is provisioned automatically.
