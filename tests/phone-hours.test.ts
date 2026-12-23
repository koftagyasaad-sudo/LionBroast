import test from "node:test";
import assert from "node:assert/strict";
import { isEgyptMobile, normalizeEgyptPhone, waNumber } from "../src/lib/utils.ts";
import { DEFAULT_HOURS, hoursText, parseStoreHours, storeStatus } from "../src/lib/store-hours.ts";
import { businessDay, businessDayStart, isCairoSummer } from "../src/lib/cairo-time.ts";

test("every common way of writing an Egyptian mobile is accepted", () => {
  for (const v of ["01061353948", "+201061353948", "+20 106 135 3948", "00201061353948", "٠١٠٦١٣٥٣٩٤٨", "0106 135 3948", "1061353948", "+2001061353948"]) {
    assert.equal(normalizeEgyptPhone(v), "01061353948", v);
    assert.ok(isEgyptMobile(v), v);
  }
  for (const v of ["12345678", "01361353948", "010613539", "", "0248813666"]) assert.ok(!isEgyptMobile(v), v);
  assert.equal(waNumber("01061353948"), "201061353948");
});

const at = (iso: string) => new Date(iso);
test("closing time: 3 AM in winter, 4 AM in summer time", () => {
  assert.equal(isCairoSummer(at("2026-12-23T12:00:00Z")), false);
  assert.equal(isCairoSummer(at("2027-07-10T12:00:00Z")), true);
  // winter: UTC+2
  assert.equal(storeStatus(DEFAULT_HOURS, at("2026-12-24T00:59:00Z")).open, true); // 02:59
  assert.equal(storeStatus(DEFAULT_HOURS, at("2026-12-24T01:00:00Z")).open, false); // 03:00
  assert.equal(storeStatus(DEFAULT_HOURS, at("2026-12-24T07:59:00Z")).open, false); // 09:59
  assert.equal(storeStatus(DEFAULT_HOURS, at("2026-12-24T08:00:00Z")).open, true); // 10:00
  // summer: UTC+3
  assert.equal(storeStatus(DEFAULT_HOURS, at("2027-07-10T00:30:00Z")).open, true); // 03:30
  assert.equal(storeStatus(DEFAULT_HOURS, at("2027-07-10T01:00:00Z")).open, false); // 04:00
  assert.match(hoursText(DEFAULT_HOURS, at("2026-12-23T12:00:00Z")), /10 صباحاً حتى 3 فجراً/);
  assert.match(hoursText(DEFAULT_HOURS, at("2027-07-10T12:00:00Z")), /حتى 4 فجراً/);
});
test("manual switch and broken settings", () => {
  const noon = at("2026-12-23T12:00:00Z");
  assert.equal(storeStatus({ ...DEFAULT_HOURS, mode: "closed" }, noon).open, false);
  assert.deepEqual([storeStatus({ ...DEFAULT_HOURS, mode: "busy" }, noon).open, storeStatus({ ...DEFAULT_HOURS, mode: "busy" }, noon).busy], [true, true]);
  assert.deepEqual(parseStoreHours("{bad"), DEFAULT_HOURS);
  assert.equal(parseStoreHours({ open: "99:00" }).open, "10:00");
});
test("the working day runs 6 AM to 6 AM Cairo", () => {
  assert.equal(businessDay(at("2026-12-23T23:30:00Z")), "2026-12-23"); // 1:30 AM on the 24th
  assert.equal(businessDay(at("2026-12-24T04:00:00Z")), "2026-12-24"); // 6 AM
  assert.equal(businessDayStart(at("2026-12-23T23:30:00Z")).toISOString(), "2026-12-23T04:00:00.000Z");
  assert.equal(businessDayStart(at("2027-07-10T12:00:00Z")).toISOString(), "2027-07-10T03:00:00.000Z");
});
