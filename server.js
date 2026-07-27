const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const { readDB, writeDB, ensureAdminInitialized, nextId } = require('./db');

ensureAdminInitialized();

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'change-this-secret-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  })
);

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.redirect('/admin/login');
}

// ---------- PUBLIC HOME PAGE ----------

app.get('/', (req, res) => {
  const db = readDB();
  const { q = '', group = '' } = req.query;

  let links = db.links;

  if (group) {
    links = links.filter((l) => l.group === group);
  }
  if (q) {
    const term = q.toLowerCase();
    links = links.filter(
      (l) =>
        l.name.toLowerCase().includes(term) ||
        l.group.toLowerCase().includes(term)
    );
  }

  res.render('home', {
    links,
    groups: db.groups,
    q,
    selectedGroup: group,
    submitted: req.query.submitted === '1',
  });
});

app.post('/comments', (req, res) => {
  const db = readDB();
  const name = (req.body.name || '').trim() || 'Anonymous';
  const message = (req.body.message || '').trim();

  if (!message) {
    return res.redirect('/');
  }

  db.comments.push({
    id: nextId(db.comments),
    name,
    message,
    createdAt: new Date().toISOString(),
  });
  writeDB(db);

  res.redirect('/?submitted=1');
});

// ---------- ADMIN AUTH ----------

app.get('/admin/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/admin/login', (req, res) => {
  const db = readDB();
  const { username, password } = req.body;

  const validUser = username === db.admin.username;
  const validPass = validUser && bcrypt.compareSync(password || '', db.admin.passwordHash);

  if (validUser && validPass) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }

  res.render('login', { error: 'Invalid username or password.' });
});

app.post('/admin/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// ---------- ADMIN DASHBOARD ----------

app.get('/admin', requireAdmin, (req, res) => {
  const db = readDB();
  res.render('admin', {
    links: db.links,
    groups: db.groups,
    comments: [...db.comments].reverse(),
    adminUsername: db.admin.username,
    message: req.query.message || null,
    error: req.query.error || null,
  });
});

// -- Links management --

app.post('/admin/links', requireAdmin, (req, res) => {
  const db = readDB();
  const { name, link, group } = req.body;

  if (!name || !link || !group) {
    return res.redirect('/admin?error=' + encodeURIComponent('Name, link, and group are all required.'));
  }

  db.links.push({
    id: nextId(db.links),
    name: name.trim(),
    link: link.trim(),
    group,
  });
  writeDB(db);
  res.redirect('/admin?message=' + encodeURIComponent('Link added.'));
});

app.post('/admin/links/:id/delete', requireAdmin, (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  db.links = db.links.filter((l) => l.id !== id);
  writeDB(db);
  res.redirect('/admin?message=' + encodeURIComponent('Link deleted.'));
});

app.post('/admin/links/:id/edit', requireAdmin, (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  const { name, link, group } = req.body;
  const item = db.links.find((l) => l.id === id);
  if (item) {
    item.name = (name || item.name).trim();
    item.link = (link || item.link).trim();
    item.group = group || item.group;
    writeDB(db);
  }
  res.redirect('/admin?message=' + encodeURIComponent('Link updated.'));
});

// -- Groups management --

app.post('/admin/groups', requireAdmin, (req, res) => {
  const db = readDB();
  const name = (req.body.groupName || '').trim();

  if (!name) {
    return res.redirect('/admin?error=' + encodeURIComponent('Group name cannot be empty.'));
  }
  if (db.groups.includes(name)) {
    return res.redirect('/admin?error=' + encodeURIComponent('That group already exists.'));
  }

  db.groups.push(name);
  writeDB(db);
  res.redirect('/admin?message=' + encodeURIComponent('Group added.'));
});

app.post('/admin/groups/:name/delete', requireAdmin, (req, res) => {
  const db = readDB();
  const name = req.params.name;
  const inUse = db.links.some((l) => l.group === name);

  if (inUse) {
    return res.redirect(
      '/admin?error=' + encodeURIComponent('Cannot delete a group that still has links assigned to it.')
    );
  }

  db.groups = db.groups.filter((g) => g !== name);
  writeDB(db);
  res.redirect('/admin?message=' + encodeURIComponent('Group deleted.'));
});

// -- Comments management --

app.post('/admin/comments/:id/delete', requireAdmin, (req, res) => {
  const db = readDB();
  const id = parseInt(req.params.id, 10);
  db.comments = db.comments.filter((c) => c.id !== id);
  writeDB(db);
  res.redirect('/admin?message=' + encodeURIComponent('Comment deleted.'));
});

// -- Change username / password --

app.post('/admin/change-password', requireAdmin, (req, res) => {
  const db = readDB();
  const { currentPassword, newUsername, newPassword, confirmPassword } = req.body;

  const validCurrent = bcrypt.compareSync(currentPassword || '', db.admin.passwordHash);
  if (!validCurrent) {
    return res.redirect('/admin?error=' + encodeURIComponent('Current password is incorrect.'));
  }

  if (newPassword && newPassword !== confirmPassword) {
    return res.redirect('/admin?error=' + encodeURIComponent('New password and confirmation do not match.'));
  }

  if (newUsername && newUsername.trim()) {
    db.admin.username = newUsername.trim();
  }
  if (newPassword && newPassword.trim()) {
    db.admin.passwordHash = bcrypt.hashSync(newPassword.trim(), 10);
  }

  writeDB(db);
  res.redirect('/admin?message=' + encodeURIComponent('Admin credentials updated.'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
