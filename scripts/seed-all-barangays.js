const { query, getPool } = require('../config/db');
const { TANAUAN_BARANGAYS } = require('../config/tanauanBarangays');

const LENDERS = [
  '33333333-3333-4333-8333-333333333331', // Reyes Family Party Rentals
  '33333333-3333-4333-8333-333333333332', // Liza Barangay Events & Gear
  '33333333-3333-4333-8333-333333333333', // Mendoza Catering & Gear
];

const TEMPLATES = [
  {
    category_id: 1,
    name: 'White Monoblock Chairs Set',
    desc: 'Clean, heavy-duty stackable white monoblock chairs sanitized before release. Great for birthdays, fiestas, and barangay gatherings.',
    price: 15,
    qty: 80,
    image: '/images/equipment/monoblock-chairs.jpg',
  },
  {
    category_id: 1,
    name: '6-Foot Folding Banquet Table',
    desc: 'Sturdy rectangular HDPE folding table that seats 6 to 8 guests comfortably for indoor or outdoor handaan.',
    price: 120,
    qty: 18,
    image: '/images/equipment/folding-table.jpg',
  },
  {
    category_id: 2,
    name: '10x20ft Waterproof Party Tent',
    desc: 'Heavy-duty tarpaulin party tent with galvanized steel frame and anchor weights for sunny or rainy celebrations.',
    price: 850,
    qty: 5,
    image: '/images/equipment/party-tent.jpg',
  },
  {
    category_id: 2,
    name: '3x3m Retractable Pop-Up Canopy',
    desc: 'Quick-setup folding canopy tent ideal for backyard parties, food stalls, and registration tables.',
    price: 450,
    qty: 6,
    image: '/images/equipment/canopy.jpg',
  },
  {
    category_id: 3,
    name: 'Videoke Machine with Dual Wireless Mics',
    desc: 'Updated OPM & English song library with 32-inch screen, clear bass speaker, and 2 wireless microphones.',
    price: 900,
    qty: 3,
    image: '/images/equipment/videoke.jpg',
  },
  {
    category_id: 3,
    name: 'Active PA Sound System Pair (15-Inch)',
    desc: 'Two powered 15-inch speakers on tripod stands with mixer and microphone for weddings, programs, and fiestas.',
    price: 1450,
    qty: 2,
    image: '/images/equipment/sound-system.jpg',
  },
  {
    category_id: 4,
    name: 'Jumbo 50L Aluminum Kaldero Pot',
    desc: 'Thick-gauge 50-liter aluminum cooking pot with lid for fiesta caldereta, menudo, and pancit.',
    price: 220,
    qty: 8,
    image: '/images/equipment/cooking-pot.jpg',
  },
  {
    category_id: 4,
    name: 'Double-Burner High-Pressure Gas Stove',
    desc: 'Heavy-duty cast iron outdoor cooking burner frame with regulator hose (LPG tank not included).',
    price: 300,
    qty: 4,
    image: '/images/equipment/gas-stove.jpg',
  },
  {
    category_id: 4,
    name: 'Stainless Buffet Chafing Dish Set (8L)',
    desc: 'Polished stainless steel roll-top chafing dish with dual fuel holders for catering and family buffets.',
    price: 180,
    qty: 14,
    image: '/images/equipment/chafing-dish.jpg',
  },
  {
    category_id: 5,
    name: 'Gold Arch & Chiffon Backdrop Frame (8x8ft)',
    desc: 'Adjustable gold metal arch stand with white and terracotta drapes for birthdays, debuts, and weddings.',
    price: 550,
    qty: 3,
    image: '/images/equipment/backdrop-arch.jpg',
  },
  {
    category_id: 5,
    name: 'Warm LED Festoon Fairy Lights (50m)',
    desc: 'Weatherproof warm-white outdoor string lights for cozy evening garden and street celebrations.',
    price: 250,
    qty: 6,
    image: '/images/equipment/fairy-lights.jpg',
  },
  {
    category_id: 5,
    name: 'LED Marquee Letter & Balloon Pillar Set',
    desc: 'Illuminated marquee letter stands with matching balloon pillar columns for birthday and anniversary setups.',
    price: 480,
    qty: 3,
    image: '/images/equipment/led-marquee.jpg',
  },
  {
    category_id: 6,
    name: 'Industrial 26-Inch Misting Stand Fan',
    desc: 'High-velocity misting stand fan with wheeled water tank to keep guests cool during afternoon events.',
    price: 400,
    qty: 5,
    image: '/images/equipment/misting-fan.jpg',
  },
  {
    category_id: 1,
    name: 'Gold Tiffany Chairs with White Cushion',
    desc: 'Elegant gold Tiffany event chairs with white seat cushions for weddings, debuts, and baptismal receptions.',
    price: 65,
    qty: 50,
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Imported_Chiavari_Chair.jpg?width=800',
  },
  {
    category_id: 4,
    name: 'Giant Fiesta Kawali (36-Inch Wok)',
    desc: 'Extra-large heavy-duty kawali wok for bulk fiesta lomi, pansit, and outdoor catering.',
    price: 280,
    qty: 4,
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Wok_Cooking.jpg?width=800',
  },
  {
    category_id: 6,
    name: 'Portable 3500W Backup Power Generator',
    desc: 'Reliable gasoline generator for outdoor evening celebrations, sound systems, and emergency power.',
    price: 1200,
    qty: 2,
    image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Portable_electrical_generator_angle.jpg?width=800',
  },
];

