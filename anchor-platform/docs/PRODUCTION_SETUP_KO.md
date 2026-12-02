# ANCHOR — 실제 서비스 공개 전 설정 가이드

> 현재 버전은 **고객용 디자인과 계정 기반 데이터 흐름을 준비한 소스**입니다. 웹사이트를 배포하는 것만으로 사용자 인증, 실제 도난 경보, 원격 GPS가 활성화되지는 않습니다.

## 완료된 작업

- 랜딩페이지: 기존 ANCHOR 브랜딩/편집형 제품 사이트 유지
- 관리 콘솔: 산업형 UI로 전체 재설계 (Overview, Vehicles, Security, Find My, Incident Reports, Settings)
- **productionMode: true**: 샘플 기기와 가상 움직임 로그를 일반 방문자의 계정처럼 보여주지 않음
- 로그인 여부에 따라 개인 기록에 접근하도록 UI 게이트 구성
- Supabase 인증 및 RLS 기반 개인 데이터 CRUD 코드는 기존 프로젝트에 포함
- 실제 하드웨어 수신 전용 Edge Function, 별도 디바이스 비밀키를 사용한 이벤트 인증 코드 포함
- Apple Find My 좌표 자동 수집 불가. 사용자 소유 AirTag는 Apple Find My에서 별도로 확인

## 아직 반드시 필요한 실제 서비스 설정

1. **Supabase 프로젝트 생성**: https://supabase.com/dashboard 에서 프로젝트를 생성. SQL Editor에서 `supabase/migrations/202612010001_init.sql` 스키마를 검토 후 적용.
2. **인증 설정**: Supabase Authentication의 이메일 로그인, 이메일 검증, Site URL, Redirect URLs를 실제 Cloudflare 도메인으로 설정.
3. **공개 클라이언트 구성**: `config.js`의 `supabaseUrl`과 `supabaseAnonKey`에 *publishable/anon* 키만 입력. `productionMode: true` 유지. **서비스 롤 키나 비밀키는 절대 이 파일에 넣지 말 것.** 공개 GitHub 저장소에는 공개 키와 URL만 들어갈 수 있음.
4. **RLS 검증**: 서로 다른 이메일의 테스트 계정을 두 개 만든 뒤 A의 차량과 신고서가 B에서 읽히거나 수정되지 않는지 확인.
5. **Edge Functions 배포**: `device-ingest`, `provision-device`, `send-test-push`, `push-identity-token`, `delete-account`를 Supabase로 배포. URL/키 서버 환경 변수 점검. 해당 서버 비밀키는 Supabase Secrets에만 저장.
6. **푸시 알림**: OneSignal 계정 생성, HTTPS 프로덕션 도메인과 Service Worker 등록, OneSignal ID 확인 후 `config.js`의 `oneSignalAppId`를 입력. 인증된 사용자 ID용 서명 JWT 및 서버측 REST 키 구성. iPhone은 홈 화면에 설치한 웹앱에서 권한 허용 후 확인. 실제 푸시 수신/클릭 동선 검증이 필요.
7. **하드웨어 게이트웨이**: Nate 경보기의 RF 리피터만으로 원격 인터넷 알림을 보낼 수 있는지 미확인. 웹 서버로 검증된 `device-ingest` 요청을 보내는 Wi-Fi/LTE/인터넷 연결 부품이 필요한지 실제 장비로 테스트. 연결 전에는 제품이 자동 알림을 보낸다고 표시 금지.
8. **사업 운영/법률**: 팀 대표 이메일, 개인정보 처리방침·이용약관의 실소유자 정보/보관기간/사고 대응절차/지원 채널을 확정하고 법률·보안 검토. 지금의 `privacy.html`과 `terms.html`은 초안.
9. **도메인**: 상표·도메인 사용 가능 여부 확인 → Cloudflare에서 구매 → Worker Custom Domain 연결 → HTTPS/이메일/인증 URL을 모두 갱신.
10. **출시 점검**: 실제 계정 가입/이메일 인증/로그인/로그아웃/기기 추가/삭제/사고 보고/데이터 다운로드/계정 삭제/푸시 권한/이벤트 인증/모바일 접근성/오류 대응에 대한 엔드투엔드 검증.

## 공개 전 확인 기준

**정적 웹사이트 공개 가능:** 상품 컨셉, 제품 설명, Find My 기능 제한, 계정 서비스 준비 상태까지 정직하게 안내.

**개인정보 수집하는 베타 서비스 공개 조건:** Supabase 계정과 정책/문의 창구, RLS 테스트, 오류/안전성 검증이 완료된 경우에만 활성화.

**원격 도난 알림 제품 출시 조건:** 실제 하드웨어 → 인터넷 → 서버 → 휴대폰 전송 성공, 지연/오탐률/배터리 수명/실사용 테스트 후 홍보 가능.

## 배포 파일

- GitHub 저장소: `joeus1813/anchor-web`
- 기존 구조: `/anchor-platform` 하위 정적 사이트
- Cloudflare Workers: 저장소 루트 `wrangler.jsonc`의 `assets.directory: "./anchor-platform"`
- 공개 자산 제외 목록: `anchor-platform/.assetsignore`

배포 후 익명 방문자에서 `/`는 브랜드 사이트, `/?app=1`은 **실제 계정 접근 화면**이 뜹니다. Supabase 연결 전에는 계정 등록 버튼이 표시되지 않습니다. 샘플 스쿠터를 고객 데이터로 보여주지 않는 것이 의도된 동작입니다.
