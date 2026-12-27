# StudyFlow

고등학생을 위한 공부 플래너. 학원·학교 시간표에서 하루 계획을 자동으로 만들고, 숙제와 시험 범위를 관리합니다.

- **화면(정적 파일)**: Next.js 정적 내보내기 → **GitHub Pages**
- **데이터**: **Firebase Firestore** (가족 공용 공간 하나를 여러 기기가 함께 사용, 자동 동기화)
- **로그인**: 화면에 보이지 않는 **자동 익명 인증** — 로그인 없이 바로 사용하지만 Firestore 보안규칙은 정상 적용
- **설치**: PWA — 폰/PC 홈 화면에 앱처럼 추가 가능

## 홈 화면이 하루를 만드는 방법

오른쪽 위에서 **방학 / 학기중**을 바꿉니다. 바꾼 값은 가족 기기 모두에 적용됩니다.

- **방학**: 학원 수업 사이 빈 시간에 "방학 목록"을 넣습니다. 하고 싶은 시간이 막혀 있으면 가까운 빈 시간으로 옮깁니다.
- **학기중**: "학교에서 / 집에 와서" 두 묶음입니다. 학원 가는 날은 그 과목 숙제를, 다음 날 외울 과목이 있으면 프린트 암기를 "학교에서"에 올립니다.
- **숙제**: 수업이 끝나면 그 자리에서 묻습니다. "어싸 1~60번"처럼 적으면 같은 과목 다음 수업 전까지 날짜별로 나눕니다.
- **나눠 하는 공부**: "수학 문제집 1~640번 2월 28일까지"처럼 적으면 끝나는 날까지 하루치로 나눠 매일 올립니다. 빠진 날은 남은 날로 다시 나눕니다. 시험 범위도 시험 전날까지 같은 방식으로 올라옵니다.
- **밀린 공부**: 못 끝내면 다음 날로 넘어가고, 처음 하기로 한 날에서 3일이 지나면 "예전에 못 끝낸 것"으로 모입니다.

하루 계획의 규칙은 `lib/planner.ts`, 나눠 하는 규칙은 `lib/pace.ts`, 한 줄 입력을 읽는 규칙은 `lib/quick-line.ts`에 있습니다.

## 학원 끝나는 시각 알림

수업이 끝나는 시각에 "숙제 뭐 나왔어요?"를 휴대폰으로 보냅니다. 앱은 정적 파일뿐이라, 정해진 시각에 보내는 일은 `push/` 폴더의 작은 프로그램이 맡습니다. Cloudflare 무료 요금제로 돌아가며, 연결하는 방법은 [push/README.md](push/README.md)에 있습니다. 지금은 연결하지 않았고, 연결하면 설정 화면에 스위치가 나타나 기기마다 켤 수 있습니다.

## 기술 스택

Next.js (App Router) · React · TypeScript · TailwindCSS · shadcn/ui · Firebase(Firestore/Auth) · React Hook Form · Zod

## 폴더 구조

```
app/                 # 라우트 & 페이지 (App Router)
components/
  ui/                # shadcn 기반 공통 UI
  layout/            # 헤더 · 하단 네비 · 사이드바
  planner/           # 홈 화면 (방학/학기중, 숙제 나누기, 한 줄 추가)
  forms/             # 입력 폼 (RHF + Zod)
  calendar/          # 캘린더 (월/주/일)
  exams/             # 시험 범위 · 수행평가 · 성적과 목표
  timetable/         # 학원 · 학교 시간표
  study/ settings/
hooks/               # 커스텀 훅
lib/                 # 하루 계획 규칙(planner), firebase, utils 등
store/               # Zustand 전역 상태
types/               # 데이터 모델 타입
styles/              # 추가 스타일
public/              # 아이콘, manifest, PWA 자산 (sw.js가 알림도 받는다)
push/                # 학원 끝나는 시각 알림을 보내는 쪽 (Cloudflare Workers)
firestore.rules      # Firestore 보안규칙
.github/workflows/   # GitHub Pages 자동 배포
```

## 환경 변수

`.env.local.example`를 복사해 `.env.local`을 만들고 Firebase 웹 설정값을 채웁니다.

```bash
cp .env.local.example .env.local
```

| 변수 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` 등 | Firebase 콘솔 → 프로젝트 설정 → 내 앱 → SDK 설정 |
| `NEXT_PUBLIC_FAMILY_WORKSPACE_ID` | 가족 공용 공간 id (기본 `family`) |
| `NEXT_PUBLIC_BASE_PATH` | GitHub Pages 경로 `/저장소이름` (로컬은 비움) |

이 `NEXT_PUBLIC_*` 값들은 정적 클라이언트에 포함됩니다. 데이터 보호는 보안규칙이 담당하므로 노출되어도 안전합니다.

## Firebase 설정

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트 생성
2. **빌드 → Authentication → 시작하기 → 익명(Anonymous) 로그인 사용 설정**
3. **빌드 → Firestore Database → 데이터베이스 만들기** (프로덕션 모드)
4. 웹 앱 등록 후 SDK 설정값을 `.env.local`에 입력
5. 보안규칙 배포 (아래 택1):
   - 콘솔의 Firestore → 규칙 탭에 `firestore.rules` 내용 붙여넣기, 또는
   - CLI: `npm i -g firebase-tools && firebase login && firebase deploy --only firestore:rules`

## 로컬 실행

```bash
npm install
npm run dev
# http://localhost:3000
```

## 빌드 (정적 내보내기)

```bash
npm run build   # ./out 에 정적 파일 생성
```

## 배포 (GitHub Pages)

1. GitHub에 저장소 생성 후 push
2. 저장소 **Settings → Pages → Build and deployment → Source: GitHub Actions**
3. 저장소 **Settings → Secrets and variables → Actions**에 `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_FAMILY_WORKSPACE_ID` 등록
4. `main` 브랜치에 push하면 `.github/workflows/deploy.yml`가 자동 빌드·배포
5. 배포 주소: `https://<사용자명>.github.io/<저장소이름>/`

> Firebase 콘솔 → Authentication → 설정 → **승인된 도메인**에 `<사용자명>.github.io`를 추가해야 로그인이 동작합니다.

## PWA 설치

배포된 주소를 브라우저에서 열고 "홈 화면에 추가"(모바일) 또는 주소창의 설치 아이콘(데스크톱)으로 앱처럼 설치합니다.

## 보안 강화 (선택)

가족용이라 자동 익명 인증으로 충분하지만, 더 엄격히 하려면 **Firebase App Check(reCAPTCHA)**를 활성화해 본인 앱의 요청만 허용할 수 있습니다.
