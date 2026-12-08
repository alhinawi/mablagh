/* تم توليد الملف ده من src/tafqeet.js — متعدّلوش بإيدك */
/*
 * tafqeet.js — كتابة المبالغ بالحروف العربية
 * Arabic amount-in-words engine (Egyptian cheque style).
 *
 * Conventions (see the page's small print):
 *  - "فقط … لا غير" is the cheque frame and is added by the UI, not here.
 *  - Counted noun after 3–10 is plural genitive  → ثلاثة جنيهات
 *  - after 11–99 singular accusative             → خمسون جنيهاً
 *  - after 100 / 1000 / 10^6 (exact multiples)   → مائة جنيه، ألف جنيه
 *  - dual nouns in construct drop the ن          → ألفا جنيه، مئتا ألف
 *  - the scale word after 11–99 drops its tanween
 *    when the counted noun follows                → خمسون ألف جنيه
 */

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
const TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const TEENS = [
  'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر',
  'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر',
];
const HUNDREDS = [
  '', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة',
  'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة',
];

// المئتان في الإضافة: مئتا ألف
function hundredConstruct(h) {
  return h === 2 ? 'مئتا' : HUNDREDS[h];
}

// المقاييس: k = 1 ألف، 2 مليون، 3 مليار
const SCALES = [
  null,
  { sing: 'ألف', dual: 'ألفان', dualCons: 'ألفا', plural: 'آلاف', acc: 'ألفاً' },
  { sing: 'مليون', dual: 'مليونان', dualCons: 'مليونا', plural: 'ملايين', acc: 'مليوناً' },
  { sing: 'مليار', dual: 'ملياران', dualCons: 'مليارا', plural: 'مليارات', acc: 'ملياراً' },
];

export const CURRENCIES = {
  EGP: {
    label: 'جنيه مصري',
    code: 'EGP',
    sing: 'جنيه', dual: 'جنيهان', plural: 'جنيهات', acc: 'جنيهاً',
    frac: { label: 'قرش', sing: 'قرش', dual: 'قرشان', plural: 'قروش', acc: 'قرشاً' },
  },
  USD: {
    label: 'دولار أمريكي',
    code: 'USD',
    sing: 'دولار', dual: 'دولاران', plural: 'دولارات', acc: 'دولاراً',
    frac: { label: 'سنت', sing: 'سنت', dual: 'سنتان', plural: 'سنتات', acc: 'سنتاً' },
  },
  EUR: {
    label: 'يورو',
    code: 'EUR',
    sing: 'يورو', dual: 'يوروان', plural: 'يورو', acc: 'يورو',
    frac: { label: 'سنت', sing: 'سنت', dual: 'سنتان', plural: 'سنتات', acc: 'سنتاً' },
  },
  SAR: {
    label: 'ريال سعودي',
    code: 'SAR',
    sing: 'ريال', dual: 'ريالان', plural: 'ريالات', acc: 'ريالاً',
    frac: { label: 'هللة', sing: 'هللة', dual: 'هللتان', plural: 'هللات', acc: 'هللة' },
  },
  AED: {
    label: 'درهم إماراتي',
    code: 'AED',
    sing: 'درهم', dual: 'درهمان', plural: 'دراهم', acc: 'درهماً',
    frac: { label: 'فلس', sing: 'فلس', dual: 'فلسان', plural: 'فلوس', acc: 'فلساً' },
  },
};

export const MAX_AMOUNT = 999999999999.99;

