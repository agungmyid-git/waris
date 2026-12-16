// Mesin hitung faraid (hukum waris Islam).
// Mengikuti pendapat jumhur, dengan catatan:
//  - Kakek menghijab saudara (pendapat Abu Bakar ra., Ibnu Abbas ra., mazhab Hanafi).
//  - Masalah musytarakah diselesaikan menurut ijtihad Umar ra. (Syafi'i, Maliki).
//  - Radd tidak diberikan kepada suami/istri, kecuali tidak ada ahli waris lain.
// Semua bilangan pecahan dihitung eksak dengan BigInt.

// ---------- Pecahan ----------
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const lcm = (a, b) => (a / gcd(a, b)) * b;

export class Frac {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new Error('penyebut nol');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static of(n, d = 1) { return new Frac(n, d); }
  add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = o instanceof Frac ? o : new Frac(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = o instanceof Frac ? o : new Frac(o); return new Frac(this.n * o.d, this.d * o.n); }
  cmp(o) { const x = this.n * o.d - o.n * this.d; return x > 0n ? 1 : x < 0n ? -1 : 0; }
  isZero() { return this.n === 0n; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`; }
}
const F = (n, d = 1) => new Frac(n, d);
const ZERO = F(0);
const ONE = F(1);
const sum = (arr) => arr.reduce((a, b) => a.add(b), ZERO);

// ---------- Daftar ahli waris ----------
export const HEIRS = [
  { key: 'suami', label: 'Suami', g: 'L', max: 1 },
  { key: 'istri', label: 'Istri', g: 'P', max: 4 },
  { key: 'anakLk', label: 'Anak laki-laki', g: 'L' },
  { key: 'anakPr', label: 'Anak perempuan', g: 'P' },
  { key: 'cucuLk', label: 'Cucu laki-laki (dari anak laki-laki)', g: 'L' },
  { key: 'cucuPr', label: 'Cucu perempuan (dari anak laki-laki)', g: 'P' },
  { key: 'ayah', label: 'Ayah', g: 'L', max: 1 },
  { key: 'ibu', label: 'Ibu', g: 'P', max: 1 },
  { key: 'kakek', label: 'Kakek (ayah dari ayah)', g: 'L', max: 1 },
  { key: 'nenekAyah', label: 'Nenek (ibu dari ayah)', g: 'P', max: 1 },
  { key: 'nenekIbu', label: 'Nenek (ibu dari ibu)', g: 'P', max: 1 },
  { key: 'sdrKLk', label: 'Saudara laki-laki kandung', g: 'L' },
  { key: 'sdrKPr', label: 'Saudara perempuan kandung', g: 'P' },
  { key: 'sdrALk', label: 'Saudara laki-laki seayah', g: 'L' },
  { key: 'sdrAPr', label: 'Saudara perempuan seayah', g: 'P' },
  { key: 'sdrILk', label: 'Saudara laki-laki seibu', g: 'L' },
  { key: 'sdrIPr', label: 'Saudara perempuan seibu', g: 'P' },
  { key: 'kepK', label: 'Keponakan laki-laki (anak sdr. lk. kandung)', g: 'L' },
  { key: 'kepA', label: 'Keponakan laki-laki (anak sdr. lk. seayah)', g: 'L' },
  { key: 'pamanK', label: 'Paman kandung (sdr. lk. kandung ayah)', g: 'L' },
  { key: 'pamanA', label: 'Paman seayah (sdr. lk. seayah ayah)', g: 'L' },
  { key: 'sepupuK', label: 'Sepupu laki-laki (anak paman kandung)', g: 'L' },
  { key: 'sepupuA', label: 'Sepupu laki-laki (anak paman seayah)', g: 'L' },
];
export const HEIR_BY_KEY = Object.fromEntries(HEIRS.map((h) => [h.key, h]));

// Urutan 'ashabah. Yang pertama hadir menjadi 'ashabah; yang di bawahnya terhijab.
// femaleOf: ahli waris perempuan yang menjadi 'ashabah bil ghair bersamanya.
const ASHABAH_CHAIN = [
  { key: 'anakLk', femaleOf: 'anakPr' },
  { key: 'cucuLk', femaleOf: 'cucuPr' },
  { key: 'ayah' },
  { key: 'kakek' },
  { key: 'sdrKLk', femaleOf: 'sdrKPr' },
  { key: 'sdrKPr', maalGhair: true },
  { key: 'sdrALk', femaleOf: 'sdrAPr' },
  { key: 'sdrAPr', maalGhair: true },
  { key: 'kepK' }, { key: 'kepA' },
  { key: 'pamanK' }, { key: 'pamanA' },
  { key: 'sepupuK' }, { key: 'sepupuA' },
];

function normalize(input) {
  const c = {};
  for (const h of HEIRS) {
    let v = Math.floor(Number(input?.[h.key]) || 0);
    if (v < 0) v = 0;
    if (h.max && v > h.max) v = h.max;
    c[h.key] = v;
  }
  return c;
}

/**
 * Hitung pembagian waris.
 * @param {Object} input jumlah tiap ahli waris, mis. { istri: 1, anakLk: 2, ibu: 1 }
 * @returns {{rows, asalMasalah, totalSaham, kasus, catatan, error?}}
 */
export function hitung(input) {
  const c = normalize(input);
  if (c.suami && c.istri) return { error: 'Suami dan istri tidak mungkin sama-sama menjadi ahli waris.' };

  const rows = {};
  for (const h of HEIRS) {
    if (c[h.key] > 0) rows[h.key] = { key: h.key, label: h.label, count: c[h.key], status: null, fardh: null, ashabah: false, ket: [], final: ZERO };
  }
  const present = Object.keys(rows);
  if (!present.length) return { error: 'Pilih sekurang-kurangnya satu ahli waris.' };

  const catatan = [];
  const kasus = [];
  const has = (k) => !!rows[k] && !rows[k].status?.startsWith('mahjub');
  const block = (k, oleh) => { if (rows[k]) { rows[k].status = 'mahjub'; rows[k].ket.push(`Terhijab (mahjub) oleh ${oleh}.`); } };

  // ---- 1. Hijab (penghalangan) ----
  if (has('anakLk')) { block('cucuLk', 'anak laki-laki'); block('cucuPr', 'anak laki-laki'); }
  if (has('cucuPr') && c.anakPr >= 2 && !has('cucuLk')) block('cucuPr', 'dua anak perempuan atau lebih (bagian 2/3 sudah habis) dan tidak ada cucu laki-laki yang menariknya');
  if (has('ayah')) { block('kakek', 'ayah'); block('nenekAyah', 'ayah'); }
  if (has('ibu')) { block('nenekAyah', 'ibu'); block('nenekIbu', 'ibu'); }

  const desc = has('anakLk') || has('anakPr') || has('cucuLk') || has('cucuPr');
  const maleDesc = has('anakLk') || has('cucuLk');
  const femaleDesc = has('anakPr') || has('cucuPr');
  const maleAsc = has('ayah') || has('kakek');

  if (desc || maleAsc) {
    const oleh = desc ? 'keturunan (anak/cucu)' : (has('ayah') ? 'ayah' : 'kakek');
    block('sdrILk', oleh); block('sdrIPr', oleh);
  }

  // Rantai 'ashabah
  let asb = null; // entri rantai yang menjadi 'ashabah
  const chainPresent = (e) => {
    if (!has(e.key)) return false;
    if (e.maalGhair) return femaleDesc; // saudari jadi 'ashabah ma'al ghair hanya bersama anak/cucu perempuan
    return true;
  };
  for (const e of ASHABAH_CHAIN) {
    if (asb) {
      // yang di bawah 'ashabah terhijab, kecuali perempuan yang ditarik (bil ghair) oleh 'ashabah itu
      if (rows[e.key] && e.key !== asb.femaleOf && !rows[e.key].status) {
        // ayah/kakek tetap mewarisi secara fardh walau ada anak/cucu laki-laki
        if ((e.key === 'ayah' || e.key === 'kakek') && has(e.key)) continue;
        block(e.key, HEIR_BY_KEY[asb.key].label.toLowerCase() + (asb.maalGhair ? " (yang menjadi 'ashabah ma'al ghair)" : ''));
      }
      continue;
    }
    if (chainPresent(e)) asb = e;
  }
  // Saudari kandung/seayah yang bukan 'ashabah ma'al ghair tetap dihijab oleh anak/cucu laki-laki/ayah/kakek (sudah tercakup oleh rantai).
  // Saudari seayah terhijab oleh 2+ saudari kandung bila tidak ada saudara laki-laki seayah.
  if (has('sdrAPr') && !has('sdrALk') && c.sdrKPr >= 2 && has('sdrKPr') && asb?.key !== 'sdrAPr') {
    block('sdrAPr', 'dua saudari kandung atau lebih (bagian 2/3 sudah habis) dan tidak ada saudara laki-laki seayah yang menariknya');
  }

  // ---- 2. Furudh (bagian pasti) ----
  const siblingsTotal = c.sdrKLk + c.sdrKPr + c.sdrALk + c.sdrAPr + c.sdrILk + c.sdrIPr; // termasuk yang terhijab (jumhur)
  const setF = (k, frac, ket) => { const r = rows[k]; r.status = 'fardh'; r.fardh = frac; r.ket.push(ket); };
  const setA = (k, ket) => { const r = rows[k]; r.status = r.status === 'fardh' ? 'fardh+ashabah' : 'ashabah'; r.ashabah = true; r.ket.push(ket); };

  // Pasangan
  if (has('suami')) setF('suami', desc ? F(1, 4) : F(1, 2), desc ? '1/4 karena pewaris memiliki keturunan (QS. An-Nisa: 12).' : '1/2 karena pewaris tidak memiliki keturunan (QS. An-Nisa: 12).');
  if (has('istri')) setF('istri', desc ? F(1, 8) : F(1, 4), (desc ? '1/8 karena pewaris memiliki keturunan' : '1/4 karena pewaris tidak memiliki keturunan') + (c.istri > 1 ? `, dibagi rata untuk ${c.istri} istri` : '') + ' (QS. An-Nisa: 12).');
  const spouseKey = has('suami') ? 'suami' : has('istri') ? 'istri' : null;

  // Anak perempuan
  if (has('anakPr') && !has('anakLk')) setF('anakPr', c.anakPr === 1 ? F(1, 2) : F(2, 3), c.anakPr === 1 ? '1/2 karena seorang diri dan tidak ada anak laki-laki (QS. An-Nisa: 11).' : '2/3 dibagi rata karena dua orang atau lebih dan tidak ada anak laki-laki (QS. An-Nisa: 11).');

  // Cucu perempuan
  if (has('cucuPr') && !has('cucuLk')) {
    if (c.anakPr === 1) setF('cucuPr', F(1, 6), "1/6 sebagai penyempurna 2/3 (takmilah) bersama satu anak perempuan.");
    else if (!has('anakPr')) setF('cucuPr', c.cucuPr === 1 ? F(1, 2) : F(2, 3), c.cucuPr === 1 ? '1/2 karena seorang diri, tidak ada anak dan cucu laki-laki.' : '2/3 dibagi rata karena dua orang atau lebih, tidak ada anak dan cucu laki-laki.');
  }

  // Ayah / kakek
  for (const k of ['ayah', 'kakek']) {
    if (!has(k)) continue;
    const nm = k === 'ayah' ? 'Ayah' : 'Kakek';
    if (maleDesc) setF(k, F(1, 6), `1/6 karena ada anak/cucu laki-laki (QS. An-Nisa: 11).`);
    else if (femaleDesc) { setF(k, F(1, 6), `1/6 karena ada anak/cucu perempuan,`); setA(k, `ditambah sisa harta sebagai 'ashabah.`); }
    else setA(k, `${nm} menerima sisa harta sebagai 'ashabah karena tidak ada keturunan.`);
  }

