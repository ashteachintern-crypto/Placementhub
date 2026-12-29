# Free Zero-Card Deployment Guide (Vercel + Render + Neon)

Deploy **Placement Hub** with **\$0** and **no credit card required** using **Neon** (PostgreSQL), **Render** (Node.js + Express API), and **Vercel** (Next.js + custom `domain.com` + SSL).

## Step 1: PostgreSQL Database on Neon (Free, No Card)
1. Sign up/in at https://console.neon.tech (use GitHub sign-in).
2. Create a new project named `placementhub`.
3. Copy the **Connection String** (`postgresql://...?sslmode=require`).

## Step 2: Express Backend (`server/`) on Render (Free, No Card)
1. Sign in at https://dashboard.render.com with GitHub.
2. Click **New +** → **Blueprint** (or **Web Service**) and select **`ashteachintern-crypto/Placementhub`**.
   - Render detects `render.yaml` automatically (`rootDir: server`, `plan: free`, `healthCheckPath: /api/health`).
3. Paste your Neon **Connection String** into `DATABASE_URL` when prompted.
4. Deploy and copy your live Render URL (e.g. `https://placementhub-api.onrender.com`).
   - On first startup, `AUTO_SEED_DB=true` automatically creates all 20 PostgreSQL tables and seeds demo data.

## Step 3: Next.js Frontend + Custom Domain on Vercel (Hobby Free, No Card)
1. Sign in at https://vercel.com with GitHub and import **`ashteachintern-crypto/Placementhub`** (or deploy via `vercel --prod`).
2. Add **Environment Variables**:
   - `BACKEND_URL` = `https://placementhub-api.onrender.com` (your Render URL from Step 2)
   - `NEXT_PUBLIC_API_URL` = `/api`
3. Deploy!
4. Connect your custom **`domain.com`**:
   - Go to **Project Settings → Domains** → Add `domain.com` (and `www.domain.com`).
   - Add the **A** (`76.76.21.21` or value shown by Vercel) and **CNAME** (`cname.vercel-dns.com`) records in your domain registrar's DNS settings. Vercel provisions free HTTPS/SSL automatically.
