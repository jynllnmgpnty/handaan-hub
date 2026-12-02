-- ============================================================================
-- Handaan Hub - Sample Seed Data (Tanauan City, Batangas)
-- Default password for all demo accounts: Handaan2026!
-- ============================================================================

-- 1. Equipment Categories
INSERT INTO equipment_categories (id, category_name, description) VALUES
  (1, 'Chairs and Tables', 'Monoblock chairs, Tiffany chairs, folding tables, and banquet tables for guests.'),
  (2, 'Tents and Canopies', 'Event tents, foldable canopies, and weather shelters for outdoor handaan.'),
  (3, 'Sound Systems and Videoke', 'Videoke machines, PA speakers, microphones, and party audio gear.'),
  (4, 'Cooking Equipment', 'Large kaldero pots, heavy-duty gas stoves, kawa, and catering warmers.'),
  (5, 'Event Decorations', 'Balloon arches, backdrop frames, table linens, and ambient party lighting.'),
  (6, 'Other Equipment', 'Portable coolers, industrial fans, extension cords, and celebration essentials.')
ON CONFLICT (category_name) DO NOTHING;

SELECT setval('equipment_categories_id_seq', COALESCE((SELECT MAX(id) FROM equipment_categories), 1));

-- 2. Demo Users (Password: Handaan2026!)
INSERT INTO users (id, full_name, email, password_hash, phone, role, barangay, account_status) VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'Barangay Admin Cruz',
    'admin@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-100-0001',
    'admin',
    'Brgy. Poblacion, Tanauan City, Batangas',
    'active'
  ),
  (
    '22222222-2222-4222-8222-222222222221',
    'Maria Santos',
    'maria.host@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-200-0001',
    'host',
    'Brgy. Darasa, Tanauan City, Batangas',
    'active'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Juan Dela Cruz',
    'juan.host@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-200-0002',
    'host',
    'Brgy. Trapiche, Tanauan City, Batangas',
    'active'
  ),
  (
    '33333333-3333-4333-8333-333333333331',
    'Reyes Family Party Rentals',
    'reyes.rentals@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-300-0001',
    'lender',
    'Brgy. Sambat, Tanauan City, Batangas',
    'active'
  ),
  (
    '33333333-3333-4333-8333-333333333332',
    'Liza Barangay Events & Gear',
    'liza.party@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-300-0002',
    'lender',
    'Brgy. Ambulong, Tanauan City, Batangas',
    'active'
  )
ON CONFLICT (email) DO NOTHING;