const CATEGORY_DEFAULT_IMAGE = {
  1: '/images/equipment/monoblock-chairs.jpg',
  2: '/images/equipment/party-tent.jpg',
  3: '/images/equipment/videoke.jpg',
  4: '/images/equipment/cooking-pot.jpg',
  5: '/images/equipment/backdrop-arch.jpg',
  6: '/images/equipment/misting-fan.jpg',
};

async function run() {
  try {
    // 1. Ensure every existing listing has a real photo (replace NULL or .svg fallbacks)
    const { rows: existing } = await query('SELECT id, category_id, image_url, barangay FROM equipment');
    let fixedImages = 0;
    for (const row of existing) {
      if (!row.image_url || row.image_url.endsWith('.svg')) {
        const img = CATEGORY_DEFAULT_IMAGE[row.category_id] || '/images/equipment/party-tent.jpg';
        await query('UPDATE equipment SET image_url = $1 WHERE id = $2', [img, row.id]);
        fixedImages++;
      }
    }

    // 2. Check which of the 48 Tanauan City barangays already have at least one listing
    const covered = new Set(existing.map((r) => String(r.barangay || '').toLowerCase()));
    let inserted = 0;

    for (let i = 0; i < TANAUAN_BARANGAYS.length; i++) {
      const brgy = TANAUAN_BARANGAYS[i];
      const fullAddress = `Brgy. ${brgy}, Tanauan City, Batangas`;
      const alreadyHas = [...covered].some((addr) => addr.includes(brgy.toLowerCase()));
      if (alreadyHas) continue;

      const tpl = TEMPLATES[i % TEMPLATES.length];
      const lenderId = LENDERS[i % LENDERS.length];
      const eqName = `${tpl.name} (${brgy})`;

      await query(
        `INSERT INTO equipment (
           lender_id, category_id, equipment_name, description,
           rental_price, price_unit, available_quantity, barangay, image_url, listing_status
         )
         VALUES ($1, $2, $3, $4, $5, 'per day', $6, $7, $8, 'approved')`,
        [lenderId, tpl.category_id, eqName, tpl.desc, tpl.price, tpl.qty, fullAddress, tpl.image]
      );
      inserted++;
    }

    const { rows: finalCount } = await query('SELECT COUNT(*)::int AS total, COUNT(DISTINCT barangay)::int AS barangays FROM equipment');
    console.log(`Fixed SVG/empty images: ${fixedImages}`);
    console.log(`Inserted new barangay listings: ${inserted}`);
    console.log(`Total equipment in Supabase: ${finalCount[0].total} across ${finalCount[0].barangays} distinct barangays`);
  } catch (err) {
    console.error('Error seeding barangays:', err.message);
    process.exitCode = 1;
  } finally {
    await getPool().end().catch(() => {});
  }
}

run();
