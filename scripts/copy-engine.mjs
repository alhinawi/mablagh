// scripts/copy-engine.mjs — بياخد المحرك من src لـ assets عشان الصفحة تحمّله
import { readFileSync, writeFileSync } from 'node:fs';

const src = new URL('../src/tafqeet.js', import.meta.url);
const out = new URL('../assets/tafqeet.js', import.meta.url);

const banner = '/* تم توليد الملف ده من src/tafqeet.js — متعدّلوش بإيدك */\n';
writeFileSync(out, banner + readFileSync(src, 'utf8'));
console.log('assets/tafqeet.js محدّث');
