# Simple Shop: Online Store (Next.js + Supabase + Vercel)

A working e-commerce web app. Customers sign up, log in, browse products, fill a cart and place orders. An admin can manage products and order status. Everything is stored in a Supabase (PostgreSQL) database.

## Features (and the brief they satisfy)

| Brief requirement | Where it is in this project |
|---|---|
| Database integration (products, users, orders) | Supabase tables: `profiles`, `products`, `cart_items`, `orders`, `order_items` (`database/schema.sql`) |
| Authentication: sign-up and login | `app/signup/page.js`, `app/login/page.js` (Supabase Auth) |
| **C**reate | Add to cart, place order, admin adds product |
| **R**ead | Product list (`app/page.js`), cart, order history (`app/orders/page.js`) |
| **U**pdate | Cart quantity, stock reduced after order, admin edits product and order status |
| **D**elete | Remove cart item, admin deletes product |
| Order / checkout processing | `place_order()` database function, called from `app/cart/page.js` |

## Tech stack

- **Next.js 14** (React): frontend and pages
- **Supabase**: PostgreSQL database + login system
- **Vercel**: hosting (live link)
- **GitHub**: source code

## Folder structure

```
shop-app/
  app/
    layout.js          page frame (navbar + login state)
    globals.css        all styling
    page.js            home: product list, search, add to cart
    login/page.js      login
    signup/page.js     sign-up
    cart/page.js       cart + checkout
    orders/page.js     my order history
    admin/page.js      admin: products CRUD + order status
  components/
    Navbar.js          top menu with cart badge
  lib/
    supabaseClient.js  connects the app to Supabase
    AuthProvider.js    shares "who is logged in" with every page
  database/
    schema.sql         tables, security rules, checkout function
    seed.sql           8 sample products
    full_database.sql  schema + seed in ONE file (submit this)
  .env.example         template for your secret settings
  package.json
```

## Setup: run it on your computer

### 1. Install tools
- Node.js (LTS version) from https://nodejs.org
- Git from https://git-scm.com

Check: `node -v` and `git --version` both print a version number.

### 2. Create the Supabase project
1. Go to https://supabase.com and sign in (GitHub login is fine).
2. Click **New project**. Choose a name, set a database password (save it), pick the nearest region, click **Create**.
3. Wait about 2 minutes until it is ready.

### 3. Create the tables
1. In Supabase, open **SQL Editor** and click **New query**.
2. Open `database/schema.sql` on your computer, copy everything, paste it, click **Run**.
3. New query again. Paste `database/seed.sql`, click **Run**.
4. Open **Table Editor**. You should see 5 tables, and `products` should have 8 rows.

### 4. Turn off email confirmation (easier for testing and demos)
**Authentication** > **Sign In / Providers** > **Email** > turn **Confirm email** off > **Save**.
(The menu names can differ slightly between Supabase versions.)

### 5. Copy your two keys
Open **Project Settings** > **API** (or click the **Connect** button at the top). Copy:
- **Project URL**
- **anon key** (newer projects call it the **publishable key**)

### 6. Run the app
Open a terminal in the `shop-app` folder:

```
npm install
```

Create the settings file:
- Windows (Command Prompt): `copy .env.example .env.local`
- Mac / Linux: `cp .env.example .env.local`

Open `.env.local` and paste your two values. Then:

```
npm run dev
```

Open http://localhost:3000. Sign up, then try the shop.

### 7. Make yourself an admin
1. Sign up in the app first.
2. In Supabase **SQL Editor**, run (use your own email):

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'your-email@example.com');
```

3. Refresh the app. An **Admin** link appears in the menu.

## Push to GitHub (Deliverable 2)

1. On https://github.com click **New repository**. Name it `simple-shop`. Choose **Public**. Do NOT add a README. Click **Create**.
2. In the `shop-app` folder:

```
git init
git add .
git commit -m "Simple Shop: Next.js + Supabase"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/simple-shop.git
git push -u origin main
```

3. Refresh the GitHub page. You should see all the files.
4. Check that `.env.local` is NOT in the repo (`.gitignore` already blocks it).

Never push your `service_role` key or database password. This project only uses the public anon key, which is safe because Row Level Security protects the data.

## Deploy on Vercel (Deliverable 3)

1. Go to https://vercel.com and sign in with GitHub.
2. **Add New** > **Project** > import your `simple-shop` repo.
3. Open **Environment Variables** and add both:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Click **Deploy**. After a minute you get a link like `https://simple-shop-xxxx.vercel.app`.
5. In Supabase: **Authentication** > **URL Configuration** > set **Site URL** to your Vercel link > **Save**.
6. Open the live link and test sign-up, add to cart and checkout once.

## WHAT TO SUBMIT (4 deliverables)

| # | Deliverable | What to give |
|---|---|---|
| 1 | Whole frontend + backend code | ZIP of the `shop-app` folder. Do NOT include `node_modules`, `.next` or `.env.local` |
| 2 | Public GitHub repo link | `https://github.com/YOUR-USERNAME/simple-shop` (must be Public) |
| 3 | Vercel live link | `https://simple-shop-xxxx.vercel.app` (must open and work) |
| 4 | DB file | `database/full_database.sql` (all tables, security rules, checkout function and sample data) |

Optional extra for the DB file: a real backup of your live database. Install the PostgreSQL client, copy the connection string from Supabase (**Connect** button) and run:

```
pg_dump "YOUR-CONNECTION-STRING" --schema=public --no-owner --no-privileges -f supabase_backup.sql
```

## How it works (for your viva)

- **Frontend and backend in one project.** Next.js pages call Supabase directly. Supabase is the backend: database, login and the `place_order` function.
- **Authentication.** Supabase Auth stores users and passwords (passwords are hashed). A database trigger creates a `profiles` row for each new user.
- **Row Level Security (RLS).** The database checks every request. A user can read and change only their own cart and orders. Only admins can change products. Nobody can edit their own role.
- **Checkout is a transaction.** `place_order()` checks stock, creates the order and its items, reduces stock and empties the cart. If any step fails, nothing is saved.
- **`price_at_purchase`.** Each order item stores the price paid, so old orders stay correct if prices change later.

## Test checklist

- [ ] Sign up a new user, log out, log in again
- [ ] Products show on the home page and search works
- [ ] Add to cart; the badge number changes
- [ ] Cart: increase, decrease and remove an item
- [ ] Place an order; success page appears
- [ ] My Orders shows the order; stock in Supabase Table Editor went down
- [ ] Try to order more than the stock: an error appears and nothing is saved
- [ ] Admin: add, edit and delete a product; change an order status
- [ ] A second user cannot see the first user's orders
- [ ] Same tests pass on the Vercel live link

## Troubleshooting

| Problem | Fix |
|---|---|
| "Missing Supabase settings" | `.env.local` is missing or has wrong names. Fix it and restart `npm run dev`. On Vercel, add the two variables and redeploy |
| "new row violates row-level security policy" | `schema.sql` was not fully run. Run it again |
| Login says "Email not confirmed" | Turn off **Confirm email** (setup step 4) or click the link in your email |
| No **Admin** link | Run the admin SQL (setup step 7) with your exact email, then refresh |
| Vercel build fails | Check both environment variables are added, then **Redeploy** |
| Products show but the cart does nothing | You are not logged in, or `schema.sql` permissions section did not run |
