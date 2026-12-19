import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { INITIAL_PRODUCTS } from "./catalog-data";
import { INDONESIA_CITIES } from "./indonesia-cities";
import { hashPassword } from "./auth";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "solano.db");

const globalForDb = globalThis as unknown as {
  __solanoDb?: DatabaseSync;
  __solanoSeeded?: boolean;
};

export function getDb(): DatabaseSync {
  if (!globalForDb.__solanoDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    initSchema(db);
    globalForDb.__solanoDb = db;
  }
  if (!globalForDb.__solanoSeeded) {
    seedIfEmpty(globalForDb.__solanoDb);
    globalForDb.__solanoSeeded = true;
  }
  return globalForDb.__solanoDb;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('customer', 'admin')),
      city_id TEXT,
      phone TEXT,
      avatar_color TEXT NOT NULL DEFAULT '#EA580C',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      gender TEXT NOT NULL CHECK(gender IN ('men', 'women', 'unisex')),
      category TEXT NOT NULL CHECK(category IN ('tops', 'bottoms', 'footwear')),
      price_idr INTEGER NOT NULL,
      color_name TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      fabric_spec TEXT NOT NULL,
      fit_note TEXT NOT NULL,
      image_url TEXT NOT NULL,
      tryon_layer_url TEXT NOT NULL,
      tryon_fit_json TEXT NOT NULL,
      sizes_json TEXT NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      city_id TEXT NOT NULL,
      city_name TEXT NOT NULL,
      province TEXT NOT NULL,
      region TEXT NOT NULL,
      address_line TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      courier TEXT NOT NULL,
      shipping_idr INTEGER NOT NULL,
      subtotal_idr INTEGER NOT NULL,
      total_idr INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'packed', 'shipped', 'delivered', 'exchange_requested', 'cancelled')),
      from_tryon INTEGER NOT NULL DEFAULT 0,
      exchange_note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL,
      gender TEXT NOT NULL,
      category TEXT NOT NULL,
      size TEXT NOT NULL,
      qty INTEGER NOT NULL,
      unit_price_idr INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_threads (
      id TEXT PRIMARY KEY,
      customer_session_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT,
      order_id TEXT,
      topic TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('waiting', 'in_progress', 'approved', 'resolved')),
      unread_admin INTEGER NOT NULL DEFAULT 1,
      unread_customer INTEGER NOT NULL DEFAULT 0,
      first_response_sec INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thread_id TEXT NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
      sender TEXT NOT NULL CHECK(sender IN ('customer', 'assistant', 'admin')),
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tryon_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model_gender TEXT NOT NULL,
      items_json TEXT NOT NULL,
      added_to_cart INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_looks (
      id TEXT PRIMARY KEY,
      customer_session_id TEXT NOT NULL,
      name TEXT NOT NULL,
      model_gender TEXT NOT NULL,
      items_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courier_schedules (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      time_label TEXT NOT NULL,
      slot_hour TEXT NOT NULL,
      parcel_count INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('pickup', 'restock', 'drop')),
      tone TEXT NOT NULL CHECK(tone IN ('neutral', 'blue', 'rose', 'amber')),
      schedule_date TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_orders_city_id ON orders(city_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_support_threads_updated ON support_threads(updated_at);
  `);
}

// Deterministic PRNG so seeded demo metrics, map spread, and charts look balanced and reproducible
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedIfEmpty(db: DatabaseSync): void {
  const existing = db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number };
  if (existing.c > 0) return;

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const rand = mulberry32(20261130);

  // 1. Users (Admin + Demo Customers + Indonesian Buyer Directory)
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, city_id, phone, avatar_color, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const adminPass = hashPassword("solano2026", "solanoadminsalt01");
  const custPass = hashPassword("solano123", "solanocustsalt01");

  insertUser.run(
    "usr-admin-01",
    "ops@solano.id",
    adminPass,
    "Raka Mahendra",
    "admin",
    "jaksel",
    "0811-9000-2026",
    "#EA580C",
    new Date(now.getTime() - 180 * 86400000).toISOString(),
  );

  const demoCustomers = [
    { id: "usr-c-01", name: "Nabila Putri", email: "nabila@contoh.id", city: "jaksel", phone: "0812-8841-2201", color: "#EA580C" },
    { id: "usr-c-02", name: "Dimas Pratama", email: "dimas@contoh.id", city: "bandung", phone: "0813-2241-9082", color: "#2563EB" },
    { id: "usr-c-03", name: "Alya Kusuma", email: "alya.k@contoh.id", city: "surabaya", phone: "0812-3310-7741", color: "#059669" },
    { id: "usr-c-04", name: "Bagas Wicaksono", email: "bagas.w@contoh.id", city: "yogyakarta", phone: "0819-4412-8830", color: "#D97706" },
    { id: "usr-c-05", name: "Clara Wijaya", email: "clara.w@contoh.id", city: "denpasar", phone: "0811-3902-1129", color: "#E11D48" },
    { id: "usr-c-06", name: "Farhan Hakim", email: "farhan.h@contoh.id", city: "medan", phone: "0812-6012-4490", color: "#0284C7" },
    { id: "usr-c-07", name: "Keisha Tanuwijaya", email: "keisha.t@contoh.id", city: "jakpus", phone: "0816-9901-3342", color: "#7C2D12" },
    { id: "usr-c-08", name: "Reza Maheswara", email: "reza.m@contoh.id", city: "makassar", phone: "0813-5520-6618", color: "#0F766E" },
    { id: "usr-c-09", name: "Salsa Rahmadani", email: "salsa.r@contoh.id", city: "semarang", phone: "0812-2890-1432", color: "#B45309" },
    { id: "usr-c-10", name: "Kevin Gunawan", email: "kevin.g@contoh.id", city: "tangsel", phone: "0818-7741-5520", color: "#334155" },
    { id: "usr-c-11", name: "Tania Permata", email: "tania.p@contoh.id", city: "balikpapan", phone: "0812-5400-8912", color: "#BE123C" },
    { id: "usr-c-12", name: "Arif Budiman", email: "arif.b@contoh.id", city: "palembang", phone: "0813-7712-3044", color: "#1D4ED8" },
    { id: "usr-c-13", name: "Michelle Halim", email: "michelle.h@contoh.id", city: "jakbar", phone: "0817-2209-6411", color: "#EA580C" },
    { id: "usr-c-14", name: "Hendra Saputra", email: "hendra.s@contoh.id", city: "malang", phone: "0812-3588-9021", color: "#15803D" },
    { id: "usr-c-15", name: "Vina Oktavia", email: "vina.o@contoh.id", city: "batam", phone: "0811-7022-5104", color: "#9A3412" },
    { id: "usr-c-16", name: "Bima Santoso", email: "bima.s@contoh.id", city: "bekasi", phone: "0812-9104-7733", color: "#475569" },
  ];

  for (const c of demoCustomers) {
    insertUser.run(
      c.id,
      c.email,
      custPass,
      c.name,
      "customer",
      c.city,
      c.phone,
      c.color,
      new Date(now.getTime() - Math.floor(rand() * 140 + 15) * 86400000).toISOString(),
    );
  }

  // 2. Products (14 SOLANO Drop 01 items)
  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, slug, name, subtitle, description, gender, category, price_idr,
      color_name, color_hex, fabric_spec, fit_note, image_url, tryon_layer_url,
      tryon_fit_json, sizes_json, featured, active, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const p of INITIAL_PRODUCTS) {
    insertProduct.run(
      p.id,
      p.slug,
      p.name,
      p.subtitle,
      p.description,
      p.gender,
      p.category,
      p.priceIdr,
      p.colorName,
      p.colorHex,
      p.fabricSpec,
      p.fitNote,
      p.imageUrl,
      p.tryonLayerUrl,
      JSON.stringify(p.tryonFit),
      JSON.stringify(p.sizes),
      p.featured ? 1 : 0,
      new Date(now.getTime() - 90 * 86400000).toISOString(),
    );
  }

  // 3. Weighted Indonesian cities for realistic order geography
  const cityWeights = [
    { id: "jaksel", w: 22 }, { id: "jakpus", w: 12 }, { id: "jakbar", w: 10 },
    { id: "tangsel", w: 11 }, { id: "bekasi", w: 8 }, { id: "depok", w: 7 },
    { id: "bogor", w: 6 }, { id: "bandung", w: 18 }, { id: "semarang", w: 8 },
    { id: "yogyakarta", w: 11 }, { id: "solo", w: 5 }, { id: "surabaya", w: 16 },
    { id: "malang", w: 7 }, { id: "denpasar", w: 13 }, { id: "mataram", w: 4 },
    { id: "medan", w: 10 }, { id: "pekanbaru", w: 5 }, { id: "batam", w: 6 },
    { id: "padang", w: 4 }, { id: "palembang", w: 6 }, { id: "lampung", w: 4 },
    { id: "pontianak", w: 4 }, { id: "balikpapan", w: 7 }, { id: "banjarmasin", w: 4 },
    { id: "makassar", w: 9 }, { id: "manado", w: 4 }, { id: "jayapura", w: 3 },
  ];
  const totalWeight = cityWeights.reduce((acc, x) => acc + x.w, 0);

  function pickWeightedCity() {
    let r = rand() * totalWeight;
    for (const cw of cityWeights) {
      r -= cw.w;
      if (r <= 0) {
        return INDONESIA_CITIES.find((c) => c.id === cw.id) ?? INDONESIA_CITIES[0];
      }
    }
    return INDONESIA_CITIES[0];
  }

  const streets = [
    "Jl. Senopati", "Jl. Kemang Raya", "Jl. Braga", "Jl. Dago Atas",
    "Jl. Tunjungan", "Jl. Malioboro", "Jl. Sunset Road", "Jl. Gatot Subroto",
    "Jl. Sudirman", "Jl. Diponegoro", "Jl. Ahmad Yani", "Jl. Pettarani",
  ];
  const payments = ["QRIS", "Virtual Account BCA", "Virtual Account Mandiri", "GoPay", "Kartu Kredit"];
  const couriers = ["JNE Reguler", "SiCepat BEST", "Paxel Same Day", "GoSend Instant"];

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, customer_id, customer_name, customer_email, customer_phone,
      city_id, city_name, province, region, address_line, lat, lng,
      courier, shipping_idr, subtotal_idr, total_idr, payment_method,
      status, from_tryon, exchange_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, product_name, product_image, gender, category, size, qty, unit_price_idr
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let orderCounter = 1001;

  // 210 historical orders spread across last 170 days (6 months of map history!)
  for (let i = 0; i < 210; i++) {
    const daysAgo = Math.floor(rand() * 170) + 1;
    const hoursAgo = Math.floor(rand() * 24);
    const created = new Date(now.getTime() - daysAgo * 86400000 - hoursAgo * 3600000);
    const city = pickWeightedCity();
    const cust = demoCustomers[Math.floor(rand() * demoCustomers.length)];
    const orderId = `SLN-2026-${orderCounter++}`;

    // Realistic local district jitter around city center (~2-7km)
    const lat = Number((city.lat + (rand() - 0.5) * 0.14).toFixed(5));
    const lng = Number((city.lng + (rand() - 0.5) * 0.14).toFixed(5));

    const itemCount = rand() > 0.58 ? 2 : 1;
    let subtotal = 0;
    const chosen: Array<{ prod: (typeof INITIAL_PRODUCTS)[number]; size: string; qty: number }> = [];
    for (let k = 0; k < itemCount; k++) {
      const prod = INITIAL_PRODUCTS[Math.floor(rand() * INITIAL_PRODUCTS.length)];
      const sizeKeys = Object.keys(prod.sizes);
      const size = sizeKeys[Math.floor(rand() * sizeKeys.length)];
      subtotal += prod.priceIdr;
      chosen.push({ prod, size, qty: 1 });
    }

    const courier = city.supportsInstant && rand() > 0.55 ? couriers[2 + Math.floor(rand() * 2)] : couriers[Math.floor(rand() * 2)];
    const shipping = city.baseShippingIdr;
    const status = daysAgo > 5 ? "delivered" : daysAgo > 2 ? "shipped" : "packed";
    const fromTryon = rand() > 0.52 ? 1 : 0;

    insertOrder.run(
      orderId,
      cust.id,
      cust.name,
      cust.email,
      cust.phone,
      city.id,
      city.city,
      city.province,
      city.region,
      `${streets[Math.floor(rand() * streets.length)]} No. ${Math.floor(rand() * 88 + 4)}, ${city.city}`,
      lat,
      lng,
      courier,
      shipping,
      subtotal,
      subtotal + shipping,
      payments[Math.floor(rand() * payments.length)],
      status,
      fromTryon,
      null,
      created.toISOString(),
      created.toISOString(),
    );

    for (const ch of chosen) {
      insertOrderItem.run(
        orderId,
        ch.prod.id,
        ch.prod.name,
        ch.prod.imageUrl,
        ch.prod.gender,
        ch.prod.category,
        ch.size,
        ch.qty,
        ch.prod.priceIdr,
      );
    }
  }

  // 18 live orders TODAY across major Indonesian cities (indices 0..9 matching our 10-SKU Women Drop 01)
  const todayOrderSpecs = [
    { cityId: "jaksel", custIdx: 0, status: "packed", hoursAgo: 0.4, prodIdxs: [0, 4], tryon: 1 },
    { cityId: "bandung", custIdx: 2, status: "pending", hoursAgo: 0.9, prodIdxs: [3, 5, 7], tryon: 1 },
    { cityId: "surabaya", custIdx: 4, status: "shipped", hoursAgo: 1.5, prodIdxs: [2, 6, 8], tryon: 1 },
    { cityId: "denpasar", custIdx: 6, status: "exchange_requested", hoursAgo: 2.1, prodIdxs: [1, 5], tryon: 0, note: "Ingin tukar ukuran Espresso Graphic Baby Tee dari S ke M" },
    { cityId: "yogyakarta", custIdx: 8, status: "packed", hoursAgo: 2.7, prodIdxs: [2, 4, 9], tryon: 1 },
    { cityId: "medan", custIdx: 10, status: "shipped", hoursAgo: 3.1, prodIdxs: [3, 6], tryon: 1 },
    { cityId: "jakpus", custIdx: 12, status: "delivered", hoursAgo: 3.8, prodIdxs: [0, 5, 8], tryon: 1 },
    { cityId: "makassar", custIdx: 14, status: "packed", hoursAgo: 4.2, prodIdxs: [3, 4], tryon: 0 },
    { cityId: "semarang", custIdx: 0, status: "shipped", hoursAgo: 4.9, prodIdxs: [1, 6, 7], tryon: 1 },
    { cityId: "tangsel", custIdx: 2, status: "pending", hoursAgo: 5.3, prodIdxs: [0, 5, 8], tryon: 1 },
    { cityId: "balikpapan", custIdx: 4, status: "packed", hoursAgo: 5.8, prodIdxs: [2, 4], tryon: 0 },
    { cityId: "palembang", custIdx: 6, status: "shipped", hoursAgo: 6.1, prodIdxs: [3, 5, 7], tryon: 1 },
    { cityId: "jakbar", custIdx: 8, status: "delivered", hoursAgo: 6.6, prodIdxs: [0, 6], tryon: 1 },
    { cityId: "malang", custIdx: 10, status: "packed", hoursAgo: 7.0, prodIdxs: [1, 4], tryon: 0 },
    { cityId: "batam", custIdx: 12, status: "shipped", hoursAgo: 7.4, prodIdxs: [2, 6, 9], tryon: 1 },
    { cityId: "bekasi", custIdx: 14, status: "delivered", hoursAgo: 7.8, prodIdxs: [3, 5], tryon: 1 },
    { cityId: "bandung", custIdx: 0, status: "delivered", hoursAgo: 8.1, prodIdxs: [1, 6], tryon: 0 },
    { cityId: "jaksel", custIdx: 2, status: "delivered", hoursAgo: 8.5, prodIdxs: [0, 4, 8], tryon: 1 },
  ];

  const todayOrderIds: string[] = [];
  for (const spec of todayOrderSpecs) {
    const city = INDONESIA_CITIES.find((c) => c.id === spec.cityId) ?? INDONESIA_CITIES[0];
    const cust = demoCustomers[spec.custIdx];
    const orderId = `SLN-2026-${orderCounter++}`;
    todayOrderIds.push(orderId);
    const created = new Date(now.getTime() - spec.hoursAgo * 3600000);
    const lat = Number((city.lat + (rand() - 0.5) * 0.08).toFixed(5));
    const lng = Number((city.lng + (rand() - 0.5) * 0.08).toFixed(5));

    let subtotal = 0;
    const chosen = spec.prodIdxs.map((idx) => {
      const prod = INITIAL_PRODUCTS[idx];
      const size = Object.keys(prod.sizes)[1] ?? Object.keys(prod.sizes)[0];
      subtotal += prod.priceIdr;
      return { prod, size, qty: 1 };
    });

    const courier = city.supportsInstant ? "Paxel Same Day" : "SiCepat BEST";
    insertOrder.run(
      orderId,
      cust.id,
      cust.name,
      cust.email,
      cust.phone,
      city.id,
      city.city,
      city.province,
      city.region,
      `${streets[Math.floor(rand() * streets.length)]} No. ${Math.floor(rand() * 55 + 10)}, ${city.city}`,
      lat,
      lng,
      courier,
      city.baseShippingIdr,
      subtotal,
      subtotal + city.baseShippingIdr,
      "QRIS",
      spec.status,
      spec.tryon,
      spec.note ?? null,
      created.toISOString(),
      created.toISOString(),
    );

    for (const ch of chosen) {
      insertOrderItem.run(
        orderId,
        ch.prod.id,
        ch.prod.name,
        ch.prod.imageUrl,
        ch.prod.gender,
        ch.prod.category,
        ch.size,
        ch.qty,
        ch.prod.priceIdr,
      );
    }
  }

  // 4. Seed Support Threads ("Needs you" handover queue)
  const insertThread = db.prepare(`
    INSERT INTO support_threads (
      id, customer_session_id, customer_name, customer_email, order_id,
      topic, status, unread_admin, unread_customer, first_response_sec, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMsg = db.prepare(`
    INSERT INTO support_messages (thread_id, sender, body, created_at)
    VALUES (?, ?, ?, ?)
  `);

  const threads = [
    {
      id: "thr-01",
      session: "sess-clara",
      name: "Clara Wijaya",
      email: "clara.w@contoh.id",
      orderId: todayOrderIds[3],
      topic: "Tukar Size M → L",
      status: "waiting",
      unreadAdmin: 1,
      respSec: 48,
      minsAgo: 12,
      msgs: [
        { s: "assistant", b: "Halo Clara! Kamu memilih menu Ajukan Tukar Size untuk pesanan " + todayOrderIds[3] + ". Silakan tulis detail ukuran yang diinginkan." },
      { s: "customer", b: "Halo kak, Espresso Graphic Baby Tee saya baru sampai tapi pengen tukar dari S ke M biar sedikit lebih santai. Masih ada stok M nggak ya?" },
      ],
    },
    {
      id: "thr-02",
      session: "sess-dimas",
      name: "Dimas Pratama",
      email: "dimas@contoh.id",
      orderId: todayOrderIds[1],
      topic: "Pengiriman Bandung",
      status: "in_progress",
      unreadAdmin: 1,
      respSec: 65,
      minsAgo: 34,
      msgs: [
        { s: "assistant", b: "Pesanan " + todayOrderIds[1] + " saat ini berstatus Menunggu Konfirmasi via Paxel Same Day." },
        { s: "customer", b: "Min, pesanan saya bisa ikut pickup Paxel jam 15:00 hari ini nggak? Mau dipakai malam ini di Braga." },
        { s: "admin", b: "Halo Dimas! Siap, tim gudang kami prioritaskan packing sekarang agar masuk batch Paxel jam 15:00 ya." },
        { s: "customer", b: "Mantap terima kasih banyak kak! Tolong kabari kalau kurir sudah pickup." },
      ],
    },
    {
      id: "thr-03",
      session: "sess-alya",
      name: "Alya Kusuma",
      email: "alya.k@contoh.id",
      orderId: todayOrderIds[2],
      topic: "Rekomendasi Ukuran",
      status: "in_progress",
      unreadAdmin: 0,
      respSec: 52,
      minsAgo: 58,
      msgs: [
        { s: "assistant", b: "Panduan Ukuran SOLANO: Off-Shoulder Ribbed Acubi Top memakai siluet press-body stretch rib." },
        { s: "customer", b: "Kak untuk tinggi 163cm BB 52kg, Dirty-Wash Wide Flare Jeans lebih pas size S atau M ya?" },
        { s: "admin", b: "Halo Alya! Untuk 163cm/52kg, size S paling pas di high-waist (lingkar pinggang 66–70cm) dengan jatuhan flare baggy penuh. Kalau suka lebih low-waist bisa pilih M." },
      ],
    },
    {
      id: "thr-04",
      session: "sess-nabila",
      name: "Nabila Putri",
      email: "nabila@contoh.id",
      orderId: todayOrderIds[0],
      topic: `Order #${todayOrderIds[0]}`,
      status: "approved",
      unreadAdmin: 0,
      respSec: 41,
      minsAgo: 95,
      msgs: [
        { s: "customer", b: "Kak boleh minta tambah notes kartu ucapan di paket Charcoal Cropped Zip Hoodie-nya?" },
        { s: "admin", b: "Boleh banget Nabila! Sudah kami setujui dan tim packing sudah menyelipkan kartu SOLANO ke paketmu." },
      ],
    },
  ];

  for (const t of threads) {
    const created = new Date(now.getTime() - t.minsAgo * 60000);
    insertThread.run(
      t.id,
      t.session,
      t.name,
      t.email,
      t.orderId,
      t.topic,
      t.status,
      t.unreadAdmin,
      0,
      t.respSec,
      created.toISOString(),
      new Date(created.getTime() + 180000).toISOString(),
    );
    t.msgs.forEach((m, idx) => {
      insertMsg.run(t.id, m.s, m.b, new Date(created.getTime() + idx * 45000).toISOString());
    });
  }

  // 5. Try-On Studio Events Today (feeds live telemetry & hourly pulse)
  const insertTryon = db.prepare(`
    INSERT INTO tryon_events (model_gender, items_json, added_to_cart, created_at)
    VALUES (?, ?, ?, ?)
  `);
  for (let i = 0; i < 64; i++) {
    const minsAgo = Math.floor(rand() * 540);
    const created = new Date(now.getTime() - minsAgo * 60000);
    insertTryon.run(
      "female",
      JSON.stringify(["sol-top-01", "sol-btm-01", "sol-shs-01"]),
      rand() > 0.62 ? 1 : 0,
      created.toISOString(),
    );
  }

  // 6. Today's Courier & Restock Timeline
  const insertSched = db.prepare(`
    INSERT INTO courier_schedules (id, title, time_label, slot_hour, parcel_count, kind, tone, schedule_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertSched.run("sch-01", "SiCepat & JNE Pickup • 11 paket", "14:30–15:00", "14:30", 11, "pickup", "neutral", todayStr);
  insertSched.run("sch-02", "Paxel Same Day • 6 paket", "15:00–16:00", "15:00", 6, "pickup", "blue", todayStr);
  insertSched.run("sch-03", "Restock Drop 01 • Cropped Zip Hoodie", "16:00–17:00", "16:00", 4, "restock", "rose", todayStr);
}
