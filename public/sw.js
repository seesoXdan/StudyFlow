/* StudyFlow service worker — offline-friendly runtime caching and push.
   Only same-origin GET requests are cached; Firestore (cross-origin) is left
   to Firebase's own offline persistence. */
const CACHE = "studyflow-v3";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // App navigations: network-first, fall back to cache then start page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() =>
          caches
            .match(request)
            .then((r) => r || caches.match(self.registration.scope))
        )
    );
    return;
  }

  // Static assets: stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

/* 학원 끝나는 시각 알림. 보내는 쪽은 저장소의 push/ 폴더에 있다.
   { title, body, tag, ask: "수업id@날짜" } */
self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    /* 내용을 읽지 못해도 알림은 띄워야 한다 (아이폰은 조용한 알림을 막는다) */
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "숙제 뭐 나왔어요?", {
      body: message.body || "눌러서 적어 두세요.",
      icon: "icons/icon-192.png",
      tag: message.tag,
      data: { ask: message.ask },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const ask = event.notification.data?.ask;
  const home = self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
      const app = windows.find((w) => w.url.startsWith(home));
      if (!app) return self.clients.openWindow(ask ? `${home}?ask=${encodeURIComponent(ask)}` : home);
      if (ask) app.postMessage({ type: "ask", ask });
      return app.focus();
    })
  );
});
