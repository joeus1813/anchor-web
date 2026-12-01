# ANCHOR 공개 배포 가이드 (한국어)

**현재 상태:** 웹사이트 소스와 선택형 백엔드 코드가 준비된 **파일럿 스타터 프로젝트**. 아직 실제 도메인 구매, GitHub 저장소 생성, Vercel 배포, Supabase/OneSignal 계정 설정, Nate 하드웨어 실연결은 완료되지 않았습니다.

## 0. 계정 / 브랜드 준비

- GitHub: 연결 확인한 사용자 이름 `ccmusayumin` (연결된 계정에서 접근 가능한 저장소 없음, 2026-12-01 확인).
- 필요한 외부 계정: [GitHub](https://github.com), [Vercel](https://vercel.com), [Supabase](https://supabase.com), [OneSignal](https://onesignal.com).
- 커스텀 도메인 후보 예시(**구입 가능 여부 확인 전 / 구매 완료 아님**): `getanchorride.com`, `anchorride.app`, `ridewithanchor.com`. 더 좋은 이름이 있다면 변경 가능.
- **ANCHOR 이름의 상표 충돌 여부**(제품/기술 및 지역)를 먼저 조사하고, 구매 및 공개 브랜드 사용을 확정해야 함. `.com` 등 도메인 가격은 결제 화면에 표시되는 **첫해·갱신 가격** 둘 다 확인.

## 1. GitHub 저장소 만들기

1. https://github.com/new 접속 → Owner `ccmusayumin` 선택 → Repository name `anchor-web` (예시) → **Public** → Create repository.
2. 다운로드한 ZIP 압축 해제 → **안의 모든 파일/폴더**를 업로드(단순히 ZIP 자체를 업로드하면 웹사이트가 배포되지 않음).
3. `Add file` → `Upload files` 에서 상위 `index.html`부터 `.github/`, `assets/`, `src/`, `supabase/` 등 유지하여 업로드. 브라우저가 숨김폴더 `.github/`를 처리하지 못하면 **GitHub Desktop 또는 git push** 이용.
4. Mac에서 개발한다면 다음 명령이 확실합니다:

```bash
cd /your/path/anchor-platform
git init
git add .
git commit -m "Launch ANCHOR pilot website"
git branch -M main
git remote add origin https://github.com/ccmusayumin/anchor-web.git
git push -u origin main
```

> 위 URL은 **저장소를 만든 뒤에만 실제로 존재**합니다. 비밀번호 대신 GitHub의 웹 인증/credential manager 사용. GitHub에는 공개 anon/publishable 키만 포함. `SUPABASE_SERVICE_ROLE_KEY`, OneSignal REST API Key, Identity Private Key, 실제 디바이스 토큰 등 **비밀키 절대 업로드 금지**.

## 2. Vercel: 공개 HTTPS 도메인 발급

1. https://vercel.com/new 에 로그인 → **Import Git Repository** → `ccmusayumin/anchor-web` 선택.
2. **Framework Preset: Other**, **Root Directory: `./`**, Build Command: 비워둠, Output Directory: 비워둠.
3. **Deploy** 누르면 Vercel에서 임시 주소(`*.vercel.app`)를 발급. 이 주소가 실제로 작동하는지 확인.
4. Vercel Project → Settings → Domains → 커스텀 도메인 등록 후 안내되는 DNS 설정/구매 절차 진행. Vercel에서 직접 구매하면 DNS가 자동 설정될 수 있으나 결제·소유권 확인은 사용자 수행.
5. 최종 도메인에서 `https://도메인/`(공개 사이트), `/?app=1`(대시보드), `/privacy.html`, `/terms.html`, `/manifest.webmanifest` 확인.

**참고:** OneSignal Web Push는 나중에 도메인을 바꾸면 별도 설정·재구독이 필요할 수 있으므로, 가능하면 최종 도메인을 먼저 결정.

## 3. Supabase: 로그인 및 클라우드 저장

1. https://supabase.com/dashboard 에서 새 프로젝트 생성. **실제 사용 전 데이터 지역과 접근 권한 점검**.
2. SQL Editor에서 `supabase/migrations/202612010001_init.sql` 내용 검토 후 실행. 처음 생성된 새 프로젝트에만 실행하는 것을 권장.
3. Authentication → Providers → Email 활성화. 테스트 목적이라도 **이메일 인증 ON**, 약한 비밀번호 제한, 로그인 시도 제한/CAPTCHA 등 보호 조치 설정.
4. Authentication → URL Configuration → **Site URL = 실제 HTTPS 도메인**. Redirect URLs에도 동일 도메인 등록.
5. Project Settings → API에서 **Project URL**과 **public anon/publishable key** 복사(공개용 값만).
6. `config.js` 수정:

```js
window.ANCHOR_CONFIG = {
  supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
  supabaseAnonKey: 'YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY',
  oneSignalAppId: '',
  productionMode: false
};
```

7. GitHub에 변경 커밋하면 Vercel이 자동 배포. 확인: Account/Sign up → 이메일 인증 → 로그인 → Garage 스쿠터 저장 → 새로고침 후 유지.
8. 반드시 **서로 다른 테스트 계정 A/B**로 로그인해 A의 스쿠터/이벤트/신고서가 B에게 보이지 않는지 확인. Supabase RLS가 핵심.

## 4. Supabase Edge Functions 배포

Supabase CLI 설치 및 로그인 후 프로젝트 루트에서 실행(공식 CLI 최신 명령은 배포 전 확인):

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy
```

`supabase/config.toml` 에서 `device-ingest`는 `verify_jwt=false` (비공개 장치 토큰으로 인증), 나머지는 `true` (Supabase 인증 필요). **`device-ingest`가 공개 접근 가능한 것은 의도적**이지만 올바른 장치 토큰 없이는 이벤트를 저장하지 않도록 작성됨. 상용 전에는 공격/악용 테스트 권장.

환경변수는 프로젝트 서버에서만 보관:

```bash
npx supabase secrets set ONESIGNAL_APP_ID="YOUR_ONESIGNAL_APP_ID"
npx supabase secrets set ONESIGNAL_REST_API_KEY="YOUR_SECRET_REST_KEY"
npx supabase secrets set ANCHOR_SITE_URL="https://YOUR_DOMAIN"
```

`SUPABASE_SERVICE_ROLE_KEY`는 서버에서 자동 제공되는 경우가 많지만, 배포 런타임 환경에 존재하는지 확인. 없으면 서버 비밀키로 설정. 절대 프런트엔드 설정 파일이나 공개 GitHub에 넣지 마세요.

## 5. OneSignal: 진짜 휴대폰 푸시

1. https://onesignal.com 에서 **Web Push** 앱 생성 → 최종 웹사이트 도메인 및 HTTPS 설정. 서비스워커 파일은 `/OneSignalSDKWorker.js`.
2. OneSignal Settings → Keys & IDs → **Identity Verification**에서 키 쌍 생성. **ES256 private PEM**을 Edge Function 시크릿 `ONESIGNAL_IDENTITY_PRIVATE_KEY`에 저장. 문자열 개행 유지(또는 환경변수에서 `\\n` 표현으로 전달).
3. `push-identity-token` Edge Function이 Supabase 로그인 사용자를 확인하여 **해당 사용자 ID로만** JWT를 서명함. 클라이언트는 OneSignal `login(userId, jwt)` 호출.
4. `push-identity-token` 엔드포인트와 실제 로그인 푸시를 테스트한 다음에만 OneSignal **Token Identity Verification ON**으로 전환. 보안을 위해 공개 서비스에서는 이 확인 단계가 필요.
5. `config.js`의 `oneSignalAppId`에 **공개 App ID** 입력 후 배포. REST key, private PEM은 여기에 넣지 않음.
6. 웹사이트 대시보드 Settings → **Enable Notifications** 클릭 → 사용자 권한 허용 → Security Center의 **Send Test Alert**로 실제 기기 도착 확인.
7. iPhone은 Safari에서 **홈 화면에 추가**한 웹앱을 실행해야 웹 푸시를 쓸 수 있음(iOS 16.4+). Android/desktop은 각각 브라우저 권한 및 호환성 필요.
8. **주의:** 푸시 알림은 연결·권한·저전력·인터넷 상황에 따라 지연 또는 미전달될 수 있음. '즉시 100% 도착'처럼 홍보하면 안 됨.

## 6. Nate 장치와 연결

`docs/HARDWARE_INTEGRATION.md` 참고. **현재 알려진 KS-SF04R 진동 경보기는 원격 인터넷 연결이 증명되지 않음.** 수동 Bluetooth/RF repeater만으로 서버 자동 연동이 되는 것은 아님.

- Wi-Fi/LTE를 지원하는 별도 마이크로컨트롤러/게이트웨이가 있어야 Supabase device-ingest URL로 HTTPS POST 가능.
- 연결되면 본인 계정으로 로그인 → Garage → **Prepare hardware pairing** → 장치별 인증 토큰을 한 번 발급하여 펌웨어에 안전하게 입력.
- 검증 테스트: 흔들기 → 실제 alarm → cloud database `source='hardware'` → OneSignal push → 내 휴대폰 수신 시간 측정.
- 하드웨어가 연결되지 않으면 사이트 내 **Simulate Motion**은 그대로 데모이고, 실제 동작으로 발표하지 말 것.

## 7. 실제 출시 직전 필수

- `privacy.html`, `terms.html`의 초안 문구를 검토, **실제 담당자 연락 이메일/주소** 추가.
- `docs/LAUNCH_CHECKLIST.md` 체크리스트를 완료.
- 테스트용 샘플 시리얼 넘버, Apple 링크, 개인 위치 정보를 공개 레포에 올리지 말 것.
- 도메인 구매자/등록자 이메일, GitHub·Vercel·Supabase·OneSignal 접근 권한을 팀 차원에서 정리하고 2FA 켜기.
