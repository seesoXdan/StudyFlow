# 학원 끝나는 시각 알림을 보내는 쪽

5분마다 한 번 시간표를 보고, 방금 끝난 학원 수업이 있으면 알림을 켠 기기에 "숙제 뭐 나왔어요?"를 보냅니다. 휴강으로 바꾼 수업과, 방학·학기중 가운데 지금이 아닌 쪽의 수업은 보내지 않습니다. 제때 못 보내면 30분까지는 늦게라도 보냅니다.

## 연결하기 (한 번만)

1. [Cloudflare](https://dash.cloudflare.com/sign-up)에 가입합니다. 무료 요금제면 됩니다.
2. 이 저장소의 `push` 폴더를 올립니다.
   [Cloudflare에 올리기](https://deploy.workers.cloudflare.com/?url=https://github.com/seesoXdan/StudyFlow/tree/master/push)
   를 누르고 GitHub를 연결한 뒤 만들기를 누릅니다.
3. 예약 실행이 퍼지는 데 길게는 15분쯤 걸립니다. 그 뒤 앱의 설정 화면에 **학원 끝나는 시각 알림** 스위치가 나타납니다.
4. 알림을 받을 기기에서 스위치를 켜고 "시험 알림 받아 보기"를 누릅니다. 아이폰은 앱을 홈 화면에 추가하고 그 아이콘으로 열어야 켤 수 있습니다.

따로 적어 넣을 비밀번호나 열쇠는 없습니다. 알림에 쓰는 열쇠는 처음 실행될 때 스스로 만들어 Cloudflare 안에만 보관하고, 공개해도 되는 쪽만 Firestore의 `settings/push`에 적습니다.

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `src/index.js` | 예약 실행의 시작점, 저장소(Durable Object) |
| `src/tick.js` | 한 번 실행할 때 하는 일 전체 |
| `src/classes.js` | 방금 끝난 수업 고르기, 알림 문구 |
| `src/firestore.js` | 앱과 같은 익명 로그인으로 시간표 읽기 |
| `src/webpush.js` | 알림 암호화와 보낸 이 확인 (RFC 8291, 8292) |

## 고친 뒤 다시 올리기

```bash
cd push
npm install
npx wrangler deploy
```
