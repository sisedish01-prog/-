import 'dotenv/config';
import { ETHIOPIA_LOCATIONS, MARKET_CATEGORIES, PLATFORM_PLANS } from '../src/data/seed.ts';
import { closeMySqlPool, isMySqlConfigured, withTransaction } from '../server/db/mysql.ts';

async function run(): Promise<void> {
  if (!isMySqlConfigured()) {
    console.error('Missing MySQL environment variables. Set MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD.');
    process.exit(1);
  }

  await withTransaction(async (conn) => {
    // 1. Seed Ethiopian locations idempotently
    for (const loc of ETHIOPIA_LOCATIONS) {
      await conn.execute(
        `INSERT INTO locations (level, name_am, name_en, slug, is_active)
         VALUES ('sub_city', ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE name_am = VALUES(name_am), name_en = VALUES(name_en), is_active = 1`,
        [loc.labelAm, loc.labelEn, loc.id]
      );
    }

    // 2. Seed categories and all 47 subcategories idempotently
    let order = 1;
    for (const cat of MARKET_CATEGORIES) {
      await conn.execute(
        `INSERT INTO categories (parent_id, listing_type, slug, name_am, name_en, sort_order, is_active)
         VALUES (NULL, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE name_am = VALUES(name_am), name_en = VALUES(name_en), sort_order = VALUES(sort_order)`,
        [cat.listingType, cat.id, cat.labelKey, cat.listingType.toUpperCase(), order++]
      );
      const [rows] = await conn.execute('SELECT id FROM categories WHERE slug = ? LIMIT 1', [cat.id]);
      const parentId = (rows as { id: number }[])[0]?.id;
      if (!parentId) continue;

      let subOrder = 1;
      for (const sub of cat.subcategories) {
        await conn.execute(
          `INSERT INTO categories (parent_id, listing_type, slug, name_am, name_en, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1)
           ON DUPLICATE KEY UPDATE parent_id = VALUES(parent_id), name_am = VALUES(name_am), name_en = VALUES(name_en), sort_order = VALUES(sort_order)`,
          [parentId, cat.listingType, sub.id, sub.labelAm, sub.labelEn, subOrder++]
        );
      }
    }

    // 3. Seed subscription plans idempotently
    for (const plan of PLATFORM_PLANS) {
      const limitMatch = plan.listingLimit.match(/\d+/);
      const numericLimit = plan.listingLimit.toLowerCase().includes('unlimited')
        ? 999999
        : limitMatch ? Number(limitMatch[0]) : 5;
      await conn.execute(
        `INSERT INTO plans (slug, name_en, name_am, price_etb, listing_limit, boost_credits, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE name_en = VALUES(name_en), name_am = VALUES(name_am), price_etb = VALUES(price_etb), listing_limit = VALUES(listing_limit), boost_credits = VALUES(boost_credits)`,
        [plan.id, plan.nameEn, plan.nameAm, plan.priceEtb, numericLimit, plan.boostCredits]
      );
    }

    // 4. Default platform settings
    const settings: [string, string][] = [
      ['default_language', 'am'],
      ['commission_percent', '0'],
      ['physical_books_only', 'true'],
      ['manual_payment_review_required', 'true'],
    ];
    for (const [key, val] of settings) {
      await conn.execute(
        `INSERT INTO app_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, val]
      );
    }
  });

  console.log(
    `Seeded ${ETHIOPIA_LOCATIONS.length} locations, ${MARKET_CATEGORIES.length} categories, ` +
      `${MARKET_CATEGORIES.reduce((s, c) => s + c.subcategories.length, 0)} subcategories, and ${PLATFORM_PLANS.length} plans.`
  );
  await closeMySqlPool();
}

run().catch(async (err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  await closeMySqlPool();
  process.exit(1);
});
