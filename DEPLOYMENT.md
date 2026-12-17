# AgriConnect Deployment Guide

This guide covers deploying **AgriConnect** to production using:
- **Database**: MongoDB Atlas (`Cluster0`, AWS Mumbai, M0 Free tier)
- **Backend**: Railway (Root Directory: `backend`)
- **Frontend**: Netlify (Base Directory: `frontend`)
- **Source & Auto-Deploy**: GitHub repository `https://github.com/Naveenvru/AgriConnect`

---

## Repository Structure

AgriConnect uses two independent app directories inside a single repository (not a monorepo workspace):

```text
AgriConnect/
├── backend/          # Express + Mongoose REST API (deploy to Railway)
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── .env.example
│   ├── index.js
│   ├── package.json
│   └── railway.json
└── frontend/         # React 19 + Vite SPA (deploy to Netlify)
    ├── public/_redirects
    ├── src/
    ├── .env.example
    ├── netlify.toml
    └── package.json
```

---

## 1. MongoDB Atlas Database Setup

Cluster details:
- **Cluster**: `Cluster0`
- **Cloud Provider & Region**: AWS — Mumbai (`ap-south-1`)
- **Tier**: M0 Free
- **Database Name**: `agriconnect`

### Step-by-Step Setup

1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/) and open **Cluster0**.
2. **Create / Verify Database User**:
   - Go to **Security → Database Access**.
   - Ensure user `naveenmc232005v_db_user` exists with **Read and write to any database** (or access to `agriconnect`).
   - If using special characters (`@`, `:`, `/`, `?`, `#`) in the password, URL-encode them in the connection string.
3. **Configure Network Access**:
   - Go to **Security → Network Access → Add IP Address**.
   - Click **Allow Access from Anywhere** (`0.0.0.0/0`) so Railway's dynamic outbound IPs can connect.
4. **Connection String Format**:
   - Use your Cluster0 host (`cluster0.bnkccht.mongodb.net`) and database name `agriconnect`:
     ```text
     mongodb+srv://naveenmc232005v_db_user:<YOUR_PASSWORD>@cluster0.bnkccht.mongodb.net/agriconnect?retryWrites=true&w=majority
     ```
5. **Collections & Indexes**:
   - AgriConnect uses **Mongoose** (`backend/config/db.js`). When the backend connects to Atlas, Mongoose automatically initializes the collections (`users`, `farmerproducts`, `vendorproducts`, `orders`, `orderitems`, `payments`) and their schema indexes (`email` unique index on `User`, `farmerId` on `FarmerProduct`, `userId` on `Order`, `orderId`/`buyerId`/`sellerId` on `OrderItem`, and `orderId`/`from`/`to` on `Payment`).

---

## 2. Connecting Your GitHub Repository

Ensure your local repository points to `https://github.com/Naveenvru/AgriConnect` and never commits `.env` files:

```bash
# Verify .env files are ignored before pushing
git status

# Point origin to your GitHub repository
git remote set-url origin https://github.com/Naveenvru/AgriConnect.git

# Push to main
git push -u origin main
```

Both Railway and Netlify will watch the `main` branch and automatically redeploy whenever you push new commits.

---

## 3. Railway Backend Deployment

### Connect Railway to GitHub

