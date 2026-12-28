# Deploying Placement Hub on Amazon Amplify + AWS

## Architecture Overview

- **Frontend (Next.js App Router + TypeScript)**: Deployed directly from the repository root using `amplify.yml` on **Amazon Amplify Hosting (SSR / Next.js Web Compute)**.
- **Backend API (`server/` – Node.js + Express + TypeScript)**: Deployed using `server/Dockerfile` or `server/Procfile` to **AWS App Runner**, **AWS Elastic Beanstalk**, or **EC2**.
- **Database (PostgreSQL)**: Hosted on **Amazon RDS for PostgreSQL** (SSL enabled automatically when `DB_SSL=true` or when `rds.amazonaws.com` is in `DATABASE_URL`).

---

## Step 1: Provision PostgreSQL on Amazon RDS

1. Create a PostgreSQL 15/16/18 instance in **Amazon RDS** (e.g., database name `placementhub`).
2. Copy the connection string:
   ```env
   DATABASE_URL=postgresql://<username>:<password>@<rds-endpoint>:5432/placementhub
   DB_SSL=true
   ```

## Step 2: Deploy the Node.js + Express Backend (`server/`)

### Option A: AWS App Runner (Recommended)
1. Create an App Runner service connected to this repo, setting source directory to `server/` (or build from `server/Dockerfile`).
2. Set Port `5000` and Environment Variables:
   - `PORT=5000`
   - `DATABASE_URL=postgresql://...`
   - `DB_SSL=true`
   - `JWT_SECRET=<strong-random-secret>`
   - `CORS_ORIGIN=https://<your-branch>.<your-app-id>.amplifyapp.com`
   - `AUTO_SEED_DB=true` (auto-creates tables and demo seed on first boot if empty!)
3. Copy your App Runner HTTPS URL (e.g. `https://xyz.us-east-1.awsapprunner.com`).

### Option B: AWS Elastic Beanstalk
1. Zip or deploy the `server/` directory (`server/Procfile` is already included).
2. Set the same environment variables in Elastic Beanstalk Configuration.

## Step 3: Deploy the Next.js Frontend on Amazon Amplify

1. Open **AWS Amplify Console** → **Create new app** → **Host web app** → Connect GitHub repository `Placementhub` (`main` branch).
2. Amplify automatically detects `amplify.yml` and Next.js SSR at the root.
3. Under **Environment variables** in Amplify Console, add:
   - `BACKEND_URL=https://<your-express-backend-url>`
   - `NEXT_PUBLIC_API_URL=/api`
4. Click **Save and deploy**. Next.js rewrites in `next.config.ts` automatically proxy `/api/*` requests from Amplify SSR directly to your Express backend with zero CORS issues!
