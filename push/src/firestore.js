/** 앱과 같은 방법(익명 로그인)으로 가족 공용 공간을 읽고 쓴다. */

const HOUR = 60 * 60 * 1000;

function decode(value) {
  if ("mapValue" in value) return decodeFields(value.mapValue.fields);
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(decode);
  if ("integerValue" in value) return Number(value.integerValue);
  if ("nullValue" in value) return null;
  return Object.values(value)[0];
}

function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));
}

const toRow = (doc) => ({ ...decodeFields(doc.fields), id: doc.name.split("/").pop() });

export class Firestore {
  constructor({ env, store, now, fetch }) {
    this.key = env.FIREBASE_API_KEY;
    this.root = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT}/databases/(default)/documents/workspaces/${env.WORKSPACE}`;
    this.store = store;
    this.now = now;
    this.fetch = fetch;
  }

  /** 처음 한 번만 익명으로 가입하고, 그 뒤로는 한 시간마다 이용권만 새로 받는다. */
  async token() {
    const saved = await this.store.get("session");
    if (saved && saved.until > this.now) return saved.token;

    const res = saved
      ? await this.fetch(`https://securetoken.googleapis.com/v1/token?key=${this.key}`, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: saved.refresh }),
        })
      : await this.fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${this.key}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ returnSecureToken: true }),
        });
    if (!res.ok) {
      // 계정이 지워졌으면 다음 번에 새로 가입한다.
      if (saved && res.status === 400) await this.store.delete("session");
      throw new Error(`로그인 실패 ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const data = await res.json();
    const session = {
      token: data.idToken ?? data.id_token,
      refresh: data.refreshToken ?? data.refresh_token,
      until: this.now + HOUR - 5 * 60 * 1000,
    };
    await this.store.put("session", session);
    return session.token;
  }

  async call(path, init = {}) {
    const res = await this.fetch(`${this.root}/${path}`, {
      ...init,
      headers: { ...init.headers, authorization: `Bearer ${await this.token()}` },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Firestore ${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  }

  async list(name) {
    const data = await this.call(`${name}?pageSize=100`);
    return (data?.documents ?? []).map(toRow);
  }

  async get(path) {
    const doc = await this.call(path);
    return doc && toRow(doc);
  }

  /** 글자로 된 값만 고쳐 쓴다. 다른 칸은 그대로 둔다. */
  async patch(path, values) {
    const mask = Object.keys(values).map((k) => `updateMask.fieldPaths=${k}`).join("&");
    const fields = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { stringValue: v }]));
    return this.call(`${path}?${mask}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fields }),
    });
  }

  async remove(path) {
    return this.call(path, { method: "DELETE" });
  }
}
