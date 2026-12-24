import { toPascal, type TemplateVars } from './templates';

/** 템플릿 렌더링 후 스니펫 placeholder로 바꿀 표식 (escape 대상 문자가 없어야 함) */
const TOKEN = {
  name: '__TPL_NAME__',
  pascal: '__TPL_PASCAL__',
  description: '__TPL_DESC__',
} as const;

/** 스니펫 문법에서 특수문자인 \ $ } 를 이스케이프 */
const escape = (text: string): string => text.replace(/[\\$}]/g, '\\$&');

/**
 * 템플릿을 VS Code 스니펫 문자열로 변환.
 * - $1: 이름 (같은 이름이 쓰인 곳이 모두 함께 바뀜)
 * - $2: 설명
 * - $3: PascalCase 이름 (API 요청/응답 타입명). 변환(transform)은 Tab으로 넘어갈 때만
 *       적용돼서 바로 Esc 하면 소문자로 남기 때문에, 별도 placeholder로 둠
 */
export function buildSnippet(
  render: (v: TemplateVars) => string,
  defaultName: string,
  author: string,
  date: string,
): string {
  const text = render({
    name: TOKEN.name,
    pascal: TOKEN.pascal,
    description: TOKEN.description,
    author,
    date,
  });

  return escape(text)
    .split(TOKEN.name).join(`\${1:${escape(defaultName)}}`)
    .split(TOKEN.description).join('${2:설명}')
    .split(TOKEN.pascal).join(`\${3:${escape(toPascal(defaultName))}}`);
}
