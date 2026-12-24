# 개발 / 유지보수 가이드

이 확장을 고치거나 배포할 개발자를 위한 문서입니다. 사용법은 `README.md`를 보세요.
(이 파일은 `.vscodeignore`에 들어 있어 `.vsix`에는 포함되지 않습니다.)

---

## 1. 처음 볼 때 읽는 순서

1. **`package.json`의 `contributes`**: 메뉴, 명령, 설정이 여기서 선언됩니다. VS Code가 확장을 실행하기 전에 읽는 부분입니다.
2. **`src/extension.ts`의 `activate()`**: 선언된 명령 ID에 실제 동작을 연결하는 곳입니다.
3. **`src/templates.ts`**: 생성되는 JSDoc과 코드 본문이 전부 여기 있습니다. **수정할 일의 대부분은 이 파일에서 끝납니다.**

```
package.json  (메뉴·명령·설정 "선언")
     │  명령 ID로 연결
     ▼
src/extension.ts ── activate()
  ├─ createFromTemplate()      ← 탐색기 우클릭 / 명령 팔레트
  ├─ provideCompletionItems()  ← 스니펫 (rpage, rcomp ...)
  └─ addHistory()              ← 에디터 우클릭 "수정 이력 추가"
     │  사용
     ├─ src/templates.ts   JSDoc 형식 · 템플릿 본문 · 이름 규칙      (vscode 의존 X)
     ├─ src/snippet.ts     템플릿 문자열 → VS Code 스니펫 문법 변환  (vscode 의존 X)
     └─ src/meta.ts        작성자(git user.name) · 오늘 날짜         (vscode 의존 X)
```

---

## 2. 파일 구조

| 경로 | 역할 | 직접 수정? |
| --- | --- | --- |
| `package.json` | 확장 메타정보, **메뉴/명령/설정 선언**(`contributes`), 빌드 스크립트 | O |
| `src/extension.ts` | 진입점. 명령 등록, 파일 생성, 스니펫 제공, 이력 추가 | O |
| `src/templates.ts` | **JSDoc 형식, 템플릿 본문, 스니펫 접두어, 이름 변환 규칙** | O (가장 자주) |
| `src/snippet.ts` | 템플릿을 스니펫 문법(`${1:이름}` 등)으로 변환 | 거의 X |
| `src/meta.ts` | `@author` 결정(설정 → git → OS 사용자명), 날짜 포맷 | 가끔 |
| `tsconfig.json` | TypeScript 컴파일 설정 (`src/` → `out/`) | 거의 X |
| `.vscode/launch.json` | F5 디버그 실행 설정 (확장 개발 호스트 창) | X |
| `.vscode/tasks.json` | F5 전에 `npm run watch`를 자동 실행 | X |
| `.vscodeignore` | `.vsix`에서 **제외**할 파일 목록 | 파일 추가 시 |
| `.gitignore` | `node_modules/`, `out/`, `*.vsix` 제외 | X |
| `README.md` | 사용자용 설명. `.vsix`에 포함되어 확장 상세 화면에 보임 | O |
| `out/` | **빌드 결과물. 직접 수정 금지** (컴파일하면 덮어써짐) | X |

---

## 3. 기능별 동작 흐름

### 탐색기 우클릭 → 파일 생성
`package.json`의 `menus["explorer/context"]` → 서브메뉴 `reactTemplate.explorer` → 명령 `reactTemplate.createXxx`
→ `extension.ts`의 `createFromTemplate(def, uri)`
1. `resolveTargetDir()`: 우클릭한 폴더를 사용합니다. 파일을 우클릭했으면 그 파일이 있는 폴더, 우클릭 없이 실행했으면 활성 에디터의 폴더를 쓰고, 둘 다 없으면 첫 워크스페이스 폴더를 씁니다.
2. 이름 입력 → `def.normalize()`로 이름 규칙 적용 (예: `user-card` → `UserCard`)
3. 설명 입력 → 같은 이름의 파일이 있으면 중단 (덮어쓰지 않음)
4. `resolveAuthor()` + `today()` → `def.render()`로 본문 생성 → 파일 쓰고 열기

