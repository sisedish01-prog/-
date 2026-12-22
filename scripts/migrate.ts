import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { isMySqlConfigured } from '../server/db/mysql.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function run(): Promise<void> {
  if (!isMySqlConfigured()) {
    console.error('Missing MySQL environment variables. Set MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD.');
    process.exit(1);
  }

  // Dedicated connection with multipleStatements ONLY for executing trusted local SQL migration files.
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST!.trim(),
    port: Number(process.env.MYSQL_PORT || 3306),
    database: process.env.MYSQL_DATABASE!.trim(),
    user: process.env.MYSQL_USER!.trim(),
    password: process.env.MYSQL_PASSWORD ?? '',
    charset: 'utf8mb4',
    multipleStatements: true,
  });

  try {
    const schemaPath = path.join(ROOT, 'database', 'maraki_gebeya_schema.sql');
    console.log('Applying base schema:', schemaPath);
    await conn.query(fs.readFileSync(schemaPath, 'utf-8'));

    const migrationsDir = path.join(ROOT, 'database', 'migrations');
    if (fs.existsSync(migrationsDir)) {
      const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
      for (const file of files) {
        const fullPath = path.join(migrationsDir, file);
        console.log('Applying migration:', file);
        await conn.query(fs.readFileSync(fullPath, 'utf-8'));
      }
    }
    console.log('Migrations completed successfully.');
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
