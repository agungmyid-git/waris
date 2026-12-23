import { hitung, hartaBersih, HEIR_BY_KEY, HEIRS } from './faraid.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const form = $('#form');
const out = $('#out');
const tpl = $('#tplHeir');
const root = document.documentElement;

const rupiah = (v) => 'Rp ' + Math.floor(v + 1e-6).toLocaleString('id-ID');
const parseRp = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pctStr = (f) => (f.toNumber() * 100).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '%';

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- Input ahli waris ----------
const inputs = {};
let pasangan = '';

function makeStepper(key, label, max) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.querySelector('.name').textContent = label;
  const inp = node.querySelector('input');
  inp.id = 'h_' + key;
  inp.setAttribute('aria-label', label);
  if (max) inp.max = max;
  const set = (v) => { inp.value = Math.max(0, Math.min(max || 99, v)); update(); };
  node.querySelector('.dec').onclick = () => set((+inp.value || 0) - 1);
  node.querySelector('.inc').onclick = () => set((+inp.value || 0) + 1);
  inp.addEventListener('input', update);
  inputs[key] = inp;
  return node;
}

function makeToggle(key, label) {
  const node = document.createElement('label');
  node.className = 'heir toggle';
  node.innerHTML = `<span class="name">${esc(label)}</span><input type="checkbox" id="h_${key}" class="switch"><span class="sw" aria-hidden="true"></span>`;
  const inp = node.querySelector('input');
  inp.addEventListener('change', update);
  inputs[key] = inp;
  return node;
}

for (const box of $$('[data-heirs]')) {
  for (const key of box.dataset.heirs.split(' ')) {
    const h = HEIR_BY_KEY[key];
    box.append(h.max === 1 ? makeToggle(key, h.label) : makeStepper(key, h.label, h.max));
  }
}
const istriRow = makeStepper('istri', 'Jumlah istri', 4);
istriRow.hidden = true;
istriRow.style.marginTop = '6px';
$('#istriSlot').append(istriRow);
inputs.istri.value = 1;

function setPasangan(v) {
  pasangan = v;
  for (const b of $$('#pasangan button')) b.setAttribute('aria-pressed', String(b.dataset.v === v));
  istriRow.hidden = v !== 'istri';
}
for (const b of $$('#pasangan button')) b.onclick = () => { setPasangan(b.dataset.v); update(); };

const getVal = (key) => {
  if (key === 'suami') return pasangan === 'suami' ? 1 : 0;
  if (key === 'istri') return pasangan === 'istri' ? Math.min(4, Math.max(1, +inputs.istri.value || 1)) : 0;
  const el = inputs[key];
  return el.type === 'checkbox' ? (el.checked ? 1 : 0) : Math.max(0, Math.floor(+el.value || 0));
};

// ---------- State <-> URL ----------
const MONEY = ['harta', 'biaya', 'utang', 'wasiat'];
function readState() {
  const heirs = {};
  for (const h of HEIRS) { const v = getVal(h.key); if (v) heirs[h.key] = v; }
  const harta = {};
  for (const k of MONEY) harta[k] = parseRp($('#' + k).value);
  harta.hartaBersama = $('#hartaBersama').checked;
  return { heirs, harta };
}
function toQuery({ heirs, harta }) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(heirs)) p.set(k, v);
  for (const k of MONEY) if (harta[k]) p.set(k, harta[k]);
  if (harta.hartaBersama) p.set('gonogini', '1');
  return p.toString();
}
function loadFromQuery() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (![...p.keys()].length) return;
  if (p.get('suami')) setPasangan('suami');
  if (p.get('istri')) { setPasangan('istri'); inputs.istri.value = p.get('istri'); }
  for (const h of HEIRS) {
    if (h.key === 'suami' || h.key === 'istri' || !p.get(h.key)) continue;
    const el = inputs[h.key];
    if (el.type === 'checkbox') el.checked = true; else el.value = p.get(h.key);
    el.closest('details')?.setAttribute('open', '');
  }
  for (const k of MONEY) if (p.get(k)) { $('#' + k).value = (+p.get(k)).toLocaleString('id-ID'); if (k !== 'harta') $('#potongan').open = true; }
  $('#hartaBersama').checked = p.get('gonogini') === '1';
}

