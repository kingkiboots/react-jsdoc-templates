import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { resolveAuthor, today } from './meta';
import { buildSnippet } from './snippet';
import { historyRow, isIdentifier, SNIPPETS, TEMPLATES, toPascal, type TemplateDef } from './templates';

/**
 * 코드에서 executeCommand(명령ID, 폴더Uri, { name, description })로 호출할 때 입력창을 건너뛰기 위한 옵션.
 * (키바인딩 args는 첫 번째 인자로 들어오므로 이 옵션으로는 전달되지 않음)
 */
interface CreateOptions {
  name?: string;
  description?: string;
}

export function activate(context: vscode.ExtensionContext): void {
  for (const def of TEMPLATES) {
    context.subscriptions.push(
      vscode.commands.registerCommand(def.command, (uri?: unknown, options?: unknown) =>
        createFromTemplate(def, asUri(uri), asOptions(options)),
      ),
    );
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('reactTemplate.create', async (uri?: unknown) => {
      const picked = await vscode.window.showQuickPick(
        TEMPLATES.map((def) => ({ label: def.label, description: `${def.prefix} · ${def.ext}`, def })),
        { title: '생성할 템플릿 선택' },
      );
      if (picked) {
        await createFromTemplate(picked.def, asUri(uri));
      }
    }),
    vscode.commands.registerCommand('reactTemplate.addHistory', addHistory),
    vscode.languages.registerCompletionItemProvider(
      [{ language: 'typescript' }, { language: 'typescriptreact' }],
      { provideCompletionItems },
    ),
  );
}

export function deactivate(): void {}

// ---------------------------------------------------------------------------
// 파일 생성 (탐색기 우클릭 / 명령 팔레트)
// ---------------------------------------------------------------------------

