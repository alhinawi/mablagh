// scripts/dist.mjs — يجهّز مجلد dist فيه الموقع بس (من غير node_modules)
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const out = join(root, 'dist');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const files = ['index.html', '404.html', 'sw.js', 'favicon.svg', 'apple-touch-icon.png', 'og.png'];
for (const f of files) {
  const from = join(root, f);
  if (!existsSync(from)) throw new Error('ناقص: ' + f);
  cpSync(from, join(out, f));
}
cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });

console.log('dist جاهز');
