/** 방금 끝난 학원 수업을 고른다. 앱의 lib/planner.ts와 같은 기준이다. */

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
/** 제때 못 보냈으면 이만큼(분)까지는 늦게라도 보낸다. */
const GRACE = 30;

export function koreanTime(ms) {
  const d = new Date(ms + 9 * 60 * 60 * 1000);
  return {
    date: d.toISOString().slice(0, 10),
    day: DAYS[d.getUTCDay()],
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

export function justEnded(classes, { season = "vacation", off = [] }, { day, minutes }) {
  return classes.filter((c) => {
    const [h, m] = String(c.endTime).split(":").map(Number);
    const past = minutes - (h * 60 + m);
    return (
      c.day === day &&
      (!c.season || c.season === season) &&
      !off.includes(c.id) &&
      past >= 0 &&
      past < GRACE
    );
  });
}

export function classMessage(c, date) {
  const name = /클리닉|특강|수업|과외|학원/.test(c.subject) ? c.subject : `${c.subject} 학원`;
  const ask = `${c.id}@${date}`;
  return {
    title: `${name} 끝! 숙제 뭐 나왔어요?`,
    body: "눌러서 적어 두면 다음 수업 전까지 나눠 줘요.",
    tag: ask,
    ask,
  };
}