-- 3. Sample Equipment Listings (12 realistic items in Tanauan City, Batangas)
INSERT INTO equipment (id, lender_id, category_id, equipment_name, description, rental_price, price_unit, available_quantity, barangay, image_url, listing_status) VALUES
  (
    '44444444-4444-4444-8444-444444444401',
    '33333333-3333-4333-8333-333333333331',
    1,
    'Heavy-Duty White Monoblock Chairs',
    'Clean, stackable white monoblock chairs ideal for birthdays, fiestas, and barangay assemblies. Sanitized before every release.',
    15.00,
    'per day',
    120,
    'Brgy. Sambat, Tanauan City, Batangas',
    '/images/equipment/monoblock-chairs.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '33333333-3333-4333-8333-333333333331',
    1,
    '6-Seater Folding Banquet Table',
    'Sturdy 6-foot rectangular folding table with wipe-clean HDPE top. Fits 6 to 8 guests comfortably.',
    120.00,
    'per day',
    25,
    'Brgy. Sambat, Tanauan City, Batangas',
    '/images/equipment/folding-table.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '33333333-3333-4333-8333-333333333331',
    2,
    '10x20ft Heavy-Duty Party Tent',
    'Waterproof tarpaulin party tent with galvanized steel frame. Includes side ropes and sandbag weights.',
    850.00,
    'per day',
    6,
    'Brgy. Darasa, Tanauan City, Batangas',
    '/images/equipment/party-tent.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444404',
    '33333333-3333-4333-8333-333333333332',
    2,
    '3x3m Pop-Up Retractable Canopy',
    'Quick-setup folding canopy tent great for small backyard handaan, food stalls, or registration booths.',
    450.00,
    'per day',
    8,
    'Brgy. Ambulong, Tanauan City, Batangas',
    '/images/equipment/canopy.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444405',
    '33333333-3333-4333-8333-333333333332',
    3,
    'Platinum Videoke Machine with 2 Wireless Mics',
    'Updated OPM & English songbook, 32-inch LED monitor, dual wireless microphones, and clear bass speaker.',
    900.00,
    'per day',
    4,
    'Brgy. Ambulong, Tanauan City, Batangas',
    '/images/equipment/videoke.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444406',
    '33333333-3333-4333-8333-333333333331',
    3,
    '15-Inch Active PA Sound System Pair',
    'Two 15-inch powered speakers with stands, 6-channel mixer, and wired mic for programs, weddings, and school events.',
    1500.00,
    'per day',
    3,
    'Brgy. Trapiche, Tanauan City, Batangas',
    '/images/equipment/sound-system.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444407',
    '33333333-3333-4333-8333-333333333331',
    4,
    'Jumbo Aluminum Kaldero (50L Cooking Pot)',
    'Thick-gauge 50-liter aluminum cooking pot with lid, ideal for fiesta menudo, caldereta, and pancit.',
    220.00,
    'per day',
    10,
    'Brgy. Sambat, Tanauan City, Batangas',
    '/images/equipment/cooking-pot.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444408',
    '33333333-3333-4333-8333-333333333332',
    4,
    'Double-Burner High-Pressure Gas Stove',
    'Heavy-duty cast iron outdoor burner frame with regulator hose (LPG tank not included).',
    300.00,
    'per day',
    5,
    'Brgy. Natatas, Tanauan City, Batangas',
    '/images/equipment/gas-stove.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444409',
    '33333333-3333-4333-8333-333333333332',
    4,
    'Stainless Steel Chafing Dish Set (8L)',
    'Roll-top rectangular buffet food warmer with two fuel holders and serving spoon.',
    180.00,
    'per day',
    16,
    'Brgy. Pagaspas, Tanauan City, Batangas',
    '/images/equipment/chafing-dish.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444410',
    '33333333-3333-4333-8333-333333333332',
    5,
    'Metal Arch & Curtain Backdrop Frame (8x8ft)',
    'Adjustable gold-finish backdrop stand with white and terracotta chiffon drapes for birthdays and debuts.',
    550.00,
    'per day',
    4,
    'Brgy. Talaga, Tanauan City, Batangas',
    '/images/equipment/backdrop-arch.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444411',
    '33333333-3333-4333-8333-333333333331',
    6,
    'Industrial Misting Stand Fan',
    'High-velocity 26-inch misting fan to keep guests cool during outdoor afternoon celebrations.',
    400.00,
    'per day',
    6,
    'Brgy. Banjo East, Tanauan City, Batangas',
    '/images/equipment/misting-fan.jpg',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444412',
    '33333333-3333-4333-8333-333333333332',
    5,
    'Warm String Fairy Lights (50m Set)',
    'Weatherproof warm-white LED festoon string lights for evening garden and street handaan.',
    250.00,
    'per day',
    7,
    'Brgy. Balele, Tanauan City, Batangas',
    '/images/equipment/fairy-lights.jpg',
    'pending'
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Sample Bookings
INSERT INTO bookings (
  id, host_id, equipment_id, lender_id, start_date, end_date, quantity,
  event_type, event_location, additional_instructions, rental_duration,
  daily_price, total_amount, booking_status
) VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    '22222222-2222-4222-8222-222222222221',
    '44444444-4444-4444-8444-444444444401',
    '33333333-3333-4333-8333-333333333331',
    CURRENT_DATE - INTERVAL '14 days',
    CURRENT_DATE - INTERVAL '13 days',
    40,
    'Birthday',
    'Purok 3, Brgy. Darasa, Tanauan City, Batangas',
    'Please deliver by 7:00 AM before catering arrives.',
    2,
    15.00,
    1200.00,
    'Completed'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '22222222-2222-4222-8222-222222222222',
    '44444444-4444-4444-8444-444444444405',
    '33333333-3333-4333-8333-333333333332',
    CURRENT_DATE + INTERVAL '3 days',
    CURRENT_DATE + INTERVAL '4 days',
    1,
    'Fiesta',
    'Sitio Centro, Brgy. Trapiche, Tanauan City, Batangas',
    'Need extra microphone batteries if available.',
    2,
    900.00,
    1800.00,
    'Confirmed'
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    '22222222-2222-4222-8222-222222222221',
    '44444444-4444-4444-8444-444444444403',
    '33333333-3333-4333-8333-333333333331',
    CURRENT_DATE + INTERVAL '10 days',
    CURRENT_DATE + INTERVAL '11 days',
    2,
    'Wedding Reception',
    'Brgy. Darasa Covered Court, Tanauan City',
    'Will coordinate setup with barangay tanod.',
    2,
    850.00,
    3400.00,
    'Pending'
  )
