<div align="center">

# Simple Shop

**A full-stack e-commerce web application built with Next.js and Supabase.**

![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)

[**Live Demo**](https://YOUR-PROJECT.vercel.app) &nbsp;|&nbsp; [**Report a Bug**](https://github.com/YOUR-USERNAME/simple-shop/issues)

</div>

---

## Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Design](#system-design)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Security](#security)
- [Deployment](#deployment)
- [Testing Checklist](#testing-checklist)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## About the Project

Simple Shop is an online store where customers can create an account, browse products, manage a shopping cart and place orders. Shop administrators can manage the product catalogue and update order status from a dedicated dashboard.

The app has no separate server code to maintain. The **Next.js** frontend talks directly to **Supabase**, which provides the PostgreSQL database, user authentication and the checkout logic. Access to data is enforced by the database itself using Row Level Security.

---

## Features

### Customers
- Sign up, log in and log out with email and password
- Browse all products and search by name
- Add products to a cart, change quantities and remove items
- Live cart badge in the navigation bar
- Checkout with a shipping address
- Order history with items, prices and status

### Administrators
- Add, edit and delete products
- View all customer orders
- Update order status (`pending`, `shipped`, `delivered`, `cancelled`)

### Backend and data
- Relational database with five tables
- Checkout runs as a single database transaction: stock check, order creation, stock reduction and cart clearing succeed or fail together
- Each order item stores the price paid, so past orders stay correct if prices change later

### CRUD coverage

| Operation | Where it happens |
|---|---|
| **Create** | Add to cart, place order, admin adds a product |
| **Read** | Product list, cart, order history, admin order list |
| **Update** | Cart quantity, stock after an order, admin edits product and order status |
| **Delete** | Remove cart item, admin deletes a product |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18 |
| Styling | Plain CSS |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth (email and password) |
| Hosting | Vercel |
| Version control | Git and GitHub |

---

## System Design

### Database schema

```mermaid
erDiagram
    PROFILES ||--o{ CART_ITEMS : has
    PROFILES ||--o{ ORDERS : places
    PRODUCTS ||--o{ CART_ITEMS : "added to"
    PRODUCTS ||--o{ ORDER_ITEMS : "sold as"
    ORDERS ||--|{ ORDER_ITEMS : contains

    PROFILES {
        uuid id PK
        text full_name
        text role
    }
    PRODUCTS {
        bigint id PK
        text name
        text description
        numeric price
        int stock
        text image_url
    }
    CART_ITEMS {
        bigint id PK
        uuid user_id FK
        bigint product_id FK
        int quantity
    }
    ORDERS {
        bigint id PK
        uuid user_id FK
        numeric total
        text status
        text shipping_address
    }
    ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        text product_name
        int quantity
        numeric price_at_purchase
    }
```

### Checkout flow

```mermaid
flowchart TD
    A[Customer clicks Place order] --> B{Logged in?}
    B -- No --> C[Redirect to login page]
    B -- Yes --> D[place_order database function]
    D --> E{Cart has items and enough stock?}
    E -- No --> F[Show error and save nothing]
    E -- Yes --> G[Create order and order items]
    G --> H[Reduce product stock]
    H --> I[Empty the cart]
    I --> J[Show order confirmation]
```

---

## Project Structure

```
simple-shop/
├── app/
│   ├── layout.js            # Page frame: navbar and login state
│   ├── globals.css          # Global styles
│   ├── page.js              # Home: product list, search, add to cart
│   ├── login/page.js        # Login
│   ├── signup/page.js       # Sign-up
│   ├── cart/page.js         # Cart and checkout
│   ├── orders/page.js       # Order history
│   └── admin/page.js        # Admin: products and orders
├── components/
│   └── Navbar.js            # Top menu with cart badge
├── lib/
│   ├── supabaseClient.js    # Supabase connection
│   └── AuthProvider.js      # Shares the logged-in user with every page
├── database/
│   ├── schema.sql           # Tables, security rules, checkout function
│   ├── seed.sql             # Sample products
│   └── full_database.sql    # Schema and sample data in one file
├── .env.example             # Template for environment variables
└── package.json
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) 18.17 or later
- [Git](https://git-scm.com)
- A free [Supabase](https://supabase.com) account

### 1. Clone the repository

```bash
git clone https://github.com/YOUR-USERNAME/simple-shop.git
cd simple-shop
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up the database

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and create a **New query**.
3. Paste the contents of `database/full_database.sql` and click **Run**.
4. Open **Table Editor** and confirm that 5 tables exist and `products` has 8 rows.
5. Go to **Authentication** > **Sign In / Providers** > **Email**, turn **Confirm email** off and save. This lets new users log in immediately.

### 4. Configure environment variables

Copy the template:

```bash
# macOS / Linux
cp .env.example .env.local

# Windows (Command Prompt)
copy .env.example .env.local
```

Open `.env.local` and add your Supabase values (see [Environment Variables](#environment-variables)).

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Create an admin account

1. Sign up through the app.
2. In the Supabase **SQL Editor**, run the following with your own email:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'your-email@example.com');
```

3. Refresh the app. An **Admin** link appears in the navigation bar.

### Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |

---

## Environment Variables

Create a `.env.local` file in the project root:

| Variable | Description | Where to find it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your project URL, for example `https://abcd1234.supabase.co` (no path after `.supabase.co`) | Supabase > Project Settings > API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public key: the **publishable** key (`sb_publishable_...`) or the legacy **anon** key | Supabase > Project Settings > API Keys |

> **Warning:** Never use the `secret` or `service_role` key in this project. Variables that start with `NEXT_PUBLIC_` are sent to the browser.

---

## Security

- **Row Level Security (RLS)** is enabled on every table. The database, not the frontend, decides who can read or change each row.
- Customers can read and change only their own cart and orders.
- Only administrators can create, edit or delete products, and change order status.
- There is no policy that allows a user to edit their own profile, so nobody can promote themselves to admin.
- Orders can be created only through the `place_order()` database function, which validates the user, address and stock.
- Passwords are handled and hashed by Supabase Auth and are never stored in the application tables.
- `.env.local` is listed in `.gitignore` and is not committed.

---

## Deployment

The app is deployed on [Vercel](https://vercel.com).

1. Push the project to a GitHub repository.
2. In Vercel, choose **Add New** > **Project** and import the repository.
3. Add the two environment variables from the section above.
4. Click **Deploy**.
5. In Supabase, go to **Authentication** > **URL Configuration** and set **Site URL** to your Vercel link.

Every push to the `main` branch redeploys the site automatically.

---

## Testing Checklist

- [ ] Sign up a new user, log out, log in again
- [ ] Products appear on the home page and search works
- [ ] Add to cart updates the cart badge
- [ ] Cart: increase, decrease and remove an item
- [ ] Place an order and see the confirmation page
- [ ] Order appears in **My Orders** and stock decreases in the database
- [ ] Ordering more than the available stock shows an error and saves nothing
- [ ] Admin can add, edit and delete a product and change an order status
- [ ] A second user cannot see the first user's orders
- [ ] All of the above also pass on the live Vercel link

---

## Future Improvements

- Online payments (card or wallet)
- Product categories and filters
- Product image upload with Supabase Storage
- Order cancellation that returns stock
- Email notifications for order updates
- Product reviews and ratings

---

## Author

**YOUR NAME**
University: YOUR UNIVERSITY
GitHub: [@YOUR-USERNAME](https://github.com/YOUR-USERNAME)

This project was built for educational purposes.
