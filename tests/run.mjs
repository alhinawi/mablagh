// tests/run.mjs — فحص المحرك: جدول متوقع + فحص عكسي + قواعد نحوية
// التشغيل: node tests/run.mjs

import { tafqeet, splitAmount } from '../src/tafqeet.js';
import { parseTafqeet } from './parser.mjs';
import { CASES, FRAME_CASES } from './cases.mjs';

let pass = 0;
const failures = [];
const counts = { table: 0, roundtrip: 0, grammar: 0, edge: 0 };

function check(label, actual, expected, group = 'edge') {
  counts[group] = (counts[group] || 0) + 1;
  if (actual === expected) pass++;
  else failures.push({ label, actual, expected });
}

/* ---------- 1) الجدول المتوقع (مكتوب باليد) ---------- */
for (const [amount, code, expected] of CASES) {
  check(`${amount} ${code}`, tafqeet(amount, code), expected, 'table');
}
for (const [amount, code, expected] of FRAME_CASES) {
  check(`صيغة الشيك ${amount} ${code}`, tafqeet(amount, code, { frame: true }), expected, 'table');
}

/* ---------- 2) فحص عكسي: الكلمات ترجع نفس الرقم ---------- */
function roundTrip(amount, code, group = 'roundtrip') {
  const text = tafqeet(amount, code);
  const want = splitAmount(amount);
  let got;
  try {
    got = parseTafqeet(text, code);
  } catch (e) {
    check(`${amount} ${code}`, `«${text}» → خطأ: ${e.message}`, `${want.pounds}/${want.piasters}`, group);
    return;
  }
  check(`${amount} ${code}`, `${got.pounds}/${got.piasters}`, `${want.pounds}/${want.piasters}`, group);
}

for (let n = 0; n <= 9999; n++) roundTrip(n, 'EGP');

const BIG = [
  100000, 123456, 1000000, 1000001, 2000000, 3000000, 123456789, 1000000000,
  2000000000, 999999999999, 0.01, 0.5, 1.99, 1234.56, 999999.99, 1000000.01,
  250000.75, 50000.25, 777777.77, 1000000000.99, 101000, 150000, 12500.5,
  11000, 20000, 11000000, 200000000, 3000000000, 11000000000,
];
for (const n of BIG) roundTrip(n, 'EGP');
for (const code of ['USD', 'EUR', 'SAR', 'AED']) {
  for (const n of [0, 1, 2, 3, 11, 100, 1000, 2000, 12345.67]) roundTrip(n, code);
}

/* ---------- 3) قواعد نحوية (أنماط ممنوعة) ---------- */
const FORBIDDEN = [
  [/و و/, 'واو عطف مكررة'],
  [/^و(?!احد)/, 'واو عطف في البداية'],
  [/و$/, 'واو عطف في النهاية'],
  [/ {2,}/, 'مسافتين'],
  [/\s$|^\s/, 'مسافة زايدة'],
  [/(ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة) (ألف|مليون|مليار)( |$)/, '٣–١٠ لازم معاها جمع (آلاف/ملايين/مليارات)'],
  [/(اثنان|اثنين) (ألف|مليون|مليار)( |$)/, 'المثنى لازم يكون ألفان/مليونان'],
  [/(ألفان|مليونان|ملياران|مئتان) (جنيه|دولار|يورو|ريال|درهم|قرش)/, 'المثنى في الإضافة لازم يفقد النون (ألفا جنيه)'],
  [/(ألفاً|مليوناً|ملياراً) (جنيه|دولار|يورو|ريال|درهم|قرش)/, 'التنوين لازم يتشال قبل المعدود'],
  [/(مائة|مئتان|مئتا|ثلاثمائة|أربعمائة|خمسمائة|ستمائة|سبعمائة|ثمانمائة|تسعمائة) (جنيهات|قروش|دولارات|ريالات|دراهم)/, 'بعد المئات المعدود مفرد'],
  [/(ألف|مليون|مليار) (جنيهات|قروش)/, 'بعد الألف والمليون المعدود مفرد'],
  [/صفر (جنيهات|قروش)/, 'صفر معاه مفرد'],
  [/undefined|NaN|null/, 'قيمة مش متعرّفة'],
];
const SCAN = [];
for (let n = 0; n <= 9999; n++) SCAN.push(n);
SCAN.push(...BIG, 1000000000, 1234567);
for (const n of SCAN) {
  const text = tafqeet(n, 'EGP');
  for (const [re, why] of FORBIDDEN) {
    if (re.test(text)) {
      check(`قاعدة: ${why}`, `«${text}»`, `«${n}» بدون ${re}`, 'grammar');
    } else {
      counts.grammar++;
      pass++;
    }
  }
}

/* ---------- 4) حالات حدّية ---------- */
check('حد أقصى', tafqeet(999999999999.99, 'EGP'),
  'تسعمائة وتسعة وتسعون ملياراً وتسعمائة وتسعة وتسعون مليوناً وتسعمائة وتسعة وتسعون ألفاً وتسعمائة وتسعة وتسعون جنيهاً وتسعة وتسعون قرشاً');
check('نص فاضي', tafqeet('', 'EGP'), 'صفر جنيه');
check('نص مش رقم', tafqeet('abc', 'EGP'), 'صفر جنيه');
check('تقريب عشري', tafqeet('2.999', 'EGP'), 'ثلاثة جنيهات');
check('أرقام عربية', tafqeet('١٢٣٤', 'EGP'), 'ألف ومئتان وأربعة وثلاثون جنيهاً');
check('فاصلة ألاف', tafqeet('1,250.50', 'EGP'), 'ألف ومئتان وخمسون جنيهاً وخمسون قرشاً');
check('صيغة الشيك', tafqeet(1234.5, 'EGP', { frame: true }),
  'فقط ألف ومئتان وأربعة وثلاثون جنيهاً وخمسون قرشاً لا غير');

/* ---------- التقرير ---------- */
const total = pass + failures.length;
const line = '='.repeat(64);
console.log('تفقيط — نتيجة الفحص');
console.log(line);
console.log(`جدول متوقع مكتوب باليد     : ${counts.table} حالة`);
console.log(`فحص عكسي (كلمات ← رقم)     : ${counts.roundtrip} حالة`);
console.log(`فحوصات القواعد النحوية     : ${counts.grammar} فحص`);
console.log(`حالات حدّية                 : ${counts.edge} حالة`);
console.log('-'.repeat(64));
console.log(`النتيجة: نجح ${pass} من ${total}`);
if (failures.length) {
  console.log(`\nفشل ${failures.length}:`);
  for (const f of failures.slice(0, 30)) {
    console.log(`  ✗ ${f.label}`);
    console.log(`     الناتج  : ${f.actual}`);
    console.log(`     المتوقع : ${f.expected}`);
  }
  if (failures.length > 30) console.log(`  ... و${failures.length - 30} غيرهم`);
  process.exitCode = 1;
} else {
  console.log('\nكل الحالات نجحت ✓');
}

console.log('\nأمثلة:');
for (const n of [0, 1, 2, 11, 100, 200, 1000, 2000, 3000, 11000, 100000, 1000000,
  2000000, 1000000000, 1234.5, 250.75]) {
  console.log(`  ${String(n).padStart(14)}  →  ${tafqeet(n, 'EGP')}`);
}
console.log(`  ${'صيغة الشيك'.padStart(12)}  →  ${tafqeet(1234.5, 'EGP', { frame: true })}`);
