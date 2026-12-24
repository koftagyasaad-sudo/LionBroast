/**
 * Web Push without any outside service: the browser's own maker (Google / Apple / Mozilla / Microsoft) delivers an encrypted
 * notification, even when the page is closed. Same method as the «رد» app. Free, and only runs when an order arrives.
 */
const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;
export const b64u = (b: Uint8Array) => Buffer.from(b).toString("base64url");
export const unb64u = (s: string): Bytes => new Uint8Array(Buffer.from(String(s), "base64url"));
function concat(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// Only the browsers' own delivery servers, never an address someone made up.
const HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];
export function validEndpoint(endpoint: unknown): boolean {
  try {
    const u = new URL(String(endpoint));
    return u.protocol === "https:" && !u.port && !u.username && u.href.length <= 1000 && HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}
export const validKeys = (p256dh: unknown, auth: unknown) => unb64u(String(p256dh ?? "")).length === 65 && unb64u(String(auth ?? "")).length === 16;

export interface StoredKeys {
  publicKey: string;
  privateJwk: string;
}
export async function newKeys(): Promise<StoredKeys> {
  const pair = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return {
    publicKey: b64u(new Uint8Array(await subtle.exportKey("raw", pair.publicKey))),
    privateJwk: JSON.stringify(await subtle.exportKey("jwk", pair.privateKey)),
  };
}

async function authorization(keys: StoredKeys, endpoint: string, contact: string, now: number) {
  const key = await subtle.importKey("jwk", JSON.parse(keys.privateJwk), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const part = (v: object) => b64u(te.encode(JSON.stringify(v)));
  const body = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`;
  const sig = new Uint8Array(await subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(body)));
  return `vapid t=${body}.${b64u(sig)}, k=${keys.publicKey}`;
}

async function hkdf(salt: Bytes, ikm: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}

/** RFC 8291 (aes128gcm): only the browser that subscribed can read the text. */
export async function encryptPayload(text: string, p256dh: string, auth: string): Promise<Bytes> {
  const theirs = unb64u(p256dh);
  const pair = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ours = new Uint8Array(await subtle.exportKey("raw", pair.publicKey));
  const theirKey = await subtle.importKey("raw", theirs, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: theirKey }, pair.privateKey, 256));
  const ikm = await hkdf(unb64u(auth), shared, concat(te.encode("WebPush: info\0"), theirs, ours), 32);
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, concat(te.encode("Content-Encoding: aes128gcm\0")), 16);
  const nonce = await hkdf(salt, ikm, concat(te.encode("Content-Encoding: nonce\0")), 12);
  const key = await subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const sealed = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, concat(te.encode(text), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, sealed);
}

export interface PushTarget {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}
export async function deliver(keys: StoredKeys, targets: PushTarget[], message: object, contact: string, fetchImpl: typeof fetch = fetch, now = Date.now()) {
  const text = JSON.stringify(message);
  let sent = 0;
  /** devices that no longer exist: to be forgotten */
  const gone: string[] = [];
  await Promise.all(
    targets.map(async (t) => {
      try {
        const res = await fetchImpl(t.endpoint, {
          method: "POST",
          body: await encryptPayload(text, t.p256dh, t.auth),
          headers: {
            Authorization: await authorization(keys, t.endpoint, contact, now),
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            TTL: "3600",
            Urgency: "high",
          },
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) sent++;
        else if (res.status === 404 || res.status === 410) gone.push(t.id);
        else console.error("push refused", res.status, new URL(t.endpoint).hostname);
      } catch (e) {
        console.error("push failed", e instanceof Error ? e.message : e);
      }
    }),
  );
  return { sent, gone };
}
