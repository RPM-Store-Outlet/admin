# RPM Sports Outlet — Admin panel

The shop owner's panel: orders, products, stock, categories, customers and shop settings.
Next.js 14 (App Router) in JavaScript, Tailwind CSS. It talks to the backend API — it has no database of its own.

## Run it

The backend must be running first.

```bash
# terminal 1
cd backend
npm run dev        # API on http://localhost:4000

# terminal 2
cd admin
npm install        # first time only
npm run dev        # admin on http://localhost:3002
```

Open http://localhost:3002 and log in with an admin account (mobile number + password).
Only accounts with the `admin` role can log in. To make someone an admin:
in the panel, **Customers → open the person → Make admin**, or from the backend folder:

```bash
npm run create-admin -- --phone 98XXXXXXXX
```

## What's inside

| Page | What you can do |
|---|---|
| Dashboard | Orders needing action, today's sales, last 7 days chart, low stock, recent orders |
| Orders | Filter by status / payment, search; open an order to confirm → pack → out for delivery → delivered, cancel (restocks), change payment status, call / WhatsApp the customer, private notes |
| Products | Search & filter, quick stock +/−, show/hide on website, add / edit / delete (products that were ordered get hidden instead of deleted) |
| Categories | Add, edit, hide, reorder, delete empty ones |
| Customers | List with order count and total spent; block / unblock, make or remove admin, **reset a forgotten password** (then send it on WhatsApp) |
| Settings | Shop name, contact, WhatsApp, delivery charge & free-delivery limit, COD / UPI on-off, UPI ID |

## New-order alerts

While the panel is open it checks for new orders every 30 seconds. The **Orders** menu shows how many are waiting to be confirmed, the browser tab title shows the count, and a chime plays when a new one arrives (the browser may only allow sound after you've clicked somewhere on the page once).

## Passwords

- Your own password: menu → **🔑 Change password**.
- A customer forgot theirs: they tap *Forgot password?* on the website, which opens WhatsApp to the shop. Check it's really them, then **Customers → open them → Reset password → Send on WhatsApp**.
- Admin forgot theirs: another admin can reset it the same way, or stop the backend and run `npm run create-admin -- --phone 98XXXXXXXX --password NEW_PASSWORD` in the backend folder.

## Settings (optional)

Create `admin/.env.local` only if the backend or website run somewhere else:

```
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_STORE_URL=http://localhost:3000
```

## Going live

`npm run build` then `npm start` (port 3002), or deploy the folder to Vercel with the two variables above set to the live addresses.
Add the admin's live address to `CORS_ORIGINS` in the backend `.env`.
