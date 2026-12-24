import { execFile } from 'child_process';
import * as os from 'os';

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { value: string; at: number }>();

/** cwd 기준 `git config user.name` (레포 로컬 설정 > 글로벌 설정). 없으면 빈 문자열 */
export async function gitUserName(cwd: string): Promise<string> {
  const hit = cache.get(cwd);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return hit.value;
  }

  const value = await new Promise<string>((resolve) => {
    execFile('git', ['config', 'user.name'], { cwd, timeout: 3000 }, (err, stdout) => {
      resolve(err ? '' : stdout.trim());
    });
  });

  cache.set(cwd, { value, at: Date.now() });
  return value;
}

function osUserName(): string {
  try {
    return os.userInfo().username;
  } catch {
    return '';
  }
}

/** @author 값: 설정값 > git user.name > OS 사용자명 */
export async function resolveAuthor(cwd: string, override?: string): Promise<string> {
  const fromSetting = override?.trim();
  if (fromSetting) {
    return fromSetting;
  }
  return (await gitUserName(cwd)) || osUserName();
}

/** 오늘 날짜 (로컬 시간) YYYY-MM-DD */
export function today(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
