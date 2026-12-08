// tests/parser.mjs — محلل عكسي: من الكلمات إلى رقم (للتحقق فقط)
import { CURRENCIES } from '../src/tafqeet.js';

const WORD = {
  'صفر': 0, 'واحد': 1, 'اثنان': 2, 'اثنا': 2, 'ثلاثة': 3, 'أربعة': 4, 'خمسة': 5, 'ستة': 6,
  'سبعة': 7, 'ثمانية': 8, 'تسعة': 9, 'عشرة': 10,
  'أحد عشر': 11, 'اثنا عشر': 12, 'ثلاثة عشر': 13, 'أربعة عشر': 14, 'خمسة عشر': 15,
  'ستة عشر': 16, 'سبعة عشر': 17, 'ثمانية عشر': 18, 'تسعة عشر': 19,
  'عشرون': 20, 'ثلاثون': 30, 'أربعون': 40, 'خمسون': 50, 'ستون': 60,
  'سبعون': 70, 'ثمانون': 80, 'تسعون': 90,
  'مائة': 100, 'مئتان': 200, 'مئتا': 200, 'ثلاثمائة': 300, 'أربعمائة': 400,
  'خمسمائة': 500, 'ستمائة': 600, 'سبعمائة': 700, 'ثمانمائة': 800, 'تسعمائة': 900,
};

const SCALE_WORD = {
  'ألف': 1e3, 'آلاف': 1e3, 'ألفاً': 1e3, 'ألفا': 1e3,
  'مليون': 1e6, 'ملايين': 1e6, 'مليوناً': 1e6, 'مليونا': 1e6,
  'مليار': 1e9, 'مليارات': 1e9, 'ملياراً': 1e9, 'مليارا': 1e9,
};
const DUAL_SCALE = { 'ألفان': 2e3, 'مليونان': 2e6, 'ملياران': 2e9 };
const DUAL_CONS = { 'ألفا': 2e3, 'مليونا': 2e6, 'مليارا': 2e9 };

function numberFromWords(tokens) {
  let sum = 0;
  for (let i = 0; i < tokens.length; i++) {
    const two = tokens[i] + ' ' + (tokens[i + 1] || '');
    if (WORD[two] !== undefined) { sum += WORD[two]; i++; continue; }
    if (WORD[tokens[i]] === undefined) {
      throw new Error('كلمة غير معروفة: "' + tokens[i] + '" في: ' + tokens.join(' '));
    }
    sum += WORD[tokens[i]];
  }
  return sum;
}

function chunkParts(chunk, curWords, dualWord) {
  let c = chunk;
  if (dualWord && c.trim() === dualWord) return { value: 2, scale: null };
  for (const w of curWords) c = c.split(w).join(' ');
  c = c.replace(/\s+/g, ' ').trim();
  if (c === '') return { value: 0, scale: null };
  if (DUAL_SCALE[c] !== undefined) return { value: DUAL_SCALE[c], scale: null };
  if (DUAL_CONS[c] !== undefined) return { value: DUAL_CONS[c], scale: null };
  const words = c.split(' ');
  const last = words[words.length - 1];
  if (SCALE_WORD[last] !== undefined) {
    const rest = words.slice(0, -1);
    const n = rest.length ? numberFromWords(rest) : 1;
    return { value: n, scale: SCALE_WORD[last] };
  }
  return { value: numberFromWords(words), scale: null };
}

// المقياس بيتوزع على الأجزاء اللي قبله: «مائة وخمسون ألف» = 150 ألف
function chunksTotal(chunks, curWords, dualWord) {
  const parts = chunks.map((ch) => chunkParts(ch, curWords, dualWord));
  let total = 0;
  for (let i = 0; i < parts.length; i++) {
    let scale = 1;
    for (let j = i; j < parts.length; j++) {
      if (parts[j].scale !== null) { scale = parts[j].scale; break; }
    }
    total += parts[i].value * (parts[i].scale === null ? scale : parts[i].scale);
  }
  return total;
}

const has = (chunk, word) => chunk.split(' ').includes(word);

export function parseTafqeet(text, code = 'EGP') {
  const cur = CURRENCIES[code];
  const byLength = (a) => a.slice().sort((x, y) => y.length - x.length);
  const curWords = byLength([cur.sing, cur.dual, cur.plural, cur.acc]);
  const fracWords = byLength([cur.frac.sing, cur.frac.dual, cur.frac.plural, cur.frac.acc]);
  const body = text.replace(/^فقط\s+/, '').replace(/\s+لا غير$/, '');
  // «واحد» مش واو عطف
  const chunks = body.replace(/ واحد/g, ' \u0001واحد').split(' و').map((c) => c.replace(/\u0001/g, ''));
  let pounds = 0;
  let piasters = 0;
  let buf = [];
  for (const ch of chunks) {
    buf.push(ch);
    if (fracWords.some((w) => has(ch, w))) {
      piasters += chunksTotal(buf, fracWords, cur.frac.dual);
      buf = [];
    } else if (curWords.some((w) => has(ch, w))) {
      pounds += chunksTotal(buf, curWords, cur.dual);
      buf = [];
    }
  }
  if (buf.length) pounds += chunksTotal(buf, curWords, cur.dual);
  return { pounds, piasters };
}
