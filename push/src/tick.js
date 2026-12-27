/** 5분마다 한 번: 방금 끝난 수업이 있으면 알림을 켠 기기에 숙제를 묻는다. */
import { classMessage, justEnded, koreanTime } from "./classes.js";
import { Firestore } from "./firestore.js";
import { createKeys, createToken, encrypt } from "./webpush.js";

const HOUR = 60 * 60 * 1000;
const TEST_MESSAGE = {
  title: "알림이 잘 와요",
  body: "학원이 끝나면 이렇게 숙제를 물어볼게요.",
  tag: "test",
};

export async function tick({ env, store, now, fetch }) {
  const db = new Firestore({ env, store, now, fetch });

  let keys = await store.get("keys");
  if (!keys) await store.put("keys", (keys = await createKeys()));

  // 앱이 알림을 켤 때 쓰는 공개 열쇠를 한 시간마다 적어 둔다.
  if (now - ((await store.get("seen")) ?? 0) >= HOUR) {
    await db.patch("settings/push", { publicKey: keys.publicKey, lastRun: new Date(now).toISOString() });
    await store.put("seen", now);
    await forgetOld(store, now);
  }

  const devices = await db.list("push_devices");
  if (devices.length === 0) return 0;

  const time = koreanTime(now);
  const [settings, classes, today] = await Promise.all([
    db.get("settings/settings"),
    db.list("academy_schedule"),
    db.get(`day_overrides/${time.date}`),
  ]);
  const ended = justEnded(classes, { season: settings?.season, off: today?.off }, time);

  let sent = 0;
  for (const device of devices) {
    const jobs = ended.map((c) => ({
      mark: `sent:${time.date}:${c.id}:${device.id}`,
      message: classMessage(c, time.date),
    }));
    const askedAt = Date.parse(device.testAt ?? "");
    if (now - askedAt < HOUR) jobs.push({ mark: `sent:${device.testAt}:${device.id}`, message: TEST_MESSAGE });

    for (const { mark, message } of jobs) {
      if (await store.get(mark)) continue;
      const status = await push(device, message);
      if (status === 404 || status === 410) {
        await db.remove(`push_devices/${device.id}`); // 알림을 끄거나 앱을 지운 기기
        break;
      }
      // 푸시 서버가 바쁘면(429, 5xx) 표시하지 않고 다음 차례에 다시 보낸다.
      if (status === 429 || status >= 500) continue;
      await store.put(mark, now);
      if (status < 300) sent += 1;
      else console.error(`알림을 보내지 못함 ${status}`, device.name);
    }
  }
  return sent;

  async function push(device, message) {
    const res = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        authorization: `vapid t=${await tokenFor(device.endpoint)}, k=${keys.publicKey}`,
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: "10800", // 휴대폰이 꺼져 있으면 세 시간까지 기다린다
        urgency: "high",
      },
      body: await encrypt(JSON.stringify(message), device),
    });
    return res.status;
  }

  /** 애플은 신분증을 한 시간에 한 번보다 자주 바꾸지 말라고 한다. */
  async function tokenFor(endpoint) {
    const origin = new URL(endpoint).origin;
    const saved = await store.get(`token:${origin}`);
    if (saved && saved.until > now) return saved.token;
    const token = await createToken(origin, keys, env.APP_URL, now);
    await store.put(`token:${origin}`, { token, until: now + 10 * HOUR });
    return token;
  }
}

/** 보냈다는 표시는 이틀 지나면 지운다. */
async function forgetOld(store, now) {
  for (const [mark, at] of await store.list({ prefix: "sent:" })) {
    if (now - at > 48 * HOUR) await store.delete(mark);
  }
}
