import { tafqeet, CURRENCIES, MAX_AMOUNT, splitAmount } from './tafqeet.js';

const input = document.getElementById('amount');
const result = document.getElementById('result');
const copyBtn = document.getElementById('copy');
const copyLabel = document.getElementById('copy-label');
const clearBtn = document.getElementById('clear');
const frameBox = document.getElementById('frame');
const radios = Array.from(document.querySelectorAll('input[name="currency"]'));

const STORE_CURRENCY = 'tafqeet.currency';
const STORE_FRAME = 'tafqeet.frame';

let currency = 'EGP';
try {
  const saved = localStorage.getItem(STORE_CURRENCY);
  if (saved && CURRENCIES[saved]) currency = saved;
  frameBox.checked = localStorage.getItem(STORE_FRAME) === '1';
} catch (e) { /* التخزين متقفل، بنكمل عادي */ }

function paintCurrency() {
  for (const r of radios) r.checked = r.value === currency;
}

function currentText() {
  const raw = input.value.trim();
  if (raw === '') return '';
  const { pounds, piasters } = splitAmount(raw);
  if (pounds + piasters / 100 > MAX_AMOUNT) return null;
  return tafqeet(raw, currency, { frame: frameBox.checked });
}

function render() {
  const raw = input.value.trim();
  const text = currentText();

  if (raw === '') {
    result.textContent = 'اكتب المبلغ بالأرقام عشان يظهر بالحروف.';
    result.classList.add('text-ink/35', 'font-normal');
    result.classList.remove('font-bold');
    copyBtn.disabled = true;
  } else if (text === null) {
    result.textContent = 'المبلغ أكبر من الحد الأقصى.';
    result.classList.add('text-ink/35', 'font-normal');
    result.classList.remove('font-bold');
    copyBtn.disabled = true;
  } else {
    result.textContent = text;
    result.classList.remove('text-ink/35', 'font-normal');
    result.classList.add('font-bold');
    copyBtn.disabled = false;
  }
}

function sanitize() {
  const clean = input.value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/[^\d.,\s]/g, '');
  if (clean !== input.value) {
    const atEnd = input.selectionStart === input.value.length;
    input.value = clean;
    if (atEnd) input.setSelectionRange(clean.length, clean.length);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
}

let copyTimer = null;
copyBtn.addEventListener('click', async () => {
  const text = result.textContent;
  if (!text || copyBtn.disabled) return;
  const ok = await copyText(text);
  copyLabel.textContent = ok ? 'اتنسخ' : 'مقدرتش أنسخ، حدد النص وانسخه بإيدك';
  copyBtn.classList.toggle('bg-ink', ok);
  copyBtn.classList.toggle('bg-accent', !ok);
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copyLabel.textContent = 'انسخ المبلغ';
    copyBtn.classList.remove('bg-ink');
    copyBtn.classList.add('bg-accent');
  }, 1800);
});

input.addEventListener('input', () => {
  sanitize();
  render();
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    input.blur();
  }
});

frameBox.addEventListener('change', () => {
  try { localStorage.setItem(STORE_FRAME, frameBox.checked ? '1' : '0'); } catch (e) {}
  render();
});

for (const r of radios) {
  r.addEventListener('change', () => {
    if (!r.checked) return;
    currency = r.value;
    try { localStorage.setItem(STORE_CURRENCY, currency); } catch (e) {}
    render();
  });
}

clearBtn.addEventListener('click', () => {
  input.value = '';
  render();
  input.focus();
});

// رابط فيه المبلغ: ?amount=1250.50&cur=USD
try {
  const params = new URLSearchParams(location.search);
  const amount = params.get('amount');
  const cur = (params.get('cur') || '').toUpperCase();
  if (params.get('frame') === '1') frameBox.checked = true;
  if (cur && CURRENCIES[cur]) currency = cur;
  if (amount) input.value = amount;
} catch (e) { /* رابط غريب، مش مشكلة */ }

paintCurrency();
sanitize();
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
