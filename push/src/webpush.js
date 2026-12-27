/** 웹 푸시 보내기. 내용을 잠그는 법은 RFC 8291, 보낸 이를 밝히는 법은 RFC 8292를 따른다. */

const text = new TextEncoder();
const ECDH = { name: "ECDH", namedCurve: "P-256" };
const ECDSA = { name: "ECDSA", namedCurve: "P-256" };

export function toBase64url(data) {
  const bytes = typeof data === "string" ? text.encode(data) : new Uint8Array(data);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64url(value) {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  const params = { name: "HKDF", hash: "SHA-256", salt, info };
  return new Uint8Array(await crypto.subtle.deriveBits(params, key, length * 8));
}

/** 보내는 쪽의 열쇠 한 쌍. 공개 열쇠는 앱이 알림을 켤 때 쓴다. */
export async function createKeys() {
  const pair = await crypto.subtle.generateKey(ECDSA, true, ["sign", "verify"]);
  return {
    publicKey: toBase64url(await crypto.subtle.exportKey("raw", pair.publicKey)),
    privateKey: await crypto.subtle.exportKey("jwk", pair.privateKey),
  };
}

/** 받는 기기만 풀 수 있게 내용을 잠근다. sender와 salt는 점검할 때만 정해 준다. */
export async function encrypt(message, { p256dh, auth }, sender, salt) {
  sender ??= await crypto.subtle.generateKey(ECDH, true, ["deriveBits"]);
  salt ??= crypto.getRandomValues(new Uint8Array(16));
  const theirs = fromBase64url(p256dh);
  const ours = new Uint8Array(await crypto.subtle.exportKey("raw", sender.publicKey));

  const receiver = await crypto.subtle.importKey("raw", theirs, ECDH, false, []);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: receiver }, sender.privateKey, 256)
  );
  const info = concat(text.encode("WebPush: info\0"), theirs, ours);
  const secret = await hkdf(fromBase64url(auth), shared, info, 32);
  const key = await hkdf(salt, secret, text.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, secret, text.encode("Content-Encoding: nonce\0"), 12);

  const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
  const plain = concat(text.encode(message), new Uint8Array([2])); // 2: 마지막 조각
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, plain);
  const size = new Uint8Array([0, 0, 16, 0]); // 한 조각 4096바이트
  return concat(salt, size, new Uint8Array([ours.length]), ours, new Uint8Array(sealed));
}

/** 푸시 서버에 보여 주는 신분증. 같은 서버에는 한 장을 몇 시간 동안 다시 쓴다. */
export async function createToken(origin, keys, contact, now) {
  const head = toBase64url(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const exp = Math.floor(now / 1000) + 12 * 60 * 60;
  const claims = toBase64url(JSON.stringify({ aud: origin, exp, sub: contact }));
  const key = await crypto.subtle.importKey("jwk", keys.privateKey, ECDSA, false, ["sign"]);
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    text.encode(`${head}.${claims}`)
  );
  return `${head}.${claims}.${toBase64url(signature)}`;
}
