const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, 'data', 'db.json');

function readDB() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// Make sure the admin password is hashed. On very first run, db.json ships
// with passwordHash = null and a plaintext default is hashed in automatically.
function ensureAdminInitialized() {
  const data = readDB();
  if (!data.admin.passwordHash) {
    const defaultPassword = 'Aron';
    data.admin.passwordHash = bcrypt.hashSync(defaultPassword, 10);
    writeDB(data);
    console.log('Initialized default admin password (username: MayR).');
  }
}

function nextId(items) {
  return items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1;
}

module.exports = {
  readDB,
  writeDB,
  ensureAdminInitialized,
  nextId,
};
