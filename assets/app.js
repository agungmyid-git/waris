import { hitung, hartaBersih, HEIR_BY_KEY, HEIRS } from './faraid.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const form = $('#form');
const resultEl = $('#result');
const tpl = $('#tplHeir');

const rupiah = (v) => 'Rp ' + Math.round(v).toLocaleString('id-ID');
const parseRp = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
const fmtRpInput = (el) => {
  const n = parseRp(el.value);
  el.value = n ? n.toLocaleString('id-ID') : '';
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Bangun input ahli waris ----------
const inputs = {}; // key -> input element (number) atau checkbox

function makeStepper(key, label, max) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.querySelector('.name').textContent = label;
  const inp = node.querySelector('input');
  inp.id = 'h_' + key;
  inp.setAttribute('aria-label', label);
  if (max) inp.max = max;
  node.querySelector('.dec').onclick = () => { inp.value = Math.max(0, (+inp.value || 0) - 1); update(); };
  node.querySelector('.inc').onclick = () => { inp.value = Math.min(max || 99, (+inp.value || 0) + 1); update(); };
  inp.addEventListener('input', update);
  inputs[key] = inp;
  return node;
}

function makeToggle(key, label) {
  const node = document.createElement('label');
  node.className = 'row heir toggle';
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
$('#istriCount').replaceWith(Object.assign(makeStepper('istri', 'Jumlah istri', 4), { id: 'istriCount', hidden: true }));
inputs.istri.value = 1;

const getVal = (key) => {
  const el = inputs[key];
  if (key === 'suami') return form.pasangan.value === 'suami' ? 1 : 0;
  if (key === 'istri') return form.pasangan.value === 'istri' ? Math.max(1, +el.value || 1) : 0;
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
  const p = new URLSearchParams(location.hash.slice(1) || location.search);
  if (![...p.keys()].length) return;
  if (p.get('suami')) form.pasangan.value = 'suami';
  if (p.get('istri')) { form.pasangan.value = 'istri'; inputs.istri.value = p.get('istri'); }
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
const COLORS = ['#0f5c4a', '#c9822b', '#3a6ea5', '#9c3d54', '#5b8c3a', '#7a5ca8', '#2b8a8a', '#b0603a', '#4d5d6e', '#a88a2b'];

function render() {
  const state = readState();
  const { heirs, harta } = state;

  // tampilkan jumlah istri
  $('#istriCount').hidden = form.pasangan.value !== 'istri';
  $('#hartaBersama').closest('label').classList.toggle('dim', !heirs.suami && !heirs.istri);

  const qs = toQuery(state);
  history.replaceState(null, '', qs ? '#' + qs : location.pathname);

  const r = hitung(heirs);
  if (r.error) {
    resultEl.innerHTML = `<div class="empty"><h2>Hasil pembagian</h2><p>${esc(r.error)}</p></div>`;
    return;
  }

  const hb = hartaBersih({ ...harta, hartaBersama: harta.hartaBersama && (heirs.suami || heirs.istri) });
  const adaHarta = hb.harta > 0;
  const bersih = hb.bersih;

  const dapat = r.rows.filter((x) => !x.final.isZero());
  const tidak = r.rows.filter((x) => x.final.isZero());

  let html = '<h2>Hasil pembagian</h2>';

  if (adaHarta) {
    html += '<table class="harta"><tbody>';
    html += `<tr><td>Total harta</td><td>${rupiah(hb.harta)}</td></tr>`;
    if (hb.bagianPasangan) html += `<tr><td>Bagian pasangan dari harta bersama</td><td>− ${rupiah(hb.bagianPasangan)}</td></tr>`;
    if (hb.biaya) html += `<tr><td>Biaya pengurusan jenazah</td><td>− ${rupiah(hb.biaya)}</td></tr>`;
    if (hb.utang) html += `<tr><td>Utang</td><td>− ${rupiah(Math.min(hb.utang, Math.max(0, hb.hartaPewaris - hb.biaya)))}</td></tr>`;
    if (hb.wasiat) html += `<tr><td>Wasiat${hb.wasiatDipotong ? ' (dibatasi 1/3)' : ''}</td><td>− ${rupiah(hb.wasiatDipakai)}</td></tr>`;
    html += `<tr class="total"><td>Harta warisan bersih</td><td>${rupiah(bersih)}</td></tr>`;
    html += '</tbody></table>';
    if (hb.kurang) html += '<p class="warn">Harta tidak cukup untuk menutup biaya jenazah dan utang, sehingga tidak ada yang dapat diwariskan.</p>';
    if (hb.wasiatDipotong) html += `<p class="warn">Wasiat melebihi 1/3 harta (${rupiah(hb.maksWasiat)}). Kelebihannya hanya berlaku bila disetujui semua ahli waris (KHI Pasal 195).</p>`;
  }

  // Ringkasan asal masalah
  const chips = [];
  if (r.totalSaham !== null && r.asalMasalah > 1) {
    chips.push(r.totalSaham !== r.asalMasalah
      ? `Asal masalah <b>${r.asalMasalah}</b>, di-'aul menjadi <b>${r.totalSaham}</b>`
      : `Asal masalah <b>${r.asalMasalah}</b>`);
  }
  if (r.totalAkhir !== (r.totalSaham ?? r.totalAkhir) || (r.totalSaham === null && r.totalAkhir > 1)) chips.push(`Dibagi dalam <b>${r.totalAkhir}</b> saham agar bagian tiap orang bulat`);
  for (const k of r.kasus) chips.push(`<b>${{ aul: "'Aul", radd: 'Radd', gharrawain: 'Gharrawain', musytarakah: 'Musytarakah' }[k.jenis]}</b>`);
  if (chips.length) html += `<p class="chips">${chips.map((c) => `<span>${c}</span>`).join('')}</p>`;

  // Bar proporsi
  html += '<div class="bar" role="img" aria-label="Proporsi bagian">';
  dapat.forEach((x, i) => { html += `<span style="flex:${x.final.toNumber()};background:${COLORS[i % COLORS.length]}" title="${esc(x.label)}: ${x.finalStr}"></span>`; });
  html += '</div>';

  // Tabel hasil
  html += `<div class="tbl"><table class="hasil"><thead><tr><th>Ahli waris</th><th>Bagian</th><th>Saham</th>${adaHarta ? '<th class="num">Nominal</th>' : ''}</tr></thead><tbody>`;
  dapat.forEach((x, i) => {
    const [st, cls] = STATUS[x.status];
    const pct = (x.final.toNumber() * 100).toLocaleString('id-ID', { maximumFractionDigits: 2 });
    const per = x.count > 1 ? `<div class="per">${x.count} orang · ${x.perOrang.toString()} per orang${adaHarta ? ' · ' + rupiah(bersih * x.perOrang.toNumber()) : ''}</div>` : '';
    html += `<tr>
      <td><i class="dot" style="background:${COLORS[i % COLORS.length]}"></i><b>${esc(x.label)}</b>${x.count > 1 ? ` <span class="cnt">×${x.count}</span>` : ''}
        <div><span class="badge ${cls}">${st}</span>${x.fardh ? ` <span class="fardh">${esc(x.fardh)}</span>` : ''}</div></td>
      <td class="frac">${x.finalStr}<div class="pct">${pct}%</div></td>
      <td class="frac">${x.saham}/${r.totalAkhir}</td>
      ${adaHarta ? `<td class="num">${rupiah(bersih * x.final.toNumber())}</td>` : ''}
    </tr><tr class="ket"><td colspan="${adaHarta ? 4 : 3}">${esc(x.ket)}${per}</td></tr>`;
  });
  html += '</tbody></table></div>';

  if (tidak.length) {
    html += '<h3>Tidak mendapat bagian</h3><ul class="mahjub">';
    for (const x of tidak) html += `<li><b>${esc(x.label)}</b>${x.count > 1 ? ` (${x.count})` : ''}: ${esc(x.ket)}</li>`;
    html += '</ul>';
  }

  if (r.kasus.length || r.catatan.length) {
    html += '<h3>Catatan</h3><ul class="notes">';
    for (const k of r.kasus) html += `<li>${esc(k.teks)}</li>`;
    for (const c of r.catatan) html += `<li>${esc(c)}</li>`;
    html += '</ul>';
  }

  html += '<p class="disclaimer">Hasil ini perkiraan. Penetapan ahli waris yang mengikat dikeluarkan oleh Pengadilan Agama.</p>';
  html += '<div class="actions"><button type="button" class="ghost" onclick="window.print()">Cetak</button></div>';
  resultEl.innerHTML = html;
}

let raf = 0;
function update() { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }

// ---------- Event ----------
form.addEventListener('change', update);
for (const k of MONEY) {
  const el = $('#' + k);
  el.addEventListener('input', () => { const pos = el.value.length - el.selectionStart; fmtRpInput(el); const p = Math.max(0, el.value.length - pos); el.setSelectionRange(p, p); update(); });
}
$('#reset').onclick = () => {
  form.reset();
  for (const el of Object.values(inputs)) { if (el.type === 'checkbox') el.checked = false; else el.value = 0; }
  inputs.istri.value = 1;
  update();
};
$('#share').onclick = async (e) => {
  try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Tautan disalin'; }
  catch { prompt('Salin tautan ini:', location.href); }
  setTimeout(() => (e.target.textContent = 'Salin tautan'), 2000);
};

loadFromQuery();
render();