// ---------- Render ----------
const STATUS = {
  fardh: ['Fardh', 'b-fardh'],
  ashabah: ["'Ashabah", 'b-asb'],
  'fardh+ashabah': ["Fardh + 'ashabah", 'b-asb'],
  mahjub: ['Mahjub', 'b-mahjub'],
  tidak: ['Tidak dapat', 'b-mahjub'],
};
const COLORS = ['#f0719a', '#19b88a', '#ffc62b', '#7c3aed', '#ff6b4a', '#0ea5e9', '#865578', '#41908d', '#a78bfa', '#64748b'];

function setHero(label, value, sub) {
  $('#heroLabel').textContent = label;
  $('#heroValue').textContent = value;
  $('#heroSub').textContent = sub || '';
  $('#dockLabel').textContent = label;
  $('#dockValue').textContent = value;
  $('#dockSub').textContent = sub || '';
}

function render() {
  const state = readState();
  const { heirs, harta } = state;
  const adaPasangan = !!(heirs.suami || heirs.istri);

  for (const [k, el] of Object.entries(inputs)) el.closest('.heir')?.classList.toggle('on', !!getVal(k));
  $('#gonoginiWrap').classList.toggle('dim', !adaPasangan);

  const qs = toQuery(state);
  history.replaceState(null, '', qs ? '#' + qs : location.pathname);

  const r = hitung(heirs);
  const hb = hartaBersih({ ...harta, hartaBersama: harta.hartaBersama && adaPasangan });
  const adaHarta = hb.harta > 0;
  const bersih = hb.bersih;

  let html = '';
  if (adaHarta && (hb.bagianPasangan || hb.biaya || hb.utang || hb.wasiat)) {
    html += '<div class="rows">';
    html += `<div class="line"><span>Total harta</span><strong>${rupiah(hb.harta)}</strong></div>`;
    if (hb.bagianPasangan) html += `<div class="line minus"><span>Hak pasangan atas harta bersama</span><strong>− ${rupiah(hb.bagianPasangan)}</strong></div>`;
    if (hb.biaya) html += `<div class="line minus"><span>Biaya pengurusan jenazah</span><strong>− ${rupiah(Math.min(hb.biaya, hb.hartaPewaris))}</strong></div>`;
    if (hb.utang) html += `<div class="line minus"><span>Utang</span><strong>− ${rupiah(Math.min(hb.utang, Math.max(0, hb.hartaPewaris - hb.biaya)))}</strong></div>`;
    if (hb.wasiat) html += `<div class="line minus"><span>Wasiat${hb.wasiatDipotong ? ' (dibatasi 1/3)' : ''}</span><strong>− ${rupiah(hb.wasiatDipakai)}</strong></div>`;
    html += `<div class="line total"><span>Harta warisan bersih</span><strong>${rupiah(bersih)}</strong></div>`;
    html += '</div>';
    if (hb.kurang) html += '<p class="warn">Harta tidak cukup untuk menutup biaya jenazah dan utang, sehingga tidak ada yang dapat diwariskan.</p>';
    if (hb.wasiatDipotong) html += `<p class="warn">Wasiat melebihi 1/3 (${rupiah(hb.maksWasiat)}). Kelebihannya hanya berlaku bila disetujui semua ahli waris (KHI Pasal 195).</p>`;
  }

  if (r.error) {
    setHero(adaHarta ? 'Harta warisan bersih' : 'Hasil pembagian', adaHarta ? rupiah(bersih) : '–', '');
    out.innerHTML = html + `<p class="empty">${esc(r.error)}</p>`;
    return;
  }

  const dapat = r.rows.filter((x) => !x.final.isZero());
  const tidak = r.rows.filter((x) => x.final.isZero());
  const nOrang = dapat.reduce((a, x) => a + x.count, 0);

  if (adaHarta) setHero('Harta warisan bersih', rupiah(bersih), `Dibagi kepada ${nOrang} ahli waris`);
  else setHero('Pembagian', `${dapat.length} kelompok ahli waris`, `${nOrang} orang menerima bagian · isi harta untuk melihat nominal`);

  // Tag ringkasan
  const tags = [];
  if (r.totalSaham !== null && r.asalMasalah > 1) {
    tags.push(r.totalSaham !== r.asalMasalah
      ? `<span>Asal masalah <b>${r.asalMasalah}</b> → <b>${r.totalSaham}</b></span>`
      : `<span>Asal masalah <b>${r.asalMasalah}</b></span>`);
  }
  if (r.totalAkhir > 1 && r.totalAkhir !== r.totalSaham) tags.push(`<span>Dibagi <b>${r.totalAkhir}</b> saham</span>`);
  const KASUS = { aul: ["'Aul", 't-aul'], radd: ['Radd', 't-radd'], gharrawain: ['Gharrawain', 't-khusus'], musytarakah: ['Musytarakah', 't-khusus'] };
  for (const k of r.kasus) tags.push(`<span class="${KASUS[k.jenis][1]}">${KASUS[k.jenis][0]}</span>`);
  if (tags.length) html += `<div class="tags">${tags.join('')}</div>`;

  html += '<div class="pbar" role="img" aria-label="Proporsi bagian">';
  dapat.forEach((x, i) => { html += `<span style="flex:${x.final.toNumber()};background:${COLORS[i % COLORS.length]}" title="${esc(x.label)}: ${x.finalStr}"></span>`; });
  html += '</div>';

  html += '<ul class="heirs-out">';
  dapat.forEach((x, i) => {
    const [st, cls] = STATUS[x.status];
    const val = adaHarta ? rupiah(bersih * x.final.toNumber()) : x.finalStr;
    const small = adaHarta ? `${x.finalStr} · ${pctStr(x.final)}` : pctStr(x.final);
    const per = x.count > 1
      ? `<div class="per">${x.count} orang × ${adaHarta ? rupiah(bersih * x.perOrang.toNumber()) : x.perOrang.toString()} per orang</div>` : '';
    html += `<li class="ho">
      <div class="ho-top">
        <div class="ho-name"><i class="dot" style="background:${COLORS[i % COLORS.length]}"></i><b>${esc(x.label)}</b>${x.count > 1 ? `<span class="cnt">×${x.count}</span>` : ''}</div>
        <div class="ho-val"><strong>${val}</strong><small>${small}</small></div>
      </div>
      <div class="ho-meta"><span class="badge ${cls}">${st}</span>${x.fardh ? `<span class="frac">${esc(x.fardh)}</span>` : ''}<span class="frac">· ${x.saham}/${r.totalAkhir} saham</span></div>
      <div class="ket">${esc(x.ket)}</div>${per}
    </li>`;
  });
  html += '</ul>';

  if (tidak.length) {
    html += '<h3>Tidak mendapat bagian</h3><ul class="mahjub">';
    for (const x of tidak) html += `<li><b>${esc(x.label)}</b>${x.count > 1 ? ` (${x.count})` : ''}: ${esc(x.ket)}</li>`;
    html += '</ul>';
  }

  const notes = [...r.kasus.map((k) => k.teks), ...r.catatan];
  if (notes.length) html += `<div class="formula">${notes.map(esc).join('<br><br>')}</div>`;

  out.innerHTML = html;
}

