# ANCHOR — 브랜드 및 UX 업데이트

## 적용된 브랜드
- 표기: ANCHOR
- 사용자 계정 서비스: ANCHOR Workspace
- 태그라인: Your lock. Smarter security.
- 제품의 세 가지 기능 영역: Detect / Locate / Respond
- 주 색상: #191B1A / #F47724 / #F3F1EC
- 본문 DM Sans, 제목 Manrope (fallback Arial)

## Supabase 관리자에서 적용할 이메일
Supabase Dashboard → Authentication → Email Templates.
Confirm signup: 제목 "Confirm your email | ANCHOR", 본문은 docs/email-confirm-signup.html 전체.
Reset password: 제목 "Reset your password | ANCHOR", 본문은 docs/email-reset-password.html 전체.
템플릿의 {{ .ConfirmationURL }}은 실제 인증 링크이므로 제거하지 말 것.
Authentication → URL Configuration의 Site URL을 실제 서비스 HTTPS 주소로 유지. 현재 운영 주소: https://anchor-web.joeus1813.workers.dev/
비밀번호 재설정은 Site URL로 돌아온 recovery 인증 세션을 사용함. 새 주소 도입 시 Site URL 및 허용 Redirect URLs 업데이트.
실제 이메일 발송은 Supabase 프로젝트 설정 및 제한을 따름. 공개 파일럿 전 SMTP, 발송 도메인 및 전달 테스트 필요.

## 출시 전 미완료 항목
- 두 개의 서로 다른 실제 계정으로 RLS 격리 테스트.
- 모바일 및 실제 브라우저에서 이메일 인증, 비밀번호 초기화, 계정 삭제, 차량/신고서 저장 및 재접속 테스트.
- 팀의 공식 지원/개인정보 연락처, 보관 정책, 약관 검토. 현재는 초대 채널을 통한 제한적 파일럿만 권장.
- 서버 Edge Functions 배포 및 검증. 계정 삭제 실패 시 파일럿 팀에게 삭제 요청 안내.
- 실제 하드웨어 및 푸시 테스트 후에만 config.js의 hardwareReady / pushReady를 true로 전환.
- 커스텀 도메인은 팀이 승인·구매한 뒤 연결. 미확정 도메인이나 연락처를 사용자에게 표시하지 않음.
