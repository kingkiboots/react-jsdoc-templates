/**
 * 템플릿 정의. 생성되는 코드 모양을 바꾸려면 이 파일만 수정하면 됩니다.
 * (vscode API에 의존하지 않는 순수 모듈)
 */

export type TemplateKind = 'page' | 'widget' | 'component' | 'hook' | 'api' | 'type';

export interface TemplateVars {
  /** 정규화된 이름 (예: UserCard, useAuth, getUser) */
  name: string;
  /** name의 PascalCase 버전 (API 요청/응답 타입명 등에 사용) */
  pascal: string;
  description: string;
  author: string;
  /** YYYY-MM-DD */
  date: string;
}

/** 스니펫으로 쓸 수 있는 템플릿 */
export interface SnippetSource {
  /** 스니펫 접두어 (예: rcomp) */
  prefix: string;
  label: string;
  /** 스니펫이 노출될 언어 ID */
  languages: string[];
  /** 파일명에서 이름을 못 얻을 때 쓰는 기본 이름 */
  defaultName: string;
  /** 사용자 입력을 해당 종류의 이름 규칙에 맞게 변환 */
  normalize: (raw: string) => string;
  render: (v: TemplateVars) => string;
  /** 미리보기 코드블록 언어 */
  previewLang: 'ts' | 'tsx';
}

/** 파일로 생성할 수 있는 템플릿 */
export interface TemplateDef extends SnippetSource {
  kind: TemplateKind;
  /** package.json의 command ID */
  command: string;
  ext: '.ts' | '.tsx';
}

// ---------------------------------------------------------------------------
// JSDoc 헤더
// ---------------------------------------------------------------------------

/** 한글/한자/전각 문자는 고정폭 폰트에서 2칸을 차지 */
const isWide = (cp: number): boolean =>
  (cp >= 0x1100 && cp <= 0x115f) ||
  (cp >= 0x2e80 && cp <= 0xa4cf) ||
  (cp >= 0xac00 && cp <= 0xd7a3) ||
  (cp >= 0xf900 && cp <= 0xfaff) ||
  (cp >= 0xfe30 && cp <= 0xfe4f) ||
  (cp >= 0xff00 && cp <= 0xff60) ||
  (cp >= 0xffe0 && cp <= 0xffe6) ||
  (cp >= 0x20000 && cp <= 0x3fffd);

const displayWidth = (s: string): number => [...s].reduce((w, ch) => w + (isWide(ch.codePointAt(0)!) ? 2 : 1), 0);

/** 표시 폭 기준으로 오른쪽을 공백으로 채움 (최소 1칸) */
const padDisplay = (s: string, width: number): string => s + ' '.repeat(Math.max(1, width - displayWidth(s)));

/** @history 표의 열 너비 */
const HISTORY_COL = { date: 18, author: 19 } as const;
const HISTORY_RULE = '='.repeat(59);
const HISTORY_SEP = '-'.repeat(59);

/** @history 표의 한 줄 (앞의 " * " 제외) */
export const historyRow = (date: string, author: string, note: string): string =>
  `${padDisplay(date, HISTORY_COL.date)}${padDisplay(author, HISTORY_COL.author)}${note}`;

/**
 * 모든 템플릿 위에 붙는 JSDoc. 태그 순서/구성을 바꾸려면 여기만 수정하면 됩니다.
 *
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
export function buildJsDoc(v: Pick<TemplateVars, 'name' | 'description' | 'author' | 'date'>): string {
  const fields: Array<[tag: string, value: string]> = [
    ['author', v.author],
    ['name', v.name],
    ['description', v.description],
    ['created-date', v.date],
  ];
  return [
    '/**',
    ...fields.map(([tag, value]) => (value ? ` * @${tag}: ${value}` : ` * @${tag}:`)),
    ' * @history:',
    ` * ${HISTORY_RULE}`,
    ` * ${historyRow('DATE', 'AUTHOR', 'NOTE')}`,
    ` * ${HISTORY_SEP}`,
    ` * ${historyRow(v.date, v.author, '최초 생성')}`,
    ' */',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// 이름 변환
// ---------------------------------------------------------------------------

const stripExt = (raw: string): string => raw.trim().replace(/\.(tsx?|jsx?)$/, '');

const words = (raw: string): string[] => stripExt(raw).split(/[^A-Za-z0-9$]+/).filter(Boolean);

const upperFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/** user-profile / user_profile / userProfile → UserProfile */
export const toPascal = (raw: string): string => words(raw).map(upperFirst).join('');

/** user-profile / UserProfile → userProfile */
export const toCamel = (raw: string): string => lowerFirst(toPascal(raw));