  // Ibu
  let gharrawain = false;
  if (has('ibu')) {
    if (desc) setF('ibu', F(1, 6), '1/6 karena pewaris memiliki keturunan (QS. An-Nisa: 11).');
    else if (siblingsTotal >= 2) setF('ibu', F(1, 6), '1/6 karena pewaris memiliki dua saudara atau lebih (QS. An-Nisa: 11).');
    else if (has('ayah') && spouseKey) {
      gharrawain = true;
      const spouseF = rows[spouseKey].fardh;
      setF('ibu', F(1, 3).mul(ONE.sub(spouseF)), `1/3 dari sisa setelah bagian ${spouseKey} (masalah Gharrawain/'Umariyyatain), yaitu ${F(1, 3).mul(ONE.sub(spouseF))} dari seluruh harta.`);
      kasus.push({ jenis: 'gharrawain', teks: "Masalah Gharrawain ('Umariyyatain): ibu mendapat 1/3 dari sisa setelah bagian suami/istri, bukan 1/3 dari seluruh harta, agar bagian ayah tidak lebih kecil dari ibu." });
    } else setF('ibu', F(1, 3), '1/3 karena tidak ada keturunan dan saudara pewaris kurang dari dua (QS. An-Nisa: 11).');
  }

  // Nenek (berbagi 1/6)
  const nenek = ['nenekAyah', 'nenekIbu'].filter(has);
  if (nenek.length) for (const k of nenek) { rows[k].status = 'fardh'; rows[k].ket.push(nenek.length > 1 ? '1/6 dibagi rata berdua dengan nenek lainnya.' : '1/6 karena tidak ada ibu.'); }

