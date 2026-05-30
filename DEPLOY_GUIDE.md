# Cebu Missions — Deployment Guide

This guide takes about 20 minutes. No coding experience needed.

---

## Step 1 — Create a Supabase account (free)

1. Go to **https://supabase.com** and click "Start your project"
2. Sign up with GitHub or email
3. Click "New project"
4. Fill in:
   - **Name:** cebu-missions
   - **Database password:** choose a strong password (save it somewhere)
   - **Region:** pick the closest to the Philippines
5. Click "Create new project" — wait about 1 minute for it to set up

---

## Step 2 — Set up the database

1. In your Supabase project, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**
3. Open the file `supabase-setup.sql` (in this folder) in any text editor
4. Copy everything and paste it into the SQL editor
5. Click **"Run"** (green button)
6. You should see "Success. No rows returned" — that means it worked

---

## Step 3 — Get your Supabase keys

1. In Supabase, click **"Project Settings"** (gear icon, bottom left)
2. Click **"API"**
3. You need two things — copy them somewhere:
   - **Project URL** (looks like: https://abcdefgh.supabase.co)
   - **anon public key** (long string starting with "eyJ…")

---

## Step 4 — Create your teacher (admin) account

1. In Supabase, click **"Authentication"** in the left sidebar
2. Click **"Add user"** → "Create new user"
3. Enter your email and a password
4. Click "Create user"
5. Now click **"SQL Editor"** again and run this query (replace with your actual user ID):

First, find your user ID:
```sql
select id, email from auth.users;
```

Then update your role to admin (copy your id from the result above):
```sql
update public.profiles set role = 'admin' where email = 'YOUR_EMAIL_HERE';
```

---

## Step 5 — Deploy to Vercel (free)

1. Go to **https://github.com** and create a free account if you don't have one
2. Create a new repository called `cebu-missions` (click the + icon top right → New repository)
3. Upload all the files from this folder to that repository
   - Click "uploading an existing file" on the new repo page
   - Drag all the files in (the whole cebu-missions folder contents)
   - Click "Commit changes"

4. Go to **https://vercel.com** and sign up with your GitHub account
5. Click "Add New Project"
6. Select your `cebu-missions` repository
7. Before clicking Deploy, click **"Environment Variables"** and add:
   - `REACT_APP_SUPABASE_URL` → your Project URL from Step 3
   - `REACT_APP_SUPABASE_ANON_KEY` → your anon key from Step 3
8. Click **"Deploy"**
9. Wait about 2 minutes — Vercel gives you a URL like `cebu-missions.vercel.app`

---

## Step 6 — Add students

1. Open your app URL and log in with your teacher email/password
2. Go to the **Students** tab
3. Fill in each student's name, email, and an initial password
4. Click "Create account"
5. Send each student their email + password

---

## That's it!

- Students open the URL on their phone, log in, and check off missions each day
- You can see everyone's progress from your teacher dashboard
- Students can change their own password after first login

---

## Troubleshooting

**"Invalid login credentials"** — double-check email and password. Passwords are case-sensitive.

**Page is blank** — your environment variables might be wrong. Go to Vercel → your project → Settings → Environment Variables and check them.

**Student can't see missions** — make sure you ran the full SQL setup in Step 2.

