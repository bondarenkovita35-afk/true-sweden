/*
  True Sweden — one-command setup (Investor-ready dev UX)
  Runs:
   1) npm install (if node_modules missing)
   2) docker compose up -d (if compose.yml exists)
   3) prisma generate
   4) prisma migrate deploy (fallback: migrate dev)
   5) create admin (if script exists)

  Windows-friendly: uses Node child_process.
*/

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: 'inherit', shell: true, ...opts });
    p.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} failed with code ${code}`));
    });
  });
}

(async () => {
  const root = process.cwd();

  console.log('\n✅ True Sweden setup started…\n');

  // 1) Install deps if needed
  if (!fs.existsSync(path.join(root, 'node_modules'))) {
    console.log('📦 Installing dependencies (npm install)…');
    await run('npm', ['install']);
  } else {
    console.log('📦 node_modules exists — skipping npm install.');
  }

  // 2) Start DB (optional)
  if (fs.existsSync(path.join(root, 'compose.yml'))) {
    console.log('\n🐳 Starting database with docker compose…');
    await run('docker', ['compose', 'up', '-d']);
  } else {
    console.log('\n🐳 compose.yml not found — skipping docker compose.');
  }

  // 3) Prisma generate
  console.log('\n🧬 Prisma generate…');
  await run('npx', ['prisma', 'generate']);

  // 4) Schema sync
  // For local/dev we prefer `db push` (non-interactive) to avoid prompts.
  console.log('\n🗄 Syncing database schema (prisma db push)…');
  await run('npx', ['prisma', 'db', 'push']);

  // 5) Create admin (optional)
  const adminScript = path.join(root, 'scripts', 'create-admin.cjs');
  if (fs.existsSync(adminScript)) {
    console.log('\n👤 Creating admin account…');
    await run('node', ['scripts/create-admin.cjs']);
  } else {
    console.log('\n👤 create-admin.cjs not found — skipping admin seed.');
  }

  console.log('\n🎉 Setup complete!\n');
  console.log('Next:');
  console.log('  npm run dev');
  console.log('  http://localhost:3000');
})();