let raf = 0;
function update() { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }

// ---------- Event ----------
form.addEventListener('change', update);
for (const k of MONEY) {
  const el = $('#' + k);
  el.addEventListener('input', () => {
    const fromEnd = el.value.length - el.selectionStart;
    const n = parseRp(el.value);
    el.value = n ? n.toLocaleString('id-ID') : '';
    const p = Math.max(0, el.value.length - fromEnd);
    el.setSelectionRange(p, p);
    update();
  });
}
$('#reset').onclick = () => {
  form.reset();
  for (const el of Object.values(inputs)) { if (el.type === 'checkbox') el.checked = false; else el.value = 0; }
  inputs.istri.value = 1;
  setPasangan('');
  update();
  toast('Isian dikosongkan');
};
$('#share').onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); toast('Tautan disalin'); }
  catch { prompt('Salin tautan ini:', location.href); }
};
$('#print').onclick = () => window.print();

// Tema (sama dengan pajak.agung.my.id)
const themeBtn = $('#theme');
function applyTheme(t) {
  if (t) root.dataset.theme = t; else delete root.dataset.theme;
  const dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  themeBtn.setAttribute('aria-label', dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  themeBtn.textContent = dark ? '☀' : '☾';
  $('meta[name="theme-color"]').content = dark ? '#5c2542' : '#ff9dbb';
}
applyTheme(localStorage.getItem('theme'));
themeBtn.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  localStorage.setItem('theme', next);
  applyTheme(next);
});

// Dock ringkasan di layar kecil
const dock = $('#dock');
dock.addEventListener('click', () => $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' }));
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => dock.classList.toggle('hide', e.isIntersecting), { threshold: 0.15 }).observe($('#result'));
}

$('#year').textContent = new Date().getFullYear();
loadFromQuery();
render();