  // Saudara seibu (berbagi rata, laki-laki = perempuan)
  const seibu = ['sdrILk', 'sdrIPr'].filter(has);
  const nSeibu = seibu.reduce((a, k) => a + c[k], 0);
  if (nSeibu) for (const k of seibu) { rows[k].status = 'fardh'; rows[k].ket.push(nSeibu === 1 ? '1/6 karena seorang diri (QS. An-Nisa: 12).' : '1/3 dibagi rata (laki-laki sama dengan perempuan) karena dua orang atau lebih (QS. An-Nisa: 12).'); }

  // Saudari kandung
  if (has('sdrKPr') && !has('sdrKLk') && asb?.key !== 'sdrKPr') {
    setF('sdrKPr', c.sdrKPr === 1 ? F(1, 2) : F(2, 3), c.sdrKPr === 1 ? '1/2 karena seorang diri (QS. An-Nisa: 176).' : '2/3 dibagi rata karena dua orang atau lebih (QS. An-Nisa: 176).');
  }
  // Saudari seayah
  if (has('sdrAPr') && !has('sdrALk') && asb?.key !== 'sdrAPr') {
    if (c.sdrKPr === 1 && has('sdrKPr')) setF('sdrAPr', F(1, 6), '1/6 sebagai penyempurna 2/3 (takmilah) bersama satu saudari kandung.');
    else if (!has('sdrKPr')) setF('sdrAPr', c.sdrAPr === 1 ? F(1, 2) : F(2, 3), c.sdrAPr === 1 ? '1/2 karena seorang diri.' : '2/3 dibagi rata karena dua orang atau lebih.');
  }

