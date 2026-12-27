"use client";

/** 이 기기에서 웹 알림을 켜고 끄는 일. 보내는 쪽은 저장소의 push/ 폴더에 있다. */
import { removePushDevice, savePushDevice } from "./repositories";

function isApple(): boolean {
  // 요즘 아이패드는 스스로를 Mac이라고 알린다.
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function deviceName(): string {
  if (/iPhone/.test(navigator.userAgent)) return "아이폰";
  if (isApple()) return "아이패드";
  if (/Android/.test(navigator.userAgent)) return "안드로이드";
  return "컴퓨터";
}

/** install: 아이폰·아이패드는 홈 화면에 추가한 앱으로 열어야 알림을 켤 수 있다. */
export function pushSupport(): "ok" | "install" | "none" {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok";
  return isApple() ? "install" : "none";
}

/** 구독 주소를 줄여 문서 이름으로 쓴다. 같은 기기가 두 번 등록되지 않는다. */
async function idOf(endpoint: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(hash).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

function keyBytes(base64url: string) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function sameKey(sub: PushSubscription, publicKey: string): boolean {
  const mine = sub.options.applicationServerKey;
  if (!mine) return false;
  const [a, b] = [new Uint8Array(mine), keyBytes(publicKey)];
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function register(sub: PushSubscription): Promise<string> {
  const { endpoint, keys } = sub.toJSON();
  if (!endpoint || !keys) throw new Error("구독 정보가 비어 있어요");
  const id = await idOf(endpoint);
  await savePushDevice({ id, endpoint, p256dh: keys.p256dh, auth: keys.auth, name: deviceName() });
  return id;
}

/** 이 기기가 알림을 받고 있으면 그 id. */
export async function currentDevice(publicKey: string): Promise<string | null> {
  if (Notification.permission !== "granted") return null;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub && sameKey(sub, publicKey) ? idOf(sub.endpoint) : null;
}

/** 알림을 켠다. 허락을 받지 못하면 null. 누른 자리에서 바로 불러야 한다. */
export async function turnOnPush(publicKey: string): Promise<string | null> {
  if ((await Notification.requestPermission()) !== "granted") return null;
  const reg = await navigator.serviceWorker.ready;
  const old = await reg.pushManager.getSubscription();
  if (old && !sameKey(old, publicKey)) await old.unsubscribe();
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyBytes(publicKey),
  });
  return register(sub);
}

/**
 * 구독 주소는 브라우저가 가끔 바꾼다. 켜 둔 기기는 앱을 열 때마다 지금 주소를
 * 다시 적어 둔다.
 */
export async function refreshPushDevice(): Promise<void> {
  if (pushSupport() !== "ok" || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await register(sub);
}

export async function turnOffPush(id: string): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration();
  await (await reg?.pushManager.getSubscription())?.unsubscribe();
  await removePushDevice(id);
}
