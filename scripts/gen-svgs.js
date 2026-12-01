const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'public', 'images', 'equipment');
fs.mkdirSync(dir, { recursive: true });

const items = [
  ['monoblock-chairs.svg', 'Monoblock Chairs', '#D95D39', 'Chairs & Seating'],
  ['folding-table.svg', 'Folding Banquet Table', '#2C4A3E', 'Tables & Setup'],
  ['party-tent.svg', '10x20ft Party Tent', '#D95D39', 'Tents & Canopies'],
  ['canopy.svg', 'Pop-Up Canopy', '#B84726', 'Weather Shelter'],
  ['videoke.svg', 'Videoke System', '#2C4A3E', 'Audio & Entertainment'],
  ['sound-system.svg', 'PA Sound System', '#D95D39', 'Pro Audio Gear'],
  ['cooking-pot.svg', 'Jumbo Kaldero Pot', '#B84726', 'Fiesta Cooking'],
  ['gas-stove.svg', 'Double Gas Stove', '#2C4A3E', 'Outdoor Kitchen'],
  ['chafing-dish.svg', 'Chafing Dish Set', '#D95D39', 'Buffet Service'],
  ['backdrop-arch.svg', 'Backdrop Arch Frame', '#B84726', 'Event Styling'],
  ['misting-fan.svg', 'Misting Stand Fan', '#2C4A3E', 'Guest Comfort'],
  ['fairy-lights.svg', 'Warm Fairy Lights', '#D95D39', 'Ambient Lighting'],
  ['default-equipment.svg', 'Handaan Equipment', '#D95D39', 'Community Rental'],
];

const escapeXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

for (const [file, label, color, sub] of items) {
  const safeLabel = escapeXml(label);
  const safeSub = escapeXml(sub);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FAF6F0"/>
      <stop offset="100%" stop-color="#F6E2D6"/>
    </linearGradient>
  </defs>
  <rect width="640" height="380" fill="url(#g)"/>
  <rect x="24" y="24" width="592" height="332" rx="22" fill="#FFFFFF" stroke="#EADFD4" stroke-width="2"/>
  <circle cx="320" cy="148" r="56" fill="${color}" fill-opacity="0.13"/>
  <circle cx="320" cy="148" r="32" fill="${color}" fill-opacity="0.22"/>
  <path d="M306 148h28M320 134v28" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
  <text x="320" y="250" font-family="Segoe UI, Arial, sans-serif" font-size="25" font-weight="700" fill="#22252A" text-anchor="middle">${safeLabel}</text>
  <text x="320" y="284" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="600" fill="${color}" text-anchor="middle">${safeSub}</text>
  <text x="320" y="318" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#646B75" text-anchor="middle">Handaan Hub • Tanauan City, Batangas</text>
</svg>`;
  fs.writeFileSync(path.join(dir, file), svg, 'utf8');
}
console.log(`Generated ${items.length} SVG assets.`);