  // ---- 3. Kelompok fardh (bagian per kelompok) ----
  const groups = []; // { keys:[], fardh: Frac }
  for (const k of Object.keys(rows)) {
    const r = rows[k];
    if (r.fardh) groups.push({ keys: [k], fardh: r.fardh });
  }
  if (nenek.length) groups.push({ keys: nenek, fardh: F(1, 6) });
  if (nSeibu) groups.push({ keys: seibu, fardh: nSeibu === 1 ? F(1, 6) : F(1, 3) });
  for (const g of groups) for (const k of g.keys) rows[k].fardhLabel = g.fardh.toString() + (g.keys.length > 1 ? ' (bersama)' : '');

  // ---- 4. 'Ashabah ----
  let asbKeys = [];
  if (asb) {
    if (asb.key === 'ayah' || asb.key === 'kakek') asbKeys = has(asb.key) && rows[asb.key].ashabah ? [asb.key] : [];
    else {
      asbKeys = [asb.key];
      const nm = HEIR_BY_KEY[asb.key].label.toLowerCase();
      if (asb.maalGhair) setA(asb.key, "'Ashabah ma'al ghair: menerima sisa harta karena bersama anak/cucu perempuan.");
      else setA(asb.key, "Menerima sisa harta sebagai 'ashabah bin nafsih" + (rows[asb.key].count > 1 ? ', dibagi rata.' : '.'));
      if (asb.femaleOf && has(asb.femaleOf)) {
        asbKeys.push(asb.femaleOf);
        setA(asb.femaleOf, `'Ashabah bil ghair bersama ${nm}: bagian laki-laki dua kali bagian perempuan (QS. An-Nisa: 11, 176).`);
      }
    }
  }