// 1..99 بالحروف، من غير معدود
export function smallWords(n) {
  if (n < 1 || n > 99) throw new RangeError('smallWords: 1..99 only');
  if (n <= 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u === 0 ? TENS[t] : ONES[u] + ' و' + TENS[t];
}

// مجموعة من ثلاث خانات مع كلمة المقياس (ألف/مليون/مليار).
// noun: العملة اللي بعد المجموعة، لو المجموعة هي الأخيرة في المبلغ.
function groupWithScale(n, k, noun) {
  const s = SCALES[k];
  const h = Math.floor(n / 100);
  const r = n % 100;
  // مئتا ألف / مائة ألف — المئات وحدها قبل المقياس
  if (h && r === 0) {
    let out = hundredConstruct(h) + ' ' + s.sing;
    if (noun) out += ' ' + noun.sing;
    return out;
  }
  const parts = [];
  if (h) parts.push(HUNDREDS[h]);
  if (r === 1) parts.push(s.sing);
  else if (r === 2) parts.push(noun ? s.dualCons : s.dual);
  else if (r >= 3 && r <= 10) parts.push(ONES[r] + ' ' + s.plural);
  else if (r >= 11) parts.push(smallWords(r) + ' ' + (noun ? s.sing : s.acc));
  if (noun) parts[parts.length - 1] += ' ' + noun.sing;
  return parts.join(' و');
}

// الآحاد (1..999) مع كلمة العملة: 1..999
function unitsWithNoun(u, c) {
  if (u === 1) return c.sing + ' واحد';
  if (u === 2) return c.dual;
  const h = Math.floor(u / 100);
  const r = u % 100;
  if (r === 0) return hundredConstruct(h) + ' ' + c.sing;
  const parts = [];
  if (h) parts.push(HUNDREDS[h]);
  if (r === 1) parts.push(c.sing + ' واحد');
  else if (r === 2) parts.push(c.dual);
  else if (r <= 10) parts.push(ONES[r] + ' ' + c.plural);
  else parts.push(smallWords(r) + ' ' + c.acc);
  return parts.join(' و');
}

// القروش/السنات: 1..99
export function fractionWords(f, frac) {
  if (f < 1 || f > 99) throw new RangeError('fractionWords: 1..99 only');
  if (f === 1) return frac.sing + ' واحد';
  if (f === 2) return frac.dual;
  if (f <= 10) return ONES[f] + ' ' + frac.plural;
  return smallWords(f) + ' ' + frac.acc;
}

// المبلغ الصحيح بالحروف، من غير العملة (بيستخدم في الاختبارات)
export function integerWords(n) {
  if (n === 0) return 'صفر';
  if (!Number.isInteger(n) || n < 0 || n > 999999999999) throw new RangeError('out of range');
  const g = [
    n % 1000,
    Math.floor(n / 1000) % 1000,
    Math.floor(n / 1e6) % 1000,
    Math.floor(n / 1e9) % 1000,
  ];
  const parts = [];
  for (let k = 3; k >= 1; k--) if (g[k] > 0) parts.push(groupWithScale(g[k], k, null));
  if (g[0] > 0) parts.push(unitsBare(g[0]));
  return parts.join(' و');
}

function unitsBare(u) {
  const h = Math.floor(u / 100);
  const r = u % 100;
  if (r === 0) return HUNDREDS[h];
  const parts = [];
  if (h) parts.push(HUNDREDS[h]);
  parts.push(smallWords(r));
  return parts.join(' و');
}

/**
 * تفقيط مبلغ.
 * @param {number|string} amount المبلغ (رقم أو نص)
 * @param {string} code رمز العملة (EGP, USD, EUR, SAR, AED)
 * @param {{frame?: boolean}} [opts] frame: يضيف «فقط … لا غير»
 * @returns {string} المبلغ بالحروف
 */
export function tafqeet(amount, code = 'EGP', opts = {}) {
  const c = CURRENCIES[code];
  if (!c) throw new Error('عملة غير معروفة: ' + code);
  const { pounds, piasters } = splitAmount(amount);
  let out;
  if (pounds === 0 && piasters === 0) {
    out = 'صفر ' + c.sing;
  } else if (pounds === 0) {
    out = fractionWords(piasters, c.frac);
  } else {
    const g = [
      pounds % 1000,
      Math.floor(pounds / 1000) % 1000,
      Math.floor(pounds / 1e6) % 1000,
      Math.floor(pounds / 1e9) % 1000,
    ];
    const parts = [];
    for (let k = 3; k >= 1; k--) {
      if (g[k] > 0) {
        // العملة بتيجي بعد المجموعة الأخيرة بس
        const isLast = g[0] === 0 && !hasGroupAbove(g, k);
        parts.push(groupWithScale(g[k], k, isLast ? c : null));
      }
    }
    if (g[0] > 0) parts.push(unitsWithNoun(g[0], c));
    out = parts.join(' و');
    if (piasters > 0) out += ' و' + fractionWords(piasters, c.frac);
  }
  return opts.frame ? 'فقط ' + out + ' لا غير' : out;
}

function hasGroupAbove(g, k) {
  for (let i = k + 1; i <= 3; i++) if (g[i] > 0) return true;
  return false;
}

/** يفصل المبلغ إلى جنيهات وقروش (خانتين عشريتين، بالتقريب). */
export function splitAmount(amount) {
  let v = amount;
  if (typeof v === 'string') {
    v = v
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)) // ٠١٢٣٤٥٦٧٨٩
      .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0)) // ۰۱۲۳۴۵۶۷۸۹
      .replace(/[,\s_]/g, '')
      .replace(/٫/g, '.')
      .replace(/[^\d.]/g, '');
    if (v === '' || v === '.') return { pounds: 0, piasters: 0 };
  }
  const num = Number(v);
  if (!isFinite(num) || num < 0) return { pounds: 0, piasters: 0 };
  const cents = Math.round(num * 100);
  return { pounds: Math.floor(cents / 100), piasters: cents % 100 };
}