### 스니펫
`activate()`에서 `registerCompletionItemProvider`로 등록 → `provideCompletionItems()`
- `SNIPPETS`(= `TEMPLATES` + `rdoc`) 중 현재 언어(`languages`)에 맞는 것만 보여줍니다.
- 기본 이름은 `nameFromDocument()`로 파일명에서 가져옵니다 (`index.tsx`면 상위 폴더명).
- 실제 스니펫 문자열은 `snippet.ts`의 `buildSnippet()`이 만듭니다.
  - `$1` 이름, `$2` 설명, `$3` PascalCase 이름 (`rapi`의 요청/응답 타입명)
- `obj.` 처럼 `.` 바로 뒤에서는 스니펫을 띄우지 않습니다.

### 수정 이력 추가
`menus["editor/context"]` → `reactTemplate.addHistory` → `addHistory()`
- 커서 위쪽에서 가장 가까운 `@history`를 찾고, 없으면 파일 처음부터 찾습니다 → 그 아래 첫 `*/` 바로 위에 한 줄 삽입
- 한 줄 형식은 `templates.ts`의 `historyRow()`와 같은 것을 써서 처음 생성된 표와 열이 맞습니다.

---

## 4. 이걸 바꾸려면 → 여기로

| 바꾸고 싶은 것 | 파일 | 위치 |
| --- | --- | --- |
| JSDoc 태그 추가/삭제/순서 | `src/templates.ts` | `buildJsDoc()`의 `fields` 배열 |
| `@history` 표 모양 (열 너비, 구분선, "최초 생성" 문구) | `src/templates.ts` | `HISTORY_COL`, `HISTORY_RULE`, `HISTORY_SEP`, `buildJsDoc()` |
| 생성되는 코드 본문 (예: API를 axios로) | `src/templates.ts` | `TEMPLATES`의 각 항목 `render` |
| 스니펫 접두어 (`rcomp` → `rc` 등) | `src/templates.ts` | 각 항목의 `prefix` |
| 이름 규칙 (Pascal/camel/`use` 접두어) | `src/templates.ts` | `normalize` 필드, `toPascal` / `toCamel` / `toHookName` |
| 생성 파일 확장자 | `src/templates.ts` | 각 항목의 `ext` |
| 파일명 규칙 (예: `User.types.ts`) | `src/extension.ts` | `createFromTemplate()`의 `` `${name}${def.ext}` `` |
| `@author` 결정 순서 | `src/meta.ts` | `resolveAuthor()` |
| 날짜 형식 | `src/meta.ts` | `today()` |
| 입력창 문구 | `src/extension.ts` | `createFromTemplate()`, `addHistory()`의 `showInputBox` |
| 우클릭 메뉴 라벨/순서/위치 | `package.json` | `contributes.submenus`, `contributes.menus` (`group`의 `@숫자`가 순서) |
| 명령 이름 (팔레트에 보이는 글자) | `package.json` | `contributes.commands[].title` |
| 설정 항목 추가 | `package.json` + 코드 | `contributes.configuration` 선언 → 코드에서 `vscode.workspace.getConfiguration('reactTemplate').get(...)` |
| 확장 아이콘 | `package.json` + `images/` | 최상위 `icon` 필드 (→ 7장) |

### 예시: 새 템플릿 종류 추가 (예: Zustand store)

**① `src/templates.ts`**: 종류 이름 추가

```ts
export type TemplateKind = 'page' | 'widget' | 'component' | 'hook' | 'api' | 'type' | 'store';
```

**② `src/templates.ts`**: `TEMPLATES` 배열에 항목 추가 (스니펫은 자동으로 같이 생깁니다)