  // ---- 5. Asal masalah, 'aul, radd ----
  const totalFardh = sum(groups.map((g) => g.fardh));
  let asalMasalah = groups.reduce((a, g) => lcm(a, g.fardh.d), 1n);
  let totalSaham = asalMasalah;
  const groupShare = new Map(); // group -> final Frac
  let residue = ONE.sub(totalFardh);
  let asbShare = ZERO;

  // Musytarakah: suami + ibu/nenek + 2+ saudara seibu + saudara laki-laki kandung, sisa habis.
  let musytarakah = false;
  if (asb?.key === 'sdrKLk' && nSeibu >= 2 && residue.cmp(ZERO) <= 0) {
    musytarakah = true;
    const g = groups.find((g) => g.keys.includes('sdrILk') || g.keys.includes('sdrIPr'));
    for (const k of ['sdrKLk', 'sdrKPr']) if (has(k)) { g.keys.push(k); rows[k].fardhLabel = '1/3 (bersama)'; rows[k].ashabah = false; rows[k].status = 'fardh'; rows[k].ket = ['Masalah musytarakah: saudara kandung bergabung dengan saudara seibu dalam bagian 1/3, dibagi rata (laki-laki sama dengan perempuan).']; }
    asbKeys = [];
    kasus.push({ jenis: 'musytarakah', teks: "Masalah Musytarakah (Himariyyah): saudara kandung yang semestinya tidak kebagian sisa, digabungkan dengan saudara seibu dalam bagian 1/3 (ijtihad Umar ra., diikuti mazhab Syafi'i dan Maliki)." });
  }

  if (totalFardh.cmp(ONE) > 0) {
    // 'Aul
    totalSaham = totalFardh.mul(F(asalMasalah)).n;
    for (const g of groups) groupShare.set(g, g.fardh.div(totalFardh));
    kasus.push({ jenis: 'aul', teks: `'Aul: jumlah bagian pasti (${totalFardh}) melebihi harta, sehingga asal masalah ${asalMasalah} dinaikkan menjadi ${totalSaham} dan semua bagian dikurangi secara proporsional.` });
    if (asbKeys.length) { for (const k of asbKeys) if (!rows[k].fardh) rows[k].ket.push("Tidak mendapat sisa karena harta habis dibagi kepada ashabul furudh."); }
  } else {
    for (const g of groups) groupShare.set(g, g.fardh);
    if (asbKeys.length) {
      asbShare = residue;
      if (residue.isZero()) for (const k of asbKeys) rows[k].ket.push('Sisa harta habis, sehingga tidak mendapat bagian sebagai ashabah.');
    } else if (residue.cmp(ZERO) > 0) {
      // Radd
      const nonSpouse = groups.filter((g) => !g.keys.includes('suami') && !g.keys.includes('istri'));
      if (nonSpouse.length) {
        const spouseG = groups.find((g) => g.keys.includes('suami') || g.keys.includes('istri'));
        const rest = ONE.sub(spouseG ? spouseG.fardh : ZERO);
        const base = sum(nonSpouse.map((g) => g.fardh));
        for (const g of nonSpouse) groupShare.set(g, g.fardh.div(base).mul(rest));
        totalSaham = null;
        kasus.push({ jenis: 'radd', teks: `Radd: terdapat sisa ${residue} tanpa ahli waris 'ashabah, sehingga sisa dikembalikan kepada ashabul furudh selain suami/istri, sebanding dengan bagian masing-masing.` });
      } else if (groups.length) {
        const g = groups[0];
        const nm = HEIR_BY_KEY[g.keys[0]].label.toLowerCase();
        groupShare.set(g, ONE);
        totalSaham = null;
        kasus.push({ jenis: 'radd', teks: `Radd kepada ${nm}: tidak ada ahli waris lain, sehingga sisa harta juga diberikan kepada ${nm} (praktik yang diikuti KHI dan banyak ulama kontemporer; sebagian ulama klasik menyerahkannya ke Baitul Mal).` });
      }
    }
  }

