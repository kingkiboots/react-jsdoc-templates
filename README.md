# React JSDoc Templates

React 페이지 / 위젯 / 컴포넌트 / 커스텀 훅 / API 함수 / 타입 파일을 **정해진 JSDoc 헤더**와 함께 만들어 주는 VS Code 확장입니다.

## 설치

1. [Releases](https://github.com/kingkiboots/react-jsdoc-templates/releases/latest)에서 최신 `react-jsdoc-templates-<버전>.vsix`를 내려받습니다.
2. 설치합니다.
   ```bash
   code --install-extension react-jsdoc-templates-<버전>.vsix
   ```
   또는 VS Code 확장 탭 → 우측 상단 `···` → **Install from VSIX...**

VS Code 1.90 이상이 필요합니다.

## JSDoc 형식

```ts
/**
 * @author: 홍길동
 * @name: UserCard
 * @description: 사용자 프로필 카드
 * @created-date: 2026-12-16
 * @history:
 * ===========================================================
 * DATE              AUTHOR             NOTE
 * -----------------------------------------------------------
 * 2026-12-16        홍길동             최초 생성
 */
```

- `@author`: `git config user.name` (레포 로컬 설정 우선, 없으면 글로벌). 설정 `reactTemplate.author`에 값을 넣으면 그 값이 우선합니다.
- `@created-date`: 생성한 날 (YYYY-MM-DD)
- `@history`: 변경 이력 표. 한글 이름도 열이 맞게 정렬됩니다.

## 사용법

### 1. 탐색기 우클릭 → `React 템플릿 생성`

폴더(또는 파일)를 우클릭 → 종류 선택 → 이름 입력 → 설명 입력 → 파일이 생성되고 열립니다.
명령 팔레트의 `React Template: 템플릿 생성...`으로도 실행할 수 있습니다.

| 종류 | 입력 예 | 생성 파일 |
| --- | --- | --- |
| 페이지 | `user-list-page` | `UserListPage.tsx` |
| 위젯 | `UserSummary` | `UserSummary.tsx` |
| 컴포넌트 | `user card` | `UserCard.tsx` |
| 커스텀 훅 | `auth` | `useAuth.ts` (`use` 자동 추가) |
| API 함수 | `GetUser` | `getUser.ts` (+ `GetUserRequest` / `GetUserResponse` 타입) |
| 타입 | `user` | `User.ts` |

같은 이름의 파일이 있으면 덮어쓰지 않습니다.

### 2. 스니펫

`.ts` / `.tsx` 파일에서 접두어를 입력하면 템플릿이 삽입됩니다. 이름은 파일명에서 가져옵니다 (`index.tsx`면 상위 폴더명).

| 접두어 | 내용 | 파일 |
| --- | --- | --- |
| `rpage` | 페이지 | `.tsx` |
| `rwidget` | 위젯 | `.tsx` |
| `rcomp` | 컴포넌트 | `.tsx` |
| `rhook` | 커스텀 훅 | `.ts`, `.tsx` |
| `rapi` | API 함수 | `.ts`, `.tsx` |
| `rtype` | 타입 | `.ts`, `.tsx` |
| `rdoc` | JSDoc 헤더만 | `.ts`, `.tsx` |

Tab으로 이름 → 설명 (→ `rapi`는 요청/응답 타입명) 순서로 이동합니다.

### 3. 수정 이력 추가

에디터 우클릭 → `수정 이력(@history) 추가` → 수정 내용 입력.
커서 위쪽에서 가장 가까운 `@history` 표 맨 아래에 `날짜 / 작성자 / 내용` 한 줄이 추가됩니다.

## 템플릿 수정

- JSDoc 태그/순서: `src/templates.ts`의 `buildJsDoc`
- 각 파일 본문: `src/templates.ts`의 `TEMPLATES`

## 개발 / 빌드

파일 구조, 수정 위치, 패키징/배포 방법은 저장소의 `DEVELOPMENT.md`를 참고하세요.

```bash
npm install
npm run compile      # 또는 VS Code에서 F5 → 확장 개발 호스트 창에서 테스트
npm run package      # react-jsdoc-templates-<버전>.vsix 생성
code --install-extension react-jsdoc-templates-0.0.1.vsix
```

## License

[MIT](LICENSE)