```ts
{
  kind: 'store',
  command: 'reactTemplate.createStore',   // ③의 command와 똑같아야 함
  prefix: 'rstore',
  label: '스토어 (Store)',
  ext: '.ts',
  previewLang: 'ts',
  languages: TS_LANGS,
  defaultName: 'useMyStore',
  normalize: toHookName,
  render: (v) => `import { create } from 'zustand';

${buildJsDoc(v)}
export const ${v.name} = create(() => ({}));
`,
},
```

**③ `package.json`**: 명령 선언 + 우클릭 서브메뉴에 추가

```jsonc
// contributes.commands
{ "command": "reactTemplate.createStore", "title": "스토어 (Store)", "category": "React Template" }

// contributes.menus["reactTemplate.explorer"]
{ "command": "reactTemplate.createStore", "group": "2_logic@4" }
```

`extension.ts`는 고칠 필요가 없습니다. `TEMPLATES`를 돌면서 명령을 자동 등록합니다.

### 예시: JavaScript(.js/.jsx) 프로젝트도 지원
1. `templates.ts`: JS용 템플릿 추가 (타입 표기 제거, `ext: '.jsx'`), `languages`에 `'javascript'`, `'javascriptreact'`
2. `extension.ts`: `registerCompletionItemProvider`의 언어 목록에 추가
3. `package.json`: `activationEvents`에 `onLanguage:javascript` 등, `editor/context`의 `when` 조건에 추가

---

## 5. 수정할 때 주의할 점

- **`render`는 JS 템플릿 리터럴(백틱)입니다.** 생성될 코드 안에 `${...}`나 백틱이 들어가면 이스케이프해야 합니다.
  ```ts
  // 생성 결과: throw new Error(`[getUser] ${response.status}`);
  throw new Error(\`[${v.name}] \${response.status}\`);
  //              ↑ 백틱 이스케이프   ↑ 생성 코드에 그대로 남길 ${}는 \${
  ```
  `${v.name}`처럼 이스케이프하지 않은 것은 생성 시점의 값으로 바뀝니다.
