// Jalankan: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hitung, hartaBersih } from '../public/assets/faraid.js';

// Kembalikan { key: 'n/d' } bagian akhir tiap kelompok (yang > 0)
const shares = (input) => {
  const r = hitung(input);
  if (r.error) return { error: r.error };
  const o = {};
  for (const row of r.rows) o[row.key] = row.finalStr;
  return o;
};
const total = (input) => hitung(input).rows.reduce((a, r) => a + r.final.toNumber(), 0);

const cases = [
  ['istri + 1 anak lk + 1 anak pr', { istri: 1, anakLk: 1, anakPr: 1 }, { istri: '1/8', anakLk: '7/12', anakPr: '7/24' }],
  ['suami + ayah + ibu (gharrawain)', { suami: 1, ayah: 1, ibu: 1 }, { suami: '1/2', ibu: '1/6', ayah: '1/3' }],
  ['istri + ayah + ibu (gharrawain)', { istri: 1, ayah: 1, ibu: 1 }, { istri: '1/4', ibu: '1/4', ayah: '1/2' }],
  ['ayah + ibu', { ayah: 1, ibu: 1 }, { ibu: '1/3', ayah: '2/3' }],
  ['1 anak pr + ayah', { anakPr: 1, ayah: 1 }, { anakPr: '1/2', ayah: '1/2' }],
  ['2 anak pr + ibu + ayah', { anakPr: 2, ibu: 1, ayah: 1 }, { anakPr: '2/3', ibu: '1/6', ayah: '1/6' }],
  // 'aul: suami 1/4, 2 anak pr 2/3, ayah 1/6, ibu 1/6 => 15/12 -> AM 12 jadi 15
  ['aul minbariyyah', { istri: 1, anakPr: 2, ayah: 1, ibu: 1 }, { istri: '1/9', anakPr: '16/27', ayah: '4/27', ibu: '4/27' }],
  ['aul suami + 2 sdr pr kandung', { suami: 1, sdrKPr: 2 }, { suami: '3/7', sdrKPr: '4/7' }],
  // radd: ibu 1/6 + 1 anak pr 1/2 -> 1/4 : 3/4
  ['radd ibu + anak pr', { ibu: 1, anakPr: 1 }, { ibu: '1/4', anakPr: '3/4' }],
  // radd dengan istri: istri 1/8, sisanya 7/8 untuk anak pr
  ['radd istri + anak pr', { istri: 1, anakPr: 1 }, { istri: '1/8', anakPr: '7/8' }],
  ['hanya suami (radd ke pasangan)', { suami: 1 }, { suami: '1' }],
  ['anak pr + cucu pr (takmilah) + sdr lk kandung', { anakPr: 1, cucuPr: 1, sdrKLk: 1 }, { anakPr: '1/2', cucuPr: '1/6', sdrKLk: '1/3' }],
  ['2 anak pr menghijab cucu pr', { anakPr: 2, cucuPr: 1, pamanK: 1 }, { anakPr: '2/3', cucuPr: '0', pamanK: '1/3' }],
  ['2 anak pr + cucu lk menarik cucu pr', { anakPr: 2, cucuLk: 1, cucuPr: 1 }, { anakPr: '2/3', cucuLk: '2/9', cucuPr: '1/9' }],
  ["sdr pr kandung 'ashabah ma'al ghair", { anakPr: 1, sdrKPr: 1, sdrALk: 1 }, { anakPr: '1/2', sdrKPr: '1/2', sdrALk: '0' }],
  ['ayah menghijab saudara', { ibu: 1, ayah: 1, sdrKLk: 2 }, { ibu: '1/6', ayah: '5/6', sdrKLk: '0' }],
  ['saudara seibu', { istri: 1, sdrILk: 1, sdrIPr: 1, pamanK: 1 }, { istri: '1/4', sdrILk: '1/6', sdrIPr: '1/6', pamanK: '5/12' }],
  ['musytarakah', { suami: 1, ibu: 1, sdrILk: 2, sdrKLk: 1 }, { suami: '1/2', ibu: '1/6', sdrILk: '2/9', sdrKLk: '1/9' }],
  ['nenek berdua', { nenekAyah: 1, nenekIbu: 1, anakLk: 1 }, { nenekAyah: '1/12', nenekIbu: '1/12', anakLk: '5/6' }],
  ['sdr pr seayah takmilah', { sdrKPr: 1, sdrAPr: 2, pamanK: 1 }, { sdrKPr: '1/2', sdrAPr: '1/6', pamanK: '1/3' }],
  ['2 sdr pr kandung menghijab sdr pr seayah', { sdrKPr: 2, sdrAPr: 1, pamanK: 1 }, { sdrKPr: '2/3', sdrAPr: '0', pamanK: '1/3' }],
  ['kakek seperti ayah', { kakek: 1, ibu: 1, anakPr: 1 }, { anakPr: '1/2', kakek: '1/3', ibu: '1/6' }],
  ['ibu 1/6 karena 2 saudara (terhijab ayah)', { ibu: 1, ayah: 1, sdrKLk: 1, sdrKPr: 1 }, { ibu: '1/6', ayah: '5/6', sdrKLk: '0', sdrKPr: '0' }],
  ['istri 4 + 3 anak lk', { istri: 4, anakLk: 3 }, { istri: '1/8', anakLk: '7/8' }],
];

for (const [name, input, expected] of cases) {
  test(name, () => {
    assert.deepEqual(shares(input), expected);
  });
}

test('jumlah bagian selalu 1 untuk banyak kombinasi acak', () => {
  const keys = ['suami', 'istri', 'anakLk', 'anakPr', 'cucuLk', 'cucuPr', 'ayah', 'ibu', 'kakek', 'nenekAyah', 'nenekIbu',
    'sdrKLk', 'sdrKPr', 'sdrALk', 'sdrAPr', 'sdrILk', 'sdrIPr', 'kepK', 'pamanK', 'sepupuA'];
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 5000; i++) {
    const input = {};
    for (const k of keys) if (rnd() < 0.25) input[k] = 1 + Math.floor(rnd() * 3);
    if (input.suami && input.istri) delete input.istri;
    const r = hitung(input);
    if (r.error) continue;
    const t = r.rows.reduce((a, x) => a + x.final.toNumber(), 0);
    assert.ok(Math.abs(t - 1) < 1e-9, `total ${t} untuk ${JSON.stringify(input)}`);
  }
});

test('validasi', () => {
  assert.ok(hitung({}).error);
  assert.ok(hitung({ suami: 1, istri: 1 }).error);
});

test('harta bersih: harta bersama, utang, wasiat maks 1/3', () => {
  const h = hartaBersih({ harta: 1200, hartaBersama: true, biaya: 0, utang: 0, wasiat: 300 });
  assert.equal(h.hartaPewaris, 600);
  assert.equal(h.wasiatDipakai, 200);
  assert.ok(h.wasiatDipotong);
  assert.equal(h.bersih, 400);
});
