import { db, initDatabase } from '../database/index.js';

function usage() {
  console.log('Usage: npm run make-admin -- <email>');
}

async function main() {
  const email = process.argv[2];
  if (!email) {
    usage();
    process.exit(1);
  }

  await initDatabase();

  const user = db.prepare('SELECT id, email, is_admin FROM users WHERE email = ?').get(email) as
    | { id: string; email: string; is_admin: number }
    | undefined;

  if (!user) {
    console.error(`User not found for email: ${email}`);
    process.exit(1);
  }

  if (user.is_admin) {
    console.log(`Already admin: ${email}`);
    return;
  }

  db.prepare('UPDATE users SET is_admin = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(user.id);
  console.log(`Promoted to admin: ${email}`);
}

main()
  .catch((err) => {
    console.error('Failed to promote user to admin:', err);
    process.exit(1);
  })
  .finally(() => {
    try {
      db.close();
    } catch {
      // ignore
    }
  });

