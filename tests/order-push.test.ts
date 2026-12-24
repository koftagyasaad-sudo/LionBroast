import test from "node:test";
import assert from "node:assert/strict";
import { createECDH, createDecipheriv, hkdfSync, randomBytes, webcrypto } from "node:crypto";
import { isRealOrder, shownStatus } from "../src/lib/order-status.ts";
import { deliver, newKeys, validEndpoint, validKeys } from "../src/lib/web-push.ts";

test("an unconfirmed order runs out after an hour, nothing else does", () => {
  const now = Date.parse("2026-12-24T18:00:00Z");
  const ago = (m: number) => new Date(now - m * 60_000);
  assert.equal(shownStatus("awaiting", ago(59), now), "AWAITING");
  assert.equal(shownStatus("awaiting", ago(60), now), "EXPIRED");
  assert.equal(shownStatus("preparing", ago(600), now), "PREPARING");
  assert.deepEqual(["AWAITING", "EXPIRED", "CANCELLED", "PENDING", "DELIVERED"].map(isRealOrder), [false, false, false, true, true]);
});

test("only real browser delivery servers are accepted", () => {
  assert.ok(validEndpoint("https://fcm.googleapis.com/fcm/send/abc"));
  assert.ok(validEndpoint("https://web.push.apple.com/abc"));
  for (const bad of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.com/x", "https://localhost/x", "https://fcm.googleapis.com:8443/x", "x", null]) assert.ok(!validEndpoint(bad), String(bad));
});

test("the browser can read the notification, the signature is right, dead devices are reported", async () => {
  const browser = createECDH("prime256v1");
  const pub = browser.generateKeys();
  const auth = randomBytes(16);
  assert.ok(validKeys(pub.toString("base64url"), auth.toString("base64url")));
  const keys = await newKeys();
  const calls: { url: string; init: RequestInit }[] = [];
  const fake = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(null, { status: url.endsWith("dead") ? 410 : 201 });
  }) as unknown as typeof fetch;
  const t = (id: string) => ({ id, endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, p256dh: pub.toString("base64url"), auth: auth.toString("base64url") });
  const res = await deliver(keys, [t("ok"), t("dead")], { title: "طلب جديد" }, "https://lionbroast.vercel.app", fake);
  assert.deepEqual(res, { sent: 1, gone: ["dead"] });

  // decrypt like a browser does (RFC 8291 / 8188)
  const body = Buffer.from(calls[0].init.body as Uint8Array);
  const salt = body.subarray(0, 16);
  const server = body.subarray(21, 21 + body[20]);
  const sealed = body.subarray(21 + body[20]);
  const ikm = Buffer.from(hkdfSync("sha256", browser.computeSecret(server), auth, Buffer.concat([Buffer.from("WebPush: info\0"), pub, server]), 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: aes128gcm\0", 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, "Content-Encoding: nonce\0", 12));
  const d = createDecipheriv("aes-128-gcm", cek, nonce);
  d.setAuthTag(sealed.subarray(-16));
  const plain = Buffer.concat([d.update(sealed.subarray(0, -16)), d.final()]);
  assert.equal(plain.at(-1), 2);
  assert.deepEqual(JSON.parse(plain.subarray(0, -1).toString()), { title: "طلب جديد" });

  const jwt = /t=([^,]+), k=(.+)$/.exec((calls[0].init.headers as Record<string, string>).Authorization)!;
  const [h, p, s] = jwt[1].split(".");
  const key = await webcrypto.subtle.importKey("raw", Buffer.from(jwt[2], "base64url"), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  assert.ok(await webcrypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, Buffer.from(s, "base64url"), Buffer.from(`${h}.${p}`)));
  assert.equal(JSON.parse(Buffer.from(p, "base64url").toString()).aud, "https://fcm.googleapis.com");
});
