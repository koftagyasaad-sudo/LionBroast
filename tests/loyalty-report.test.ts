import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOYALTY, parseLoyalty, pointsBalance, redeemable } from "../src/lib/loyalty.ts";
import { buildReport, lapsedCustomers, reportText } from "../src/lib/report.ts";
import { parseCsv } from "../src/lib/read-sheet.ts";

test("points: whole blocks, never above the balance or the food price", () => {
  assert.equal(pointsBalance(50, 1995, 200), 49);
  assert.equal(pointsBalance(50, 0, 200), 0);
  assert.deepEqual(redeemable(199, 500, DEFAULT_LOYALTY), { points: 0, value: 0 });
  assert.deepEqual(redeemable(650, 500, DEFAULT_LOYALTY), { points: 600, value: 60 });
  assert.deepEqual(redeemable(2000, 45, DEFAULT_LOYALTY), { points: 400, value: 40 });
  assert.deepEqual(redeemable(2000, 500, { ...DEFAULT_LOYALTY, enabled: false }), { points: 0, value: 0 });
  assert.deepEqual(parseLoyalty({ points: 0, value: -5 }), DEFAULT_LOYALTY);
});

test("report counts by working day and leaves cancelled orders out", () => {
  const now = new Date("2026-12-23T22:30:00Z"); // 00:30 on the 24th: still the working day of the 23rd
  const o = (createdAt: string, total: number, status = "DELIVERED") => ({ createdAt, total, status, orderType: "delivery", deliveryZone: "وسط البلد", items: [{ nameAr: "سيمبا - سبايسي", quantity: 2, price: 50 }] });
  const orders = [o("2026-12-23T19:00:00Z", 100), o("2026-12-23T22:10:00Z", 200), o("2026-12-23T20:00:00Z", 999, "CANCELLED"), o("2026-12-22T23:30:00Z", 70)];
  const r = buildReport(orders, "today", now);
  assert.deepEqual([r.sales, r.count, r.cancelled, r.average], [300, 2, 1, 150]);
  assert.deepEqual(r.items[0], { name: "سيمبا", qty: 4, money: 200 });
  assert.equal(r.zones[0].qty, 2);
  assert.equal(buildReport(orders, "yesterday", now).sales, 70);
  assert.equal(buildReport(orders, "7", now).count, 3);
  assert.match(reportText(r, "النهارده"), /المبيعات: 300/);
});

test("only delivered orders are sales; open ones are counted apart", () => {
  const now = new Date("2026-12-23T20:00:00Z");
  const o = (total: number, status: string) => ({ createdAt: "2026-12-23T18:00:00Z", total, status, orderType: "delivery", deliveryZone: "وسط البلد", items: [{ nameAr: "سيمبا", quantity: 1, price: total }] });
  const r = buildReport([o(300, "DELIVERED"), o(1741, "PENDING"), o(90, "ON_THE_WAY"), o(55, "EXPIRED")], "today", now);
  assert.deepEqual([r.sales, r.count, r.open, r.average, r.unconfirmed], [300, 3, 2, 300, 1]);
  assert.deepEqual(r.items, [{ name: "سيمبا", qty: 1, money: 300 }]);
  assert.deepEqual(r.zones, [{ name: "وسط البلد", qty: 3, money: 300 }]);
  assert.match(reportText(r, "النهارده"), /لسه ماتقفلتش.*2/);
});

test("lapsed customers", () => {
  const now = new Date("2026-12-24T00:00:00Z");
  const c = (ordersCount: number, ltv: number, lastOrderAt: string | null) => ({ ordersCount, ltv, lastOrderAt });
  const list = [c(3, 100, "2026-11-01T00:00:00Z"), c(5, 900, "2026-10-01T00:00:00Z"), c(1, 500, "2026-01-01T00:00:00Z"), c(4, 50, "2026-12-20T00:00:00Z"), c(0, 0, null)];
  assert.deepEqual(lapsedCustomers(list, 30, now).map((x) => x.ltv), [900, 100]);
});

test("csv", () => {
  assert.deepEqual(parseCsv('\uFEFFName;Phone\r\n"علي; ""الكبير""";0100\r\n'), [["Name", "Phone"], ['علي; "الكبير"', "0100"]]);
});
