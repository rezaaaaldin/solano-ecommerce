/**
 * SOLANO End-to-End API, Auth Isolation & Realtime Flow Smoke Test
 * Run against a running local server: node --experimental-strip-types scripts/smoke-test.ts
 */
import assert from "node:assert/strict";

const BASE = process.env.SOLANO_BASE_URL || "http://127.0.0.1:3000";

function extractCookie(res: Response, name: string): string {
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const header of setCookies) {
    if (header.startsWith(`${name}=`)) {
      return header.split(";")[0];
    }
  }
  throw new Error(`Missing Set-Cookie header for ${name}`);
}

async function run() {
  console.log(`Running SOLANO smoke test against ${BASE} ...`);

  // 1. Storefront home renders with zero links to /admin
  const homeRes = await fetch(`${BASE}/`);
  assert.equal(homeRes.status, 200, "Storefront home should return 200");
  const homeHtml = await homeRes.text();
  assert.ok(!homeHtml.includes('href="/admin'), "Storefront HTML must not link to /admin");
  console.log("  [OK] Storefront home 200 & zero /admin links");

  // 2. Unauthenticated /admin redirects to /admin/login and /api/admin/overview returns 401
  const adminPageRes = await fetch(`${BASE}/admin`, { redirect: "manual" });
  assert.ok(
    adminPageRes.status === 307 || adminPageRes.status === 302,
    `Unauthenticated /admin must redirect, got ${adminPageRes.status}`,
  );
  assert.ok(
    adminPageRes.headers.get("location")?.includes("/admin/login"),
    "Unauthenticated /admin must redirect to /admin/login",
  );

  const unauthApiRes = await fetch(`${BASE}/api/admin/overview`);
  assert.equal(unauthApiRes.status, 401, "Unauthenticated /api/admin/overview must return 401");
  console.log("  [OK] Admin portal & API reject unauthenticated access");

  // 3. Customer login works & customer cookie CANNOT access /api/admin/overview
  const custLogin = await fetch(`${BASE}/api/auth/customer/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "nabila@contoh.id", password: "solano123" }),
  });
  assert.equal(custLogin.status, 200, "Demo customer login should succeed");
  const custCookie = extractCookie(custLogin, "solano_customer_session");

  const crossRoleRes = await fetch(`${BASE}/api/admin/overview`, {
    headers: { Cookie: custCookie },
  });
  assert.equal(crossRoleRes.status, 401, "Customer cookie must be rejected by Admin API");
  console.log("  [OK] Strict role isolation verified (customer cookie blocked on /api/admin/*)");

  // 4. Admin login works & loads Overview + Indonesia Map
  const adminLogin = await fetch(`${BASE}/api/auth/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "ops@solano.id", password: "solano2026" }),
  });
  assert.equal(adminLogin.status, 200, "Demo admin login should succeed");
  const adminCookie = extractCookie(adminLogin, "solano_admin_session");

  const overviewBefore = await (
    await fetch(`${BASE}/api/admin/overview`, { headers: { Cookie: adminCookie } })
  ).json();
  assert.equal(typeof overviewBefore.kpis.ordersToday, "number", "Overview ordersToday should be numeric");
  assert.ok(overviewBefore.kpis.ordersToday >= 0, "Overview ordersToday should be non-negative");

  const mapBefore = await (
    await fetch(`${BASE}/api/admin/map?range=all`, { headers: { Cookie: adminCookie } })
  ).json();
  assert.ok(mapBefore.summary.totalOrders >= 18, "Seeded database should contain historical & live orders");
  assert.ok(mapBefore.clusters.length >= 15, "Indonesia map should have 15+ active cities");
  assert.ok(mapBefore.availableMonths.length >= 3, "Indonesia map should expose month filters");
  console.log(
    `  [OK] Admin overview & Indonesia map (${mapBefore.summary.totalOrders} orders across ${mapBefore.clusters.length} cities)`,
  );

  // 5. Public catalog loads all 10 SOLANO Women products (4 tops, 3 bottoms, 3 footwear, 0 bags)
  const womenProducts = await (await fetch(`${BASE}/api/store/products?forModel=female`)).json();
  assert.equal(womenProducts.products.length, 10, "SOLANO Women catalog should have 10 curated products");
  assert.ok(
    womenProducts.products.every((p: { category: string }) => p.category !== "bags"),
    "Bags category must be completely removed",
  );
  console.log("  [OK] Storefront catalog (10 Women Acubi Streetwear items, 0 bags) verified");

  // 6. Customer checkout creates order, updates Admin Overview + Map
  const checkoutRes = await fetch(`${BASE}/api/store/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({
      customerName: "Smoke Test Buyer",
      customerEmail: "nabila@contoh.id",
      customerPhone: "0812-0000-9999",
      cityId: "makassar",
      addressLine: "Jl. Pantai Losari No. 12, Makassar",
      courierId: "sicepat",
      paymentMethod: "QRIS",
      fromTryon: true,
      items: [{ productId: "prod-top-01", size: "M", qty: 1 }],
    }),
  });
  assert.equal(checkoutRes.status, 201, "Checkout should create order with 201");
  const { order } = await checkoutRes.json();
  assert.equal(order.cityName, "Makassar");

  const overviewAfter = await (
    await fetch(`${BASE}/api/admin/overview`, { headers: { Cookie: adminCookie } })
  ).json();
  assert.equal(
    overviewAfter.kpis.ordersToday,
    overviewBefore.kpis.ordersToday + 1,
    "Admin overview ordersToday must increment immediately",
  );
  console.log(`  [OK] Checkout (${order.id} -> Makassar) synced live to Admin Overview`);

  // 7. Size exchange & Option-B Quick Assistant + Admin reply flow
  const exchangeRes = await fetch(`${BASE}/api/store/orders/${order.id}/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({ note: "Tukar size M ke L via smoke test", sessionId: "smoke-sess-1" }),
  });
  assert.equal(exchangeRes.status, 200, "Size exchange request should succeed");
  const { threadId } = await exchangeRes.json();
  assert.ok(threadId, "Size exchange should create support thread");

  const adminReply = await fetch(`${BASE}/api/admin/inbox/${threadId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({ body: "Disetujui dari smoke test!", action: "approve_exchange" }),
  });
  assert.equal(adminReply.status, 200, "Admin approve_exchange reply should succeed");

  const updatedOrder = await (
    await fetch(`${BASE}/api/admin/orders/${order.id}`, { headers: { Cookie: adminCookie } })
  ).json();
  assert.equal(updatedOrder.order.status, "packed", "Approved exchange should move order to packed");
  console.log("  [OK] Size exchange + Admin 1-click approval synced end-to-end");

  console.log("\nALL SOLANO SMOKE TESTS PASSED!");
}

run().catch((err) => {
  console.error("SMOKE TEST FAILED:", err);
  process.exit(1);
});