- **스니펫 이스케이프는 신경 쓰지 않아도 됩니다.** `buildSnippet()`이 `$`, `}`, `\`를 자동으로 이스케이프합니다.
- **이름 변수 구분:** 템플릿에서 PascalCase 이름이 필요하면 `v.name`을 직접 변환하지 말고 **`v.pascal`**을 쓰세요. 스니펫에서 `$3` 자리로 바뀌어야 하기 때문입니다.
  (스니펫 변환식 `${1/(.*)/${1:/capitalize}/}`은 Tab으로 넘어갈 때만 적용돼서, 바로 Esc를 누르면 소문자로 남습니다. 그래서 별도 placeholder로 처리했습니다.)
- **`templates.ts`, `snippet.ts`, `meta.ts`에서는 `vscode`를 import하지 마세요.** VS Code 없이 `node`로 바로 실행해서 결과를 확인할 수 있게 분리해 두었습니다.
- **명령 ID는 두 곳에서 똑같아야 합니다.** `TEMPLATES[].command`와 `package.json`의 `contributes.commands[].command`/`menus`가 다르면, 메뉴는 보이는데 눌러도 "command not found" 오류가 납니다.
- **`@types/vscode` 버전 ≤ `engines.vscode` 버전**이어야 합니다. 높으면 `vsce package`가 실패합니다. 최신 API를 쓰려면 둘을 같이 올리세요.
  ```bash
  npm i -D @types/vscode@1.95.0   # package.json의 "engines": { "vscode": "^1.95.0" } 도 같이 수정
  ```
- **활성화 시점:** 명령은 처음 실행할 때 확장이 자동으로 켜지고, 스니펫은 TS/TSX 파일을 열 때 켜집니다 (`activationEvents`). 새 언어를 지원하면 여기도 추가하세요.

---

## 6. 빌드 · 패키징 · 설치

### 명령 요약

```bash
git clone https://github.com/kingkiboots/react-jsdoc-templates.git
cd react-jsdoc-templates
npm install                 # 처음 한 번 (devDependencies 설치)
npm run compile             # src/*.ts → out/*.js (tsc)
npm run watch               # 저장할 때마다 자동 컴파일 (F5가 알아서 실행함)
npm run package             # → react-jsdoc-templates-<version>.vsix 생성 (프로젝트 루트)
npx vsce ls                 # .vsix에 들어갈 파일 목록만 확인
```

`npm run package`는 내부적으로 `vscode:prepublish`(= `compile`)를 먼저 실행하므로 따로 컴파일하지 않아도 됩니다.
`LICENSE`(MIT) 파일은 `.vsix`에 자동으로 포함됩니다.
`package.json`에 `repository`(GitHub 주소)가 있어서, README의 상대 경로 링크/이미지는 vsce가 GitHub 주소로 바꿔 줍니다.

### 버전 올려서 다시 배포

```bash
npm run package -- patch    # 0.0.1 → 0.0.2 로 올리고 패키징 (minor / major / 1.2.3 도 가능)
```

### 설치 / 업데이트

```bash
code --install-extension react-jsdoc-templates-0.0.2.vsix --force
```
또는 VS Code 확장 탭 → 우측 상단 `···` → **Install from VSIX...**
같은 `publisher.name`이면 기존 버전 위에 덮어써집니다. 설치 후 **Developer: Reload Window**를 실행하세요.

### 팀에 배포 (GitHub Releases)

`.vsix`는 git에 커밋하지 않고(`.gitignore`) **GitHub Releases**에 올립니다. 팀원은 릴리스 페이지에서 내려받아 설치합니다.
릴리스 목록: https://github.com/kingkiboots/react-jsdoc-templates/releases

새 버전을 올리는 순서입니다 (먼저 바뀐 내용을 모두 커밋해서 작업 트리를 깨끗하게 만드세요).

```bash
npm run package -- patch     # 버전 0.0.1 → 0.0.2 + "0.0.2" 커밋과 v0.0.2 태그 자동 생성 + .vsix 생성
git push --follow-tags       # 커밋과 태그 푸시
gh release create v0.0.2 react-jsdoc-templates-0.0.2.vsix --title "v0.0.2" --notes "변경 내용 요약"
```

- git 저장소 안에서 버전을 올리면 vsce가 `npm version`을 호출해서 커밋과 태그를 자동으로 만듭니다. 커밋하지 않은 변경이 있으면 실패합니다.
- `--notes` 대신 `--generate-notes`를 쓰면 지난 릴리스 이후 커밋 목록으로 노트가 자동 작성됩니다.
- 이 PC에서는 `gh`가 `~/.local/bin/gh`에 설치되어 있습니다 (PATH에 없으면 전체 경로로 실행).
- 잘못 올렸으면 `gh release delete v0.0.2 --cleanup-tag`로 릴리스와 태그를 함께 지울 수 있습니다.

그 밖의 방법:
- **파일 직접 공유:** `.vsix` 파일을 메신저 등으로 보내고 각자 위 설치 명령으로 설치합니다.
- **Marketplace에 공개:** `package.json`의 `publisher`를 실제 publisher ID로 바꾸고 → Azure DevOps에서 PAT를 발급받아 `npx vsce login <publisher>` → `npx vsce publish` 순서로 진행합니다.

### 번들러(esbuild)를 안 쓰는 이유 / 써야 할 때

지금은 **런타임 의존성이 하나도 없습니다** (Node 내장 모듈과 `vscode`만 사용). 그래서 `tsc` 결과물 4개 파일만 `.vsix`에 들어가고(약 13KB), 번들러가 필요 없습니다.

`npm install <패키지>`로 **런타임 의존성**(`dependencies`)을 추가하게 되면 둘 중 하나를 고르세요.

- **A. 간단한 방법:** `.vscodeignore`에서 `node_modules/**` 줄을 삭제합니다. `vsce`가 `dependencies`만 골라서 넣어줍니다 (용량이 커질 수 있음).
- **B. 권장 방법 (esbuild로 하나의 파일로 번들):**
  ```bash
  npm i -D esbuild
  ```
  `package.json`의 `scripts`를 이렇게 바꿉니다. 출력 경로가 같아서 `main`은 그대로 두면 됩니다.
  ```json
  "compile": "tsc -p ./ --noEmit && esbuild src/extension.ts --bundle --outfile=out/extension.js --external:vscode --format=cjs --platform=node --sourcemap",
  "watch": "esbuild src/extension.ts --bundle --outfile=out/extension.js --external:vscode --format=cjs --platform=node --sourcemap --watch"
  ```
  `.vscodeignore`의 `node_modules/**`는 그대로 둡니다 (번들 안에 이미 포함됨).
  esbuild watch는 tsc 형식으로 출력하지 않으므로 `.vscode/tasks.json`의 `problemMatcher`는 `[]`로 바꾸세요.

---

## 7. 아이콘 지정

### 확장 아이콘 (확장 목록 · 상세 화면 · Marketplace)

1. **PNG** 이미지를 준비합니다. 최소 128×128이고, 레티나 화면을 생각하면 256×256을 권장합니다.
   **SVG는 쓸 수 없습니다.** `vsce package`가 `SVGs can't be used as icons` 오류를 냅니다.
2. `images/icon.png`에 저장합니다 (폴더/파일 이름은 자유).
3. `package.json` **최상위**(`contributes` 안이 아님)에 추가합니다.
   ```json
   "icon": "images/icon.png",
   ```
4. `npx vsce ls`로 `images/icon.png`가 목록에 있는지 확인합니다. `.vscodeignore`에 걸리면 빠집니다. 그다음 `npm run package`를 실행합니다.
5. 설치 후 확장 탭에서 확인합니다. 같은 버전을 다시 설치하면 예전 아이콘이 캐시되어 보일 수 있으니, 버전을 올리거나 `--force`로 재설치한 뒤 **Reload Window**를 실행하세요.

선택 사항: Marketplace 상세 페이지 상단 배너 색
```json
"galleryBanner": { "color": "#20232a", "theme": "dark" }
```

### 메뉴 / 명령 아이콘

- **우클릭(컨텍스트) 메뉴에는 아이콘이 표시되지 않습니다.** 지금의 `React 템플릿 생성` 메뉴는 텍스트만 나옵니다.
- 아이콘이 보이는 곳은 **툴바 버튼**입니다 (탐색기 상단 `view/title`, 에디터 우측 상단 `editor/title`의 `navigation` 그룹).
  명령에 VS Code 내장 아이콘(codicon)을 `$(이름)` 형식으로 지정합니다.
  ```jsonc
  // contributes.commands — 기존 항목에 icon만 추가
  { "command": "reactTemplate.create", "title": "템플릿 생성...", "category": "React Template", "icon": "$(file-add)" }

  // contributes.menus — 탐색기 상단 툴바에 버튼 추가
  "view/title": [
    { "command": "reactTemplate.create", "when": "view == workbench.explorer.fileView", "group": "navigation" }
  ]
  ```
  툴바 버튼으로 실행하면 폴더 정보가 넘어오지 않으므로, 활성 에디터의 폴더나 워크스페이스 루트에 생성됩니다 (`resolveTargetDir()`).
  사용할 수 있는 아이콘 이름은 아래 참고 문서의 codicon 목록에서 찾을 수 있습니다.
- 자동완성 목록에서 스니펫 옆에 보이는 아이콘은 `extension.ts`의 `vscode.CompletionItemKind.Snippet`입니다. VS Code가 정해 둔 종류 중에서만 고를 수 있습니다.

---

## 8. 디버깅 · 확인 방법

### F5로 실행
1. 이 폴더를 VS Code로 열고 **F5**를 누릅니다 → **[Extension Development Host]** 창이 새로 뜹니다.
2. 그 창에서 아무 React 프로젝트 폴더나 열고 기능을 시험합니다.
3. 코드를 고치면 watch가 자동으로 컴파일합니다 → 개발 호스트 창에서 **Developer: Reload Window**(`Cmd+R`)를 실행합니다.
4. `src/*.ts`에 브레이크포인트를 걸 수 있습니다 (소스맵 사용). `console.log` 출력은 원래 창의 **디버그 콘솔**에 나옵니다.

### 수동 확인 체크리스트
- [ ] 탐색기에서 폴더 우클릭 → `React 템플릿 생성` → 6종이 모두 생성되는지
- [ ] `@author`가 git 이름으로 들어가는지, `@created-date`가 오늘 날짜인지
- [ ] 같은 이름으로 다시 만들면 "이미 존재하는 파일" 오류가 나고 덮어쓰지 않는지
- [ ] `.tsx`에서 `rcomp`, `.ts`에서 `rhook` 스니펫이 뜨고, 이름이 파일명으로 채워지는지
- [ ] `.ts` 파일에서는 `rpage`/`rwidget`/`rcomp`가 **안** 뜨는지
- [ ] 에디터 우클릭 → `수정 이력(@history) 추가` → 표 맨 아래에 열이 맞는 한 줄이 추가되는지

### 템플릿 결과만 빠르게 보기 (VS Code 없이)
`templates.ts`가 vscode에 의존하지 않기 때문에 컴파일 후 node로 바로 출력해 볼 수 있습니다.
```bash
npm run compile && node -e "
const t = require('./out/templates.js');
const d = t.TEMPLATES.find(x => x.kind === 'component');
console.log(d.render({ name: 'UserCard', pascal: 'UserCard', description: '설명', author: '홍길동', date: '2026-12-16' }));
"
```

### 문제가 생겼을 때

| 증상 | 확인할 곳 |
| --- | --- |
| 우클릭 메뉴에 안 보임 | `package.json`의 `menus`, `when` 조건 / 설치 후 창을 다시 로드했는지 |
| 메뉴를 누르면 "command not found" | `TEMPLATES[].command`와 `package.json`의 명령 ID가 같은지 / `out/`이 최신인지 (컴파일 했는지) |
| `@author`가 OS 계정명으로 나옴 | 해당 폴더에서 `git config user.name`이 비어 있음 → git 설정을 하거나 VS Code 설정 `reactTemplate.author` 입력 |
| 스니펫이 안 뜸 | 에디터 우측 하단 언어 모드가 TypeScript / TypeScript React인지, `.` 바로 뒤가 아닌지 |
| 확장 오류 로그를 보고 싶음 | 출력(Output) 패널 → **Extension Host** 선택 / **Developer: Show Running Extensions** / **Developer: Toggle Developer Tools** |
| `vsce package` 실패 | 오류 메시지 확인. 자주 나는 것: `@types/vscode` > `engines.vscode`, README에 상대 경로 링크/이미지 (`repository` 필드 없으면 실패) |

---

## 9. 참고 문서

- VS Code 확장 API: https://code.visualstudio.com/api/references/vscode-api
- `package.json` 필드 (`icon`, `galleryBanner` 등): https://code.visualstudio.com/api/references/extension-manifest
- codicon 아이콘 목록 (`$(file-add)` 등): https://code.visualstudio.com/api/references/icons-in-labels#icon-listing
- `package.json` contributes (명령/메뉴/설정): https://code.visualstudio.com/api/references/contribution-points
- 메뉴 `when` 조건: https://code.visualstudio.com/api/references/when-clause-contexts
- 스니펫 문법 (`$1`, `${1:기본값}`, 변환식): https://code.visualstudio.com/docs/editor/userdefinedsnippets#_snippet-syntax
- 패키징/배포 (vsce): https://code.visualstudio.com/api/working-with-extensions/publishing-extension
- 번들링 (esbuild): https://code.visualstudio.com/api/working-with-extensions/bundling-extension