ON CONFLICT (id) DO NOTHING;

-- 5. Sample Payments
INSERT INTO payments (
  id, booking_id, payer_id, payment_method, reference_number,
  proof_of_payment_url, amount, payment_status, verified_by, verified_at
) VALUES
  (
    '66666666-6666-4666-8666-666666666601',
    '55555555-5555-4555-8555-555555555501',
    '22222222-2222-4222-8222-222222222221',
    'GCash',
    'GC-9823412091',
    NULL,
    1200.00,
    'Verified',
    '33333333-3333-4333-8333-333333333331',
    NOW() - INTERVAL '14 days'
  ),
  (
    '66666666-6666-4666-8666-666666666602',
    '55555555-5555-4555-8555-555555555502',
    '22222222-2222-4222-8222-222222222222',
    'Maya',
    'MY-4412098712',
    NULL,
    1800.00,
    'Pending Verification',
    NULL,
    NULL
  )
ON CONFLICT (booking_id) DO NOTHING;

-- 6. Sample Review
INSERT INTO reviews (id, booking_id, host_id, lender_id, equipment_id, rating, comment) VALUES
  (
    '77777777-7777-4777-8777-777777777701',
    '55555555-5555-4555-8555-555555555501',
    '22222222-2222-4222-8222-222222222221',
    '33333333-3333-4333-8333-333333333331',
    '44444444-4444-4444-8444-444444444401',
    5,
    'Chairs were super clean and delivered right on time! Very accommodating neighbor.'
  )
ON CONFLICT (booking_id) DO NOTHING;

-- 7. Sample Notifications
INSERT INTO notifications (user_id, title, message, is_read) VALUES
  (
    '33333333-3333-4333-8333-333333333331',
    'New Booking Request',
    'Maria Santos requested 2x 10x20ft Heavy-Duty Party Tent for Wedding Reception.',
    false
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Payment Submitted',
    'Your Maya payment reference MY-4412098712 for Platinum Videoke Machine is pending verification.',
    false
  );


-- ============================================================================
-- 8. Additional Tanauan City Demo Data
-- ============================================================================
INSERT INTO users (id, full_name, email, password_hash, phone, role, barangay, account_status) VALUES
  (
    '22222222-2222-4222-8222-222222222223',
    'Carlo Villanueva',
    'carlo.host@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-200-0003',
    'host',
    'Brgy. Boot, Tanauan City, Batangas',
    'active'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'Mendoza Catering & Gear',
    'mendoza.catering@handaanhub.ph',
    '$2b$10$kAwHKuKDulF3kWJlB6y6cO1SLx9Qmv9kQ2VhTKCFncoLG65/z4O5y',
    '0917-300-0003',
    'lender',
    'Brgy. Janopol Occidental, Tanauan City, Batangas',
    'active'
  )
ON CONFLICT (email) DO NOTHING;