async function createFromTemplate(def: TemplateDef, uri?: vscode.Uri, opts: CreateOptions = {}): Promise<void> {
  try {
    const dir = await resolveTargetDir(uri);
    if (!dir) {
      vscode.window.showErrorMessage('파일을 만들 폴더를 찾지 못했습니다. 탐색기에서 폴더를 우클릭해 실행해 주세요.');
      return;
    }

    const rawName =
      opts.name ??
      (await vscode.window.showInputBox({
        title: `${def.label} 생성`,
        prompt: `위치: ${vscode.workspace.asRelativePath(dir)}`,
        placeHolder: `이름 (예: ${def.defaultName})`,
        validateInput: (value) => {
          if (!value.trim()) {
            return undefined;
          }
          const name = def.normalize(value);
          return isIdentifier(name)
            ? { message: `생성될 파일: ${name}${def.ext}`, severity: vscode.InputBoxValidationSeverity.Info }
            : '사용할 수 없는 이름입니다.';
        },
      }));
    if (!rawName?.trim()) {
      return;
    }

    const name = def.normalize(rawName);
    if (!isIdentifier(name)) {
      vscode.window.showErrorMessage(`사용할 수 없는 이름입니다: ${rawName}`);
      return;
    }

    const description =
      opts.description ??
      (await vscode.window.showInputBox({
        title: `${def.label} 생성 — ${name}`,
        prompt: '@description 에 들어갈 설명 (비워둬도 됩니다)',
        placeHolder: '예: 사용자 프로필을 보여주는 카드',
      }));
    if (description === undefined) {
      return;
    }

    const target = vscode.Uri.joinPath(dir, `${name}${def.ext}`);
    if (await exists(target)) {
      vscode.window.showErrorMessage(`이미 존재하는 파일입니다: ${vscode.workspace.asRelativePath(target)}`);
      return;
    }

    const author = await resolveAuthor(localDir(dir), authorSetting());
    const content = def.render({
      name,
      pascal: toPascal(name),
      description: description.trim(),
      author,
      date: today(),
    });

    await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(content));
    await vscode.window.showTextDocument(target);
  } catch (err) {
    vscode.window.showErrorMessage(`템플릿 생성 실패: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 우클릭한 대상이 파일이면 그 파일의 폴더, 없으면 활성 에디터의 폴더 → 첫 워크스페이스 폴더 */
async function resolveTargetDir(uri?: vscode.Uri): Promise<vscode.Uri | undefined> {
  const activeDoc = vscode.window.activeTextEditor?.document;
  const base =
    uri ?? (activeDoc && !activeDoc.isUntitled ? activeDoc.uri : undefined) ?? vscode.workspace.workspaceFolders?.[0]?.uri;
  if (!base) {
    return undefined;
  }

  try {
    const stat = await vscode.workspace.fs.stat(base);
    return stat.type & vscode.FileType.Directory ? base : vscode.Uri.joinPath(base, '..');
  } catch {
    return undefined;
  }
}

async function exists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 스니펫 (rpage, rwidget, rcomp, rhook, rapi, rtype, rdoc)
// ---------------------------------------------------------------------------

async function provideCompletionItems(
  document: vscode.TextDocument,
  position: vscode.Position,
): Promise<vscode.CompletionItem[] | undefined> {
  // obj.| 처럼 멤버 접근 중에는 띄우지 않음
  const start = document.getWordRangeAtPosition(position)?.start ?? position;
  if (start.character > 0 && document.lineAt(start.line).text[start.character - 1] === '.') {
    return undefined;
  }

  const author = await resolveAuthor(documentDir(document), authorSetting());
  const date = today();
  const baseName = nameFromDocument(document);

  return SNIPPETS.filter((s) => s.languages.includes(document.languageId)).map((s) => {
    const normalized = baseName ? s.normalize(baseName) : '';
    const name = isIdentifier(normalized) ? normalized : s.defaultName;

    const item = new vscode.CompletionItem({ label: s.prefix, description: s.label }, vscode.CompletionItemKind.Snippet);
    item.insertText = new vscode.SnippetString(buildSnippet(s.render, name, author, date));
    item.detail = `${s.label} 템플릿`;
    item.documentation = new vscode.MarkdownString().appendCodeblock(
      s.render({ name, pascal: toPascal(name), description: '설명', author, date }),
      s.previewLang,
    );
    return item;
  });
}

/** UserCard.tsx → UserCard, user.types.ts → user, UserCard/index.tsx → UserCard */
function nameFromDocument(document: vscode.TextDocument): string {
  if (document.isUntitled) {
    return '';
  }
  const parsed = path.parse(document.uri.path);
  const base = parsed.name.split('.')[0];
  return base === 'index' ? path.posix.basename(parsed.dir) : base;
}

// ---------------------------------------------------------------------------
// 수정 이력 추가 (@history 표에 한 줄 추가)
// ---------------------------------------------------------------------------

/** @param presetNote 코드/키바인딩에서 호출할 때 입력창 대신 쓸 내용 (에디터 메뉴에서는 Uri가 넘어오므로 무시) */
async function addHistory(presetNote?: unknown): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    return;
  }
  const doc = editor.document;

  // 커서 위쪽에서 가장 가까운 @history → 없으면 파일 처음부터 찾기
  let historyLine = -1;
  for (let i = editor.selection.active.line; i >= 0 && historyLine < 0; i--) {
    if (doc.lineAt(i).text.includes('@history')) historyLine = i;
  }
  for (let i = 0; i < doc.lineCount && historyLine < 0; i++) {
    if (doc.lineAt(i).text.includes('@history')) historyLine = i;
  }

  let closeLine = -1;
  for (let i = historyLine + 1; historyLine >= 0 && i < doc.lineCount; i++) {
    if (doc.lineAt(i).text.includes('*/')) {
      closeLine = i;
      break;
    }
  }
  if (historyLine < 0 || closeLine < 0) {
    vscode.window.showErrorMessage('이 파일에서 @history 가 있는 JSDoc을 찾지 못했습니다.');
    return;
  }

  const note =
    typeof presetNote === 'string'
      ? presetNote
      : await vscode.window.showInputBox({
          title: '수정 이력 추가',
          prompt: 'NOTE 에 들어갈 수정 내용',
          placeHolder: '예: 로딩 상태 추가',
        });
  if (!note?.trim()) {
    return;
  }

  const author = await resolveAuthor(documentDir(doc), authorSetting());
  const closeText = doc.lineAt(closeLine).text;
  const prefix = `${closeText.slice(0, closeText.indexOf('*/'))}* `;
  await editor.edit((edit) => {
    edit.insert(new vscode.Position(closeLine, 0), `${prefix}${historyRow(today(), author, note.trim())}\n`);
  });
}

// ---------------------------------------------------------------------------
// 공통
// ---------------------------------------------------------------------------

function authorSetting(): string {
  return vscode.workspace.getConfiguration('reactTemplate').get<string>('author', '');
}

/** git 명령을 실행할 로컬 디렉터리 (로컬 폴더가 아니면 워크스페이스 → 홈) */
function localDir(dir?: vscode.Uri): string {
  if (dir?.scheme === 'file') {
    return dir.fsPath;
  }
  return vscode.workspace.workspaceFolders?.find((f) => f.uri.scheme === 'file')?.uri.fsPath ?? os.homedir();
}

function documentDir(document: vscode.TextDocument): string {
  return localDir(document.isUntitled ? undefined : vscode.Uri.joinPath(document.uri, '..'));
}

function asUri(value: unknown): vscode.Uri | undefined {
  return value instanceof vscode.Uri ? value : undefined;
}

function asOptions(value: unknown): CreateOptions {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as CreateOptions) : {};
}
