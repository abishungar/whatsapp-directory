# Jewish WhatsApp Group Directory

A small website that lists WhatsApp community group links, searchable and
filterable by category, with a public comment box on the homepage and a
password-protected `/admin` panel to manage everything.

## What you get

- **Homepage (`/`)** — search bar + category filter, a card for each group
  with a "Join group" button that opens the WhatsApp link, and a comment
  form at the bottom.
- **Admin panel (`/admin`)**, protected by login:
  - Add / edit / delete group links (name, link, category)
  - Add / delete categories, and filter is driven by whatever categories exist
  - View all comments submitted from the homepage, and delete any of them
  - Change the admin username and/or password
- **Default admin login:** username `MayR`, password `Aron` — change this
  immediately after your first deploy (instructions below).

## Important: how the data is stored

This project stores everything (links, categories, comments, and the admin
login) in a single file: `data/db.json`. That keeps the project simple and
easy to edit by hand if you ever want to. The tradeoff: on Render's **free**
plan, that file resets whenever the service redeploys or restarts, because
free services don't have a persistent disk.

If you want your data to truly persist long-term, you have two options once
you're comfortable with the basics:
1. Upgrade the Render service to a paid instance type and attach a persistent
   disk (there's a commented-out section in `render.yaml` ready for this).
2. Swap `db.json` for a real database (e.g. Render's managed PostgreSQL).
   Ask me and I can build that version too.

For getting started, testing things out, and even moderate real use, the
JSON file is perfectly fine — just know that a redeploy on the free tier
means starting fresh unless you've attached a disk.

## 1. Run it locally first (optional but recommended)

You'll need [Node.js](https://nodejs.org) 18+ installed.

```bash
cd whatsapp-directory
npm install
npm start
```

Then open **http://localhost:3000** in your browser. Go to
**http://localhost:3000/admin** and log in with `MayR` / `Aron`.

## 2. Push the code to GitHub

1. Create a new repository on GitHub (e.g. `whatsapp-directory`), empty, no
   README/license (you already have those).
2. From inside this project folder:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## 3. Deploy on Render

1. Go to [render.com](https://render.com) and sign in (you can sign in with
   your GitHub account).
2. Click **New +** → **Web Service**.
3. Connect the GitHub repository you just pushed.
4. Render should auto-detect the settings from `render.yaml`, but if asked:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free (to start)
5. Click **Create Web Service**. Render will build and deploy — this takes
   a couple of minutes the first time.
6. Once it's live, Render gives you a URL like
   `https://whatsapp-group-directory.onrender.com`. That's your site.
   Note: on the free plan the service "spins down" after inactivity and
   takes ~30–60 seconds to wake back up on the next visit — that's normal.

Any time you push new commits to the `main` branch on GitHub, Render will
automatically redeploy the site.

## 4. Log in to the admin panel and change your password

1. Visit `https://YOUR-RENDER-URL.onrender.com/admin`.
2. Log in with username `MayR` and password `Aron`.
3. Scroll to **"Change admin login"**, enter your current password, and set
   a new username and/or password. Do this right away since the default
   credentials are public in this codebase.

## 5. Add your categories and links

Still in `/admin`:
- Under **Categories**, add whatever group types you want (e.g. "Torah
  Study", "Singles", "Parents", "Community Events"). A few examples are
  pre-loaded — delete the ones you don't want (you can only delete a
  category once no links use it).
- Under **Add a group link**, add each WhatsApp group's display name,
  its `https://chat.whatsapp.com/...` invite link, and pick its category.

Visitors to your homepage can now search, filter by category, and leave
comments — which you'll see (and can delete) at the bottom of `/admin`.

## Project structure

```
whatsapp-directory/
├── server.js          # Express app & all routes
├── db.js              # Reads/writes data/db.json
├── data/db.json        # All stored data (links, groups, comments, admin login)
├── views/
│   ├── home.ejs        # Public homepage
│   ├── login.ejs       # Admin login page
│   └── admin.ejs       # Admin dashboard
├── public/style.css    # Site styling
├── render.yaml         # Render deployment config
└── package.json
```

## Security notes

- Passwords are hashed with bcrypt — never stored as plain text.
- Sessions expire after 8 hours of inactivity by default (edit the
  `maxAge` value in `server.js` to change this).
- Change the default admin credentials before sharing your site's URL
  publicly.
- `SESSION_SECRET` is auto-generated by Render via `render.yaml`. If you
  ever run this somewhere else, set your own `SESSION_SECRET` environment
  variable to a long random string.