INSERT INTO equipment (id, lender_id, category_id, equipment_name, description, rental_price, price_unit, available_quantity, barangay, image_url, listing_status) VALUES
  (
    '44444444-4444-4444-8444-444444444413',
    '33333333-3333-4333-8333-333333333333',
    1,
    'Gold Tiffany Chairs with Cushion',
    'Elegant gold resin Tiffany chairs with white seat cushions for weddings, debuts, and baptismal receptions.',
    65.00,
    'per day',
    60,
    'Brgy. Janopol Occidental, Tanauan City, Batangas',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Imported_Chiavari_Chair.jpg?width=800',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444414',
    '33333333-3333-4333-8333-333333333333',
    4,
    'Giant Fiesta Kawali (36-Inch Wok)',
    'Extra-large cast iron kawali for barangay fiesta lomi, pansit, and bulk frying.',
    280.00,
    'per day',
    4,
    'Brgy. Janopol Occidental, Tanauan City, Batangas',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Wok_Cooking.jpg?width=800',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444415',
    '33333333-3333-4333-8333-333333333331',
    6,
    'Portable 3500W Backup Generator',
    'Low-noise gasoline generator for outdoor evening events, videoke backup, and emergency power.',
    1200.00,
    'per day',
    2,
    'Brgy. Sambat, Tanauan City, Batangas',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Portable_electrical_generator_angle.jpg?width=800',
    'approved'
  ),
  (
    '44444444-4444-4444-8444-444444444416',
    '33333333-3333-4333-8333-333333333333',
    5,
    'LED Letter Stand & Balloon Pillar Set',
    'Illuminated marquee letters and 2 balloon pillar stands for birthdays and church anniversaries.',
    480.00,
    'per day',
    3,
    'Brgy. Boot, Tanauan City, Batangas',
    '/images/equipment/led-marquee.jpg',
    'pending'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO bookings (
  id, host_id, equipment_id, lender_id, start_date, end_date, quantity,
  event_type, event_location, additional_instructions, rental_duration,
  daily_price, total_amount, booking_status
) VALUES
  (
    '55555555-5555-4555-8555-555555555504',
    '22222222-2222-4222-8222-222222222223',
    '44444444-4444-4444-8444-444444444413',
    '33333333-3333-4333-8333-333333333333',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '1 day',
    30,
    'Wedding Reception',
    'Brgy. Boot Covered Court, Tanauan City, Batangas',
    'Please include white cushions.',
    2,
    65.00,
    3900.00,
    'Active Rental'
  ),
  (
    '55555555-5555-4555-8555-555555555505',
    '22222222-2222-4222-8222-222222222221',
    '44444444-4444-4444-8444-444444444406',
    '33333333-3333-4333-8333-333333333331',
    CURRENT_DATE + INTERVAL '5 days',
    CURRENT_DATE + INTERVAL '5 days',
    1,
    'School Activity',
    'Tanauan North Central School, Brgy. Poblacion',
    'Morning program setup by 6:30 AM.',
    1,
    1500.00,
    1500.00,
    'Awaiting Payment'
  ),
  (
    '55555555-5555-4555-8555-555555555506',
    '22222222-2222-4222-8222-222222222222',
    '44444444-4444-4444-8444-444444444409',
    '33333333-3333-4333-8333-333333333332',
    CURRENT_DATE - INTERVAL '7 days',
    CURRENT_DATE - INTERVAL '7 days',
    6,
    'Church Event',
    'Brgy. Trapiche Chapel, Tanauan City, Batangas',
    'Returned clean after fellowship lunch.',
    1,
    180.00,
    1080.00,
    'Completed'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (
  id, booking_id, payer_id, payment_method, reference_number,
  proof_of_payment_url, amount, payment_status, verified_by, verified_at
) VALUES
  (
    '66666666-6666-4666-8666-666666666603',
    '55555555-5555-4555-8555-555555555504',
    '22222222-2222-4222-8222-222222222223',
    'Bank Transfer',
    'BPI-8834120045',
    NULL,
    3900.00,
    'Verified',
    '33333333-3333-4333-8333-333333333333',
    NOW() - INTERVAL '1 day'
  ),
  (
    '66666666-6666-4666-8666-666666666604',
    '55555555-5555-4555-8555-555555555506',
    '22222222-2222-4222-8222-222222222222',
    'Cash',
    'CASH-TRAPICHE-01',
    NULL,
    1080.00,
    'Verified',
    '33333333-3333-4333-8333-333333333332',
    NOW() - INTERVAL '7 days'
  )
ON CONFLICT (booking_id) DO NOTHING;

INSERT INTO reviews (id, booking_id, host_id, lender_id, equipment_id, rating, comment) VALUES
  (
    '77777777-7777-4777-8777-777777777702',
    '55555555-5555-4555-8555-555555555506',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333332',
    '44444444-4444-4444-8444-444444444409',
    5,
    'Chafing dishes kept the food warm all afternoon. Smooth pickup in Brgy. Pagaspas!'
  )
ON CONFLICT (booking_id) DO NOTHING;

-- ============================================================================
-- ADDITIONAL SEED DATA (Completed Bookings, Payments, Reviews, Pending Listings & Reports)
-- ============================================================================
INSERT INTO equipment (
  id, lender_id, category_id, equipment_name, description, rental_price,
  price_unit, available_quantity, barangay, image_url, listing_status
) VALUES
  (
    '44444444-4444-4444-8444-444444444417',
    '33333333-3333-4333-8333-333333333331',
    1,
    'Round 10-Seater Banquet Table with White Cloth',
    'Heavy-duty 60-inch round banquet table with pressed white floor-length tablecloth for weddings and debuts.',
    250.00,
    'per day',
    15,
    'Brgy. Poblacion Barangay 1, Tanauan City, Batangas',
    '/images/equipment/folding-table.jpg',
    'pending'
  ),
  (
    '44444444-4444-4444-8444-444444444418',
    '33333333-3333-4333-8333-333333333332',
    2,
    '20x30ft Fiesta Covered Tent with Side Curtains',
    'Spacious white-and-blue fiesta tent with removable rain curtains and perimeter lighting hooks.',
    1600.00,
    'per day',
    3,
    'Brgy. Balele, Tanauan City, Batangas',
    '/images/equipment/party-tent.jpg',
    'pending'
  ),
  (
    '44444444-4444-4444-8444-444444444419',
    '33333333-3333-4333-8333-333333333333',
    3,
    'Dual 18-Inch Subwoofer & Karaoke Package',
    'Complete barangay fiesta sound package with twin subwoofers, wireless mics, and Bluetooth mixer.',
    2200.00,
    'per day',
    2,
    'Brgy. Bagumbayan, Tanauan City, Batangas',
    '/images/equipment/sound-system.jpg',
    'pending'
  ),
  (
    '44444444-4444-4444-8444-444444444420',
    '33333333-3333-4333-8333-333333333331',
    4,
    'Twin Heavy-Duty LPG Kalan with Regulator Set',
    'Two-burner cast-iron commercial fiesta stove set suitable for large kaldero and kawali cooking.',
    350.00,
    'per day',
    6,
    'Brgy. Pantay Matanda, Tanauan City, Batangas',
    '/images/equipment/gas-stove.jpg',
    'pending'
  ),
  (
    '44444444-4444-4444-8444-444444444421',
    '33333333-3333-4333-8333-333333333332',
    5,
    'Warm White Fairy Light Canopy Curtain (10m)',
    'Waterproof outdoor string light curtain with 8 lighting modes for evening garden receptions.',
    420.00,
    'per day',
    8,
    'Brgy. Laurel, Tanauan City, Batangas',
    '/images/equipment/fairy-lights.jpg',
    'pending'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO bookings (
  id, host_id, equipment_id, lender_id, start_date, end_date, quantity,
  event_type, event_location, additional_instructions, rental_duration,
  daily_price, total_amount, booking_status
) VALUES
  (
    '55555555-5555-4555-8555-555555555507',
    '22222222-2222-4222-8222-222222222221',
    '44444444-4444-4444-8444-444444444402',
    '33333333-3333-4333-8333-333333333331',
    CURRENT_DATE - INTERVAL '14 days',
    CURRENT_DATE - INTERVAL '13 days',
    8,
    'Baptismal Reception',
    'Brgy. Darasa Multi-Purpose Hall, Tanauan City, Batangas',
    'Please deliver before 8:00 AM.',
    2,
    120.00,
    1920.00,
    'Completed'
  ),
  (
    '55555555-5555-4555-8555-555555555508',
    '22222222-2222-4222-8222-222222222223',
    '44444444-4444-4444-8444-444444444404',
    '33333333-3333-4333-8333-333333333332',
    CURRENT_DATE - INTERVAL '11 days',
    CURRENT_DATE - INTERVAL '11 days',
    2,
    'Family Reunion',
    'Brgy. Boot Lakeside Pavilion, Tanauan City, Batangas',
    'Need weighted sandbags for lakeside breeze.',
    1,
    450.00,
    900.00,
    'Completed'
  ),
  (
    '55555555-5555-4555-8555-555555555509',
    '22222222-2222-4222-8222-222222222222',
    '44444444-4444-4444-8444-444444444407',
    '33333333-3333-4333-8333-333333333331',
    CURRENT_DATE - INTERVAL '9 days',
    CURRENT_DATE - INTERVAL '8 days',
    3,
    'Barangay Fiesta',
    'Brgy. Trapiche Covered Court, Tanauan City, Batangas',
    'For fiesta menudo and caldereta preparation.',
    2,
    220.00,
    1320.00,
    'Completed'
  ),
  (
    '55555555-5555-4555-8555-555555555510',
    '22222222-2222-4222-8222-222222222223',
    '44444444-4444-4444-8444-444444444415',
    '33333333-3333-4333-8333-333333333331',
    CURRENT_DATE - INTERVAL '5 days',
    CURRENT_DATE - INTERVAL '5 days',
    1,
    'Debut Celebration',
    'Brgy. Sambat Event Lawn, Tanauan City, Batangas',
    'Standby backup power for outdoor lights and sound.',
    1,
    1200.00,
    1200.00,
    'Completed'
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (
  id, booking_id, payer_id, payment_method, reference_number,
  proof_of_payment_url, amount, payment_status, verified_by, verified_at
) VALUES
  (
    '66666666-6666-4666-8666-666666666605',
    '55555555-5555-4555-8555-555555555507',
    '22222222-2222-4222-8222-222222222221',
    'GCash',
    'GCASH-2026-88412',
    NULL,
    1920.00,
    'Verified',
    '33333333-3333-4333-8333-333333333331',
    NOW() - INTERVAL '14 days'
  ),
  (
    '66666666-6666-4666-8666-666666666606',
    '55555555-5555-4555-8555-555555555508',
    '22222222-2222-4222-8222-222222222223',
    'Maya',
    'MAYA-2026-55901',
    NULL,
    900.00,
    'Verified',
    '33333333-3333-4333-8333-333333333332',
    NOW() - INTERVAL '11 days'
  ),
  (
    '66666666-6666-4666-8666-666666666607',
    '55555555-5555-4555-8555-555555555509',
    '22222222-2222-4222-8222-222222222222',
    'Cash',
    'CASH-TRAPICHE-02',
    NULL,
    1320.00,
    'Verified',
    '33333333-3333-4333-8333-333333333331',
    NOW() - INTERVAL '9 days'
  ),
  (
    '66666666-6666-4666-8666-666666666608',
    '55555555-5555-4555-8555-555555555510',
    '22222222-2222-4222-8222-222222222223',
    'GCash',
    'GCASH-2026-99310',
    NULL,
    1200.00,
    'Verified',
    '33333333-3333-4333-8333-333333333331',
    NOW() - INTERVAL '5 days'
  )
ON CONFLICT (booking_id) DO NOTHING;

INSERT INTO reviews (id, booking_id, host_id, lender_id, equipment_id, rating, comment) VALUES
  (
    '77777777-7777-4777-8777-777777777703',
    '55555555-5555-4555-8555-555555555507',
    '22222222-2222-4222-8222-222222222221',
    '33333333-3333-4333-8333-333333333331',
    '44444444-4444-4444-8444-444444444402',
    5,
    'Tables arrived spotless and sturdy. Reyes Family even helped arrange them inside the Brgy. Darasa hall.'
  ),
  (
    '77777777-7777-4777-8777-777777777704',
    '55555555-5555-4555-8555-555555555508',
    '22222222-2222-4222-8222-222222222223',
    '33333333-3333-4333-8333-333333333332',
    '44444444-4444-4444-8444-444444444404',
    4,
    'Pop-up canopies were super quick to set up and held steady by the lake in Brgy. Boot.'
  ),
  (
    '77777777-7777-4777-8777-777777777705',
    '55555555-5555-4555-8555-555555555509',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333331',
    '44444444-4444-4444-8444-444444444407',
    5,
    'Thick-gauge kalderos cooked our fiesta menudo evenly with zero scorching. Highly recommended!'
  ),
  (
    '77777777-7777-4777-8777-777777777706',
    '55555555-5555-4555-8555-555555555510',
    '22222222-2222-4222-8222-222222222223',
    '33333333-3333-4333-8333-333333333331',
    '44444444-4444-4444-8444-444444444415',
    5,
    'Generator ran quietly all evening during our debut reception in Brgy. Sambat. Very reliable.'
  )
ON CONFLICT (booking_id) DO NOTHING;

INSERT INTO reports (id, reporter_id, entity_type, entity_id, reason, status, admin_notes) VALUES
  (
    '88888888-8888-4888-8888-888888888801',
    '22222222-2222-4222-8222-222222222221',
    'equipment',
    '44444444-4444-4444-8444-444444444405',
    'One of the wireless microphones on the Platinum Videoke Machine had intermittent static during rehearsal; please ask lender to inspect before next rental.',
    'open',
    NULL
  ),
  (
    '88888888-8888-4888-8888-888888888802',
    '33333333-3333-4333-8333-333333333331',
    'booking',
    '55555555-5555-4555-8555-555555555505',
    'Host has not uploaded payment confirmation 48 hours after booking approval for the PA Sound System.',
    'open',
    NULL
  ),
  (
    '88888888-8888-4888-8888-888888888803',
    '33333333-3333-4333-8333-333333333332',
    'user',
    '22222222-2222-4222-8222-222222222222',
    'Requested last-minute delivery relocation outside original Tanauan City barangay drop-off point without prior notice.',
    'open',
    NULL
  ),
  (
    '88888888-8888-4888-8888-888888888804',
    '22222222-2222-4222-8222-222222222222',
    'equipment',
    '44444444-4444-4444-8444-444444444403',
    'Listing shows 6 heavy-duty party tents available, but lender mentioned 2 frames are currently under repair.',
    'reviewed',
    'Contacted Reyes Family Party Rentals to confirm active tent inventory count.'
  ),
  (
    '88888888-8888-4888-8888-888888888805',
    '22222222-2222-4222-8222-222222222223',
    'booking',
    '55555555-5555-4555-8555-555555555501',
    'Delivery arrived 30 minutes past the scheduled window due to Brgy. Darasa fiesta traffic.',
    'resolved',
    'Lender coordinated directly with host and waived the delivery fee. Issue resolved.'
  ),
  (
    '88888888-8888-4888-8888-888888888806',
    '22222222-2222-4222-8222-222222222222',
    'equipment',
    '44444444-4444-4444-8444-444444444413',
    'Possible duplicate listing for gold banquet chairs in Brgy. Janopol Occidental.',
    'dismissed',
    'Verified as distinct inventory set with white seat cushions included. Report dismissed.'
  )
ON CONFLICT (id) DO NOTHING;