1. Sign in to [Railway](https://railway.app/) with your GitHub account.
2. Click **New Project → Deploy from GitHub repo**.
3. Select `Naveenvru/AgriConnect`.
4. Open the newly created service's **Settings** tab:
   - **Root Directory**: `backend`
   - **Build Command**: *(Leave default — Railway detects Node.js via `backend/package.json`)*
   - **Start Command**: `npm start` *(also specified in `backend/railway.json`)*
   - **Healthcheck Path**: `/api/health` *(also specified in `backend/railway.json`)*

### Required Railway Environment Variables

In the Railway service **Variables** tab, add:

| Variable | Value / Example | Required |
|---|---|---|
| `MONGO_URI` | `mongodb+srv://naveenmc232005v_db_user:<YOUR_PASSWORD>@cluster0.bnkccht.mongodb.net/agriconnect?retryWrites=true&w=majority` | Yes |
| `MONGO_DB_NAME` | `agriconnect` | Recommended |
| `JWT_SECRET` | `<long-random-64-char-secret>` | Yes |
| `NODE_ENV` | `production` | Yes |
| `CORS_ORIGIN` | `https://<your-site-name>.netlify.app` | Yes (update after Netlify deploy) |
| `AGMARKET_API_KEY` | `<your_api_key_if_used>` | Optional |

> **Note:** Railway automatically injects `PORT`. `backend/index.js` binds to `0.0.0.0` on `process.env.PORT || 5000`.

### Generate Public Domain & Verify Backend

1. In Railway service **Settings → Networking**, click **Generate Domain**.
2. Copy your Railway URL (e.g., `https://agriconnect-backend-production.up.railway.app`).
3. Verify the health endpoint in your browser or terminal:
   ```bash
   curl https://<your-railway-domain>/api/health
   ```
   Expected response (`200 OK`):
   ```json
   {
     "message": "Welcome to AgriConnect API",
     "status": "Running",
     "database": "connected",
     "environment": "production"
   }
   ```

---

## 4. Netlify Frontend Deployment

### Connect Netlify to GitHub

1. Sign in to [Netlify](https://www.netlify.com/) with your GitHub account.
2. Click **Add new site → Import an existing project → GitHub**.
3. Select `Naveenvru/AgriConnect`.
4. Configure build settings:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist` *(or `frontend/dist` depending on Netlify UI — `frontend/netlify.toml` sets `publish = "dist"` relative to the `frontend` base directory)*

### Required Netlify Environment Variables

Before triggering the production deploy, go to **Site configuration → Environment variables → Add a variable**:

| Variable | Value | Required |
|---|---|---|
| `VITE_API_BASE_URL` | `https://<your-railway-domain>/api` | Yes |

> **Important:**
> - Include the `/api` suffix at the end of `VITE_API_BASE_URL`.
> - Vite embeds `VITE_*` variables at build time. Whenever you change `VITE_API_BASE_URL`, trigger **Deploys → Trigger deploy → Clear cache and deploy site**.
> - SPA routing redirects are pre-configured in both `frontend/netlify.toml` and `frontend/public/_redirects` (`/* /index.html 200`).

---

## 5. Configuring CORS Between Netlify and Railway

Once Netlify finishes deploying and gives you your live URL (e.g., `https://agriconnect-app.netlify.app`):

1. Copy the exact Netlify origin **without a trailing slash**:
   `https://agriconnect-app.netlify.app`
2. In Railway → Backend Service → **Variables**, set `CORS_ORIGIN`:
   ```text
   CORS_ORIGIN=https://agriconnect-app.netlify.app
   ```
   If you have multiple domains (e.g., custom domain + Netlify URL), separate them with commas:
   ```text
   CORS_ORIGIN=https://agriconnect-app.netlify.app,https://www.yourdomain.com
   ```
3. Railway will automatically redeploy the backend with the updated CORS allowlist.

---

## 6. Automatic Deployments

With GitHub connected to both platforms:
- **Backend changes** (`backend/**`): Pushing to `main` triggers Railway to rebuild and restart the Express server.
- **Frontend changes** (`frontend/**`): Pushing to `main` triggers Netlify to run `npm run build` and publish `frontend/dist`.
- Optionally enable **Watch Paths** in Railway (`/backend/**`) so frontend-only commits don't unnecessarily restart the backend, and vice-versa in Netlify's **Build ignore** command.

---

## 7. Testing the Live Production Application

Run through the full 3-role supply chain after both services are live:

1. **Health Check**: Open `https://<your-railway-domain>/api/health` and confirm `"database": "connected"`.
2. **SPA Routing Check**: Open `https://<your-netlify-site>/login` and refresh the browser (`F5`). It should load the Login page without a `404`.
3. **Register Farmer**: Create a `farmer` account (password needs 6+ chars, 1 uppercase, 1 lowercase, 1 number, 10–15 digit phone). List a product with an image.
4. **Register Vendor**: Create a `vendor` account, browse farm listings, and purchase a wholesale quantity. Verify it appears in **My Inventory** and **Analytics**.
5. **Register Customer**: Create a `customer` account with the same locality, add the vendor's product to your cart, complete checkout, and verify the order receipt on `/orders`.
6. **Verify Atlas**: In MongoDB Atlas **Browse Collections**, confirm documents exist inside the `agriconnect` database.

---

## 8. Common Deployment Errors & Solutions

| Symptom | Likely Cause | Solution |
|---|---|---|
| **CORS error in browser console** (`CORS policy blocked origin`) | `CORS_ORIGIN` on Railway does not match your Netlify URL (or has a trailing `/`) | Set `CORS_ORIGIN=https://your-site.netlify.app` in Railway without a trailing slash. |
| **Backend crashes on startup** (`MongoServerSelectionError` / `ENOTFOUND`) | Wrong `MONGO_URI`, unencoded special characters in password, or Atlas IP allowlist missing | Verify `MONGO_URI` in Railway variables, URL-encode special characters in password, and allow `0.0.0.0/0` in Atlas Network Access. |
| **Frontend calls `http://localhost:5000/api`** | `VITE_API_BASE_URL` missing on Netlify or cached build | Add `VITE_API_BASE_URL=https://<railway-domain>/api` in Netlify and run **Clear cache and deploy site**. |
| **404 Page Not Found on refresh** (`/farmer`, `/orders`, `/login`) | Netlify SPA redirect rule not applied | Ensure Netlify Base directory is `frontend` so `frontend/netlify.toml` and `frontend/public/_redirects` are active. |
| **Uploaded product images disappear after Railway redeploy** | Railway's container filesystem is ephemeral across redeploys (`backend/uploads`) | Expected for local disk storage. For persistent production image hosting, attach a Railway Volume mounted at `/app/uploads` or migrate `uploadMiddleware.js` to Cloudinary/S3. |
| **502 Bad Gateway on Railway** | App not listening on `process.env.PORT` or `0.0.0.0` | Already fixed in `backend/index.js` (`app.listen(PORT, '0.0.0.0')`). Check Railway deploy logs for missing env vars (`MONGO_URI`, `JWT_SECRET`). |
