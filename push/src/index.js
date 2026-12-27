import { DurableObject } from "cloudflare:workers";
import { tick } from "./tick.js";

/** 열쇠와 "이미 보냈다"는 표시를 간직하는 곳. 하나만 만들어 쓴다. */
export class Keeper extends DurableObject {
  tick(now) {
    return tick({
      env: this.env,
      store: this.ctx.storage,
      now,
      fetch: (...args) => fetch(...args),
    });
  }
}

export default {
  async scheduled(event, env) {
    const keeper = env.KEEPER.get(env.KEEPER.idFromName("family"));
    await keeper.tick(event.scheduledTime);
  },

  fetch() {
    return new Response("학원 끝나는 시각 알림이 켜져 있어요.", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
