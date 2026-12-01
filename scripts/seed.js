const fs = require('fs');
const path = require('path');
const { query, getPool } = require('../config/db');

async function run() {
  try {
    console.log('Connecting to Supabase PostgreSQL...');
    const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
    const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    console.log('Applying database/schema.sql...');
    await query(schemaSql);
    console.log('Schema applied successfully.');

    console.log('Applying database/seed.sql...');
    await query(seedSql);
    console.log('Seed data applied successfully.');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await getPool().end().catch(() => {});
  }
}

run();
