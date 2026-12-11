# JESA Estates: property portal for Kanyakumari district

This is a property portal for buying, renting and leasing homes, plots and commercial space. It covers Kanyakumari district only.

Its layout and features follow the large Indian property portals. All branding is JESA's own.

It is completely separate from the PropertyOS web app. It has its own server, its own database and its own admin.

## Run locally

```bash
npm install
npm run dev
```

| What | URL |
|---|---|
| Website | http://localhost:5180 |
| Admin panel | http://localhost:5180/admin (password: `admin123`) |
| API | http://localhost:4100/api |

To change the admin password, set the `ADMIN_PASSWORD` environment variable before you start the server.

## Other commands

- `npm run seed`: resets the database to the demo data. This is 94 listings: 92 live and 2 waiting for approval, plus sample enquiries.
- `npm run build`, then `npm start`: runs the production build. The site and API are both served from http://localhost:4100.

## Deploy on Vercel

The website and its API both run on Vercel. The API is an Express app at `api/index.js`, and `vercel.json` routes `/api/*` to it.

Set these in Vercel → Project → Settings → Environment Variables:

| Variable | What it is |
|---|---|
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | The online database (Turso, free plan). **Without these, data is temporary:** every change is lost when Vercel restarts the function. |
| `BLOB_READ_WRITE_TOKEN` | Photo storage. Vercel adds it automatically when you create a Blob store under Storage and connect it to this project. |
| `ADMIN_PASSWORD` | Admin login password. |

When the database is empty, the demo listings are loaded automatically on the first request. When you run the site locally without the Turso variables, it uses `data/website.db`.

## Pages

| URL | Page |
|---|---|
| `/` | Home: search with Buy / Rent / Commercial / Plots / New Projects tabs, featured and owner listings, top towns, budgets |
| `/buy`, `/rent`, `/lease`, `/commercial`, `/plots`, `/projects`, `/properties` | Search results with a filter sidebar: budget, type, BHK, town and locality, posted by, possession, furnishing, area, verified |
| `/property/:ref` | Property details: gallery, key facts, amenities, price insights against the town average, map, contact form, similar listings |
| `/post-property` | Post Property FREE: a 3-step form for owners, agents and builders |
| `/shortlist` | Shortlisted properties, saved in the browser |
| `/about`, `/contact` | About and contact pages |

## How enquiries and owner posts work

- **Contact Owner / Get Phone No.:**
  - The visitor leaves their name and phone number, and it is saved as an enquiry.
  - The phone number is then revealed. For owner listings this is the owner's own number. For all other listings it is the JESA number.
- **Post Property:**
  - A new submission is saved with the status **Pending** and does not appear on the site yet.
  - In Admin → Listings, pending posts are shown at the top. Click **Approve**, or open the post and use **Save & approve**.

## Branding

All colours are CSS variables at the top of `src/styles.css`. The main colour is `--brand`. Change that one value to re-colour the site.

## Stack

- **Frontend:** React 18 + Vite, React Router, Manrope font, lucide icons.
- **Backend:** Node.js + Express.
- **Database:** SQLite (Node's built-in `node:sqlite`), stored in a single file at `data/website.db`.
- **Uploads:** photos are saved to `uploads/`.

## Folders

```
server/   index.js (API), db.js (schema), seed.js (demo data and default content)
src/      pages/ (Home, Listings, Property, InfoPages), components/, admin/, lib.js
public/   images/ (demo photos), favicon
```

## What the admin can do

- **Overview:**
  - Live counts of listings and enquiries.
  - Posts waiting for approval.
  - The latest enquiries.
- **Enquiries:** every form on the site lands here, including Contact Owner, Get Phone, Site Visit and Callback. You can:
  - Update an enquiry's status and add notes.
  - Call or WhatsApp the person.
  - Delete the enquiry.
- **Listings:**
  - Add, edit, approve or delete listings, and upload photos.
  - Set amenities, the poster's details, Verified and Featured, and the status (Pending, Available, Under Offer, Sold, Rented).
- **Website Content:** edit the hero text, phone, WhatsApp, email, address, hours and testimonials.

## Before go-live

- The phone number, WhatsApp number, email and address are **placeholders**. Change them under Admin → Website Content.
- The demo listings and owner names are made up. Delete them, or run the seed with real data.
- The demo photos come from Unsplash, which allows free use. Replace them with real property photos.
- Change the admin password with `ADMIN_PASSWORD`.