/** auth / Auth / useAuth / use-auth → useAuth */
export const toHookName = (raw: string): string => {
  const camel = toCamel(raw);
  return /^use[A-Z0-9]/.test(camel) ? camel : `use${upperFirst(camel)}`;
};

export const isIdentifier = (name: string): boolean => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name);

// ---------------------------------------------------------------------------
// 템플릿 본문
// ---------------------------------------------------------------------------

const UI_LANGS = ['typescriptreact'];
const TS_LANGS = ['typescript', 'typescriptreact'];

export const TEMPLATES: TemplateDef[] = [
  {
    kind: 'page',
    command: 'reactTemplate.createPage',
    prefix: 'rpage',
    label: '페이지 (Page)',
    ext: '.tsx',
    previewLang: 'tsx',
    languages: UI_LANGS,
    defaultName: 'MainPage',
    normalize: toPascal,
    render: (v) => `${buildJsDoc(v)}
const ${v.name} = () => {
  return (
    <main>
      <h1>${v.name}</h1>
    </main>
  );
};

export default ${v.name};
`,
  },
  {
    kind: 'widget',
    command: 'reactTemplate.createWidget',
    prefix: 'rwidget',
    label: '위젯 (Widget)',
    ext: '.tsx',
    previewLang: 'tsx',
    languages: UI_LANGS,
    defaultName: 'MyWidget',
    normalize: toPascal,
    render: (v) => `interface ${v.name}Props {
  className?: string;
}

${buildJsDoc(v)}
const ${v.name} = ({ className }: ${v.name}Props) => {
  return (
    <section className={className}>
      <h2>${v.name}</h2>
    </section>
  );
};

export default ${v.name};
`,
  },
  {
    kind: 'component',
    command: 'reactTemplate.createComponent',
    prefix: 'rcomp',
    label: '컴포넌트 (Component)',
    ext: '.tsx',
    previewLang: 'tsx',
    languages: UI_LANGS,
    defaultName: 'MyComponent',
    normalize: toPascal,
    render: (v) => `import type { ReactNode } from 'react';

interface ${v.name}Props {
  children?: ReactNode;
}

${buildJsDoc(v)}
const ${v.name} = ({ children }: ${v.name}Props) => {
  return <div>{children}</div>;
};

export default ${v.name};
`,
  },
  {
    kind: 'hook',
    command: 'reactTemplate.createHook',
    prefix: 'rhook',
    label: '커스텀 훅 (Hook)',
    ext: '.ts',
    previewLang: 'ts',
    languages: TS_LANGS,
    defaultName: 'useCustomHook',
    normalize: toHookName,
    render: (v) => `import { useState } from 'react';

${buildJsDoc(v)}
export const ${v.name} = () => {
  const [state, setState] = useState<unknown>(null);

  return { state, setState };
};
`,
  },
  {
    kind: 'api',
    command: 'reactTemplate.createApi',
    prefix: 'rapi',
    label: 'API 함수',
    ext: '.ts',
    previewLang: 'ts',
    languages: TS_LANGS,
    defaultName: 'fetchData',
    normalize: toCamel,
    render: (v) => `export interface ${v.pascal}Request {
  // TODO: 요청 파라미터 정의
}

export interface ${v.pascal}Response {
  // TODO: 응답 데이터 정의
}

${buildJsDoc(v)}
export const ${v.name} = async (params: ${v.pascal}Request): Promise<${v.pascal}Response> => {
  const response = await fetch('/api/TODO', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error(\`[${v.name}] \${response.status} \${response.statusText}\`);
  }

  return response.json();
};
`,
  },
  {
    kind: 'type',
    command: 'reactTemplate.createType',
    prefix: 'rtype',
    label: '타입 (Type)',
    ext: '.ts',
    previewLang: 'ts',
    languages: TS_LANGS,
    defaultName: 'MyType',
    normalize: toPascal,
    render: (v) => `${buildJsDoc(v)}
export interface ${v.name} {
  // TODO: 필드 정의
}
`,
  },
];

/** JSDoc 헤더만 삽입하는 스니펫 (기존 코드 위에 붙일 때) */
export const JSDOC_SNIPPET: SnippetSource = {
  prefix: 'rdoc',
  label: 'JSDoc 헤더',
  previewLang: 'ts',
  languages: TS_LANGS,
  defaultName: 'Name',
  normalize: stripExt,
  render: (v) => `${buildJsDoc(v)}\n`,
};

export const SNIPPETS: SnippetSource[] = [...TEMPLATES, JSDOC_SNIPPET];
