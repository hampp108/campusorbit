import fs from 'node:fs';
import { hashPassword } from '../server/seed.ts';

const dbPath = '.data/campusorbit_db.json';
const backupPath = '.data/campusorbit_db.before-password-update.json';

const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

const demoUsers = db.users.filter((user: any) =>
  /^DEMO\d{3}$/.test(user.profile.usn)
);

if (demoUsers.length !== 37) {
  throw new Error(`Expected 37 demo accounts, found ${demoUsers.length}. No changes made.`);
}

if (!fs.existsSync(backupPath)) {
  fs.copyFileSync(dbPath, backupPath);
}

for (const user of demoUsers) {
  const { salt, hash } = hashPassword('campus123');
  user.passwordSalt = salt;
  user.passwordHash = hash;
}

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

console.log('Updated password hashes for:', demoUsers.length, 'demo accounts');
console.log('All student profiles and workspaces were preserved.');
console.log('New demo password: campus123');
console.log('Database backup:', backupPath);