  // ---- 6. Bagi ke tiap baris ----
  for (const [g, share] of groupShare) {
    if (g.keys.length === 1) { rows[g.keys[0]].final = rows[g.keys[0]].final.add(share); continue; }
    const n = g.keys.reduce((a, k) => a + c[k], 0);
    for (const k of g.keys) rows[k].final = rows[k].final.add(share.mul(F(c[k], n)));
  }
  if (asbKeys.length && asbShare.cmp(ZERO) > 0) {
    const w = (k) => (HEIR_BY_KEY[k].g === 'L' ? 2 : 1) * c[k];
    const W = asbKeys.reduce((a, k) => a + w(k), 0);
    for (const k of asbKeys) rows[k].final = rows[k].final.add(asbShare.mul(F(w(k), W)));
  }

  // Baris yang tidak mendapat apa-apa tanpa status
  for (const r of Object.values(rows)) {
    if (!r.status) { r.status = 'tidak'; r.ket.push('Tidak mendapat bagian dalam susunan ahli waris ini.'); }
  }

  if (!groups.length) { asalMasalah = 1n; totalSaham = 1n; }

  // Saham (berdasarkan asal masalah setelah tashih)
  let den = 1n;
  for (const r of Object.values(rows)) den = lcm(den, r.final.mul(F(1, r.count)).d);
  const out = HEIRS.filter((h) => rows[h.key]).map((h) => {
    const r = rows[h.key];
    return {
      key: r.key, label: r.label, count: r.count, status: r.status,
      fardh: r.status === 'mahjub' ? null : (r.fardhLabel || null),
      ashabah: r.ashabah,
      final: r.final, finalStr: r.final.toString(),
      perOrang: r.final.div(F(r.count)),
      saham: r.final.mul(F(den)).n, // saham kelompok dari total `den`
      ket: r.ket.join(' '),
    };
  });

  if (has('kakek') && (c.sdrKLk + c.sdrKPr + c.sdrALk + c.sdrAPr) > 0) {
    catatan.push("Kakek menghijab saudara kandung/seayah menurut pendapat Abu Bakar ra., Ibnu Abbas ra., dan mazhab Hanafi. Mazhab Syafi'i, Maliki, dan Hanbali membagi bersama (muqasamah), sehingga hasilnya bisa berbeda.");
  }
  if (has('ayah') && !desc) catatan.push('KHI Pasal 177 menetapkan ayah mendapat 1/3 bila pewaris tidak meninggalkan anak. Kalkulator ini mengikuti fiqh faraid jumhur (ayah sebagai ashabah).');

  return { rows: out, asalMasalah: Number(asalMasalah), totalSaham: totalSaham === null ? null : Number(totalSaham), totalAkhir: Number(den), kasus, catatan, gharrawain, musytarakah };
}

/**
 * Hitung harta bersih yang dibagikan.
 * Urutan: harta bersama dibagi dua, lalu biaya jenazah, utang, kemudian wasiat (maks 1/3 sisa).
 */
export function hartaBersih({ harta = 0, hartaBersama = false, biaya = 0, utang = 0, wasiat = 0 } = {}) {
  const n = (v) => Math.max(0, Number(v) || 0);
  harta = n(harta); biaya = n(biaya); utang = n(utang); wasiat = n(wasiat);
  const bagianPasangan = hartaBersama ? harta / 2 : 0;
  const hartaPewaris = harta - bagianPasangan;
  const setelahBiaya = Math.max(0, hartaPewaris - biaya);
  const setelahUtang = Math.max(0, setelahBiaya - utang);
  const maksWasiat = setelahUtang / 3;
  const wasiatDipakai = Math.min(wasiat, maksWasiat);
  const bersih = setelahUtang - wasiatDipakai;
  return {
    harta, bagianPasangan, hartaPewaris, biaya, utang, wasiat, maksWasiat, wasiatDipakai,
    wasiatDipotong: wasiat > maksWasiat + 1e-9,
    kurang: hartaPewaris < biaya + utang,
    bersih,
  };
}
