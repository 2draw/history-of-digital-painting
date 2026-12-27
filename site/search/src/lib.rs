// Full-text search for the encyclopedia, in one small WebAssembly file. search.js hands it the text of every article;
// there is no index, because reading all of it takes a few milliseconds. build.sh makes engine.wasm.
#![no_std]
#![allow(static_mut_refs)]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }

const MAX: usize = 1 << 20; const HITS: usize = 1 << 16; const DOCS: usize = 2048; const TERMS: usize = 8; const ROW: usize = 24; const TOP: usize = 40;
static LATIN: &[u8; 192] = include_bytes!("latin.txt");
static mut TEXT: [u8; MAX] = [0; MAX];
// The text again in plain lowercase letters, and where each of its bytes came from.
static mut FOLD: [u8; MAX] = [0; MAX]; static mut FROM: [u32; MAX] = [0; MAX]; static mut FLEN: usize = 0;
static mut START: [u32; DOCS + 1] = [0; DOCS + 1]; static mut ND: usize = 0;
static mut QUERY: [u8; 1024] = [0; 1024]; static mut Q: [u8; 1024] = [0; 1024]; static mut QF: [u32; 1024] = [0; 1024];
#[derive(Clone, Copy)] struct Hit { at: u32, len: u8, term: u8, doc: u16 }
static mut HIT: [Hit; HITS] = [Hit { at: 0, len: 0, term: 0, doc: 0 }; HITS];
static mut SCORE: [f32; DOCS] = [0.0; DOCS]; static mut SEEN: [u8; DOCS] = [0; DOCS]; static mut OUT: [u32; TOP * ROW] = [0; TOP * ROW];

#[no_mangle] pub extern "C" fn text() -> *mut u8 { unsafe { TEXT.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn query() -> *mut u8 { unsafe { QUERY.as_mut_ptr() } }
#[no_mangle] pub extern "C" fn out() -> *mut u32 { unsafe { OUT.as_mut_ptr() } }

// Capital and accented letters become plain ones, and curly quotes and dashes become straight.
fn fold(src: &[u8], dst: &mut [u8], from: &mut [u32]) -> usize { let (mut i, mut n) = (0, 0);
  while i < src.len() { let c = src[i]; let (mut l, mut o) = (1, c);
    if c.is_ascii_uppercase() { o = c + 32 }
    else if (0xc3..=0xc5).contains(&c) && i + 1 < src.len() { let k = ((c as usize & 31) << 6 | (src[i + 1] as usize & 63)) - 0xc0; if LATIN[k] != b'?' { o = LATIN[k]; l = 2 } }
    else if c == 0xe2 && i + 2 < src.len() && src[i + 1] == 0x80 { let o2 = match src[i + 2] { 0x90..=0x95 => b'-', 0x98 | 0x99 => b'\'', 0x9c | 0x9d => b'"', 0xa6 => b'.', _ => 0 }; if o2 > 0 { o = o2; l = 3 } }
    if n + 1 >= dst.len() { break } dst[n] = o; from[n] = i as u32; n += 1; i += l; }
  from[n] = i as u32; n }
fn letter(c: u8) -> bool { c.is_ascii_alphanumeric() || c >= 128 }

// Articles are separated by a 0. The first line is the title; a line that starts with a 1 is a heading.
#[no_mangle] pub extern "C" fn ready(n: usize) -> usize { unsafe { FLEN = fold(&TEXT[..n], &mut FOLD, &mut FROM); ND = 1; START[0] = 0; for i in 0..FLEN { if FOLD[i] == 0 && ND < DOCS { START[ND] = i as u32 + 1; ND += 1 } } START[ND] = FLEN as u32 + 1; ND } }

// Fills OUT with the best articles: article, bytes of the passage, the heading above it, and what to mark. Returns how many match.
#[no_mangle] pub extern "C" fn find(n: usize) -> usize { unsafe {
  let qn = fold(&QUERY[..n.min(1000)], &mut Q, &mut QF); let mut term = [(0usize, 0usize); TERMS]; let mut nt = 0; let mut i = 0;
  while i < qn && nt < TERMS { if Q[i] == b'"' { let s = i + 1; let mut e = s; while e < qn && Q[e] != b'"' { e += 1 } if e > s && e < qn { term[nt] = (s, e); nt += 1; i = e + 1; continue } }
    if !letter(Q[i]) { i += 1; continue } let s = i; while i < qn && letter(Q[i]) { i += 1 } let mut e = i;
    // plurals: brushes finds brush, layers finds layer
    if e - s > 3 && Q[e - 1] == b's' && Q[e - 2] != b's' { e -= 1; if e - s > 4 && Q[e - 1] == b'e' && (Q[e - 2] == b'h' || Q[e - 2] == b'x' || Q[e - 2] == b's') { e -= 1 } }
    term[nt] = (s, e); nt += 1 }
  // little words count only when there is nothing else to look for
  let small = |t: (usize, usize)| SMALL.split(|c| *c == b' ').any(|w| *w == Q[t.0..t.1]); if term[..nt].iter().any(|t| !small(*t)) { let mut m = 0; for k in 0..nt { if !small(term[k]) { term[m] = term[k]; m += 1 } } nt = m }
  if nt == 0 { return 0 } let f = &FOLD[..FLEN]; let mut nh = 0; let mut df = [0u32; TERMS];
  for k in 0..nt { let t = &Q[term[k].0..term[k].1]; let any = t[0] >= 128; let (mut d, mut last) = (0, usize::MAX); let mut i = 0;
    while i + t.len() <= f.len() { if f[i] == 0 { d += 1 } if f[i] == t[0] && (any || i == 0 || !letter(f[i - 1])) && f[i..i + t.len()] == *t && (any || t.len() > 2 || k + 1 == nt || i + t.len() >= f.len() || !letter(f[i + t.len()])) && nh < HITS { HIT[nh] = Hit { at: i as u32, len: t.len() as u8, term: k as u8, doc: d as u16 }; nh += 1; if d != last { df[k] += 1; last = d } i += t.len(); continue } i += 1 } }
  SCORE[..ND].fill(0.0); SEEN[..ND].fill(0); let full = ((1u32 << nt) - 1) as u8;
  let mut a = 0; while a < nh { let (d, k) = (HIT[a].doc as usize, HIT[a].term as usize); let (s, e) = (START[d] as usize, START[d + 1] as usize); let mut tf = 0.0; let mut bonus = 0.0; let title = { let mut x = s; while x < f.len() && f[x] != b'\n' && f[x] != 0 { x += 1 } x };
    while a < nh && HIT[a].doc as usize == d && HIT[a].term as usize == k { let h = HIT[a]; let p = h.at as usize; let end = p + h.len as usize; let whole = end >= f.len() || !letter(f[end]) || (f[end] == b's' && (end + 1 >= f.len() || !letter(f[end + 1]))); tf += if whole { 1.0 } else { 0.5 };
      if p < title { let b = if p == s && end == title { 9.0 } else if whole { 5.0 } else if p == s { 4.0 } else { 3.0 }; if b > bonus { bonus = b } }
      else { let mut x = p; while f[x - 1] != b'\n' && f[x - 1] != 0 { x -= 1 } if f[x] == 1 && bonus < 1.0 { bonus = 1.0 } }
      // words of the query side by side
      if k > 0 && p > 1 { let w = &Q[term[k - 1].0..term[k - 1].1]; let q = p - 1; if q >= w.len() && !letter(f[q]) && (f[q - w.len()..q] == *w || (q > w.len() && f[q - 1] == b's' && f[q - 1 - w.len()..q - 1] == *w)) && bonus < 6.0 { bonus += if whole { 3.0 } else { 1.0 } } } a += 1 }
    let idf = squash_idf(ND as f32 / df[k] as f32); let len = (e - s) as f32 * ND as f32 / FLEN as f32; SCORE[d] += idf * (tf * 2.2 / (tf + 0.6 + 0.6 * len) + bonus); SEEN[d] |= 1 << k }
  // every word if any article has them all, otherwise as many as possible
  let mut best = 0; for d in 0..ND { let c = SEEN[d].count_ones(); if c > best { best = c } } if best == 0 { return 0 } let mut count = 0;
  for d in 0..ND { if SEEN[d].count_ones() < best || (best as usize == nt && SEEN[d] != full) { SCORE[d] = 0.0 } else { count += 1 } }
  for r in 0..count.min(TOP) { let mut d = 0; for x in 1..ND { if SCORE[x] > SCORE[d] { d = x } } SCORE[d] = 0.0; passage(d, nh, &mut OUT[r * ROW..(r + 1) * ROW]) }
  count } }
static SMALL: &[u8] = b"a an and are as at be by for from how in is it its of on or that the this to was were what when where which who why with";
fn ln(x: f32) -> f32 { let b = x.to_bits(); let e = (b >> 23) as i32 - 127; let m = f32::from_bits((b & 0x7f_ffff) | 0x3f80_0000); let z = (m - 1.0) / (m + 1.0); let q = z * z; 2.0 * z * (1.0 + q * (0.333_333_3 + q * (0.2 + q * (0.142_857_1 + q * 0.111_111_1)))) + e as f32 * 0.693_147_2 }
fn squash_idf(x: f32) -> f32 { ln(1.0 + x) }

// The line with the most of the words in it, cut to about 170 letters around them.
unsafe fn passage(d: usize, nh: usize, o: &mut [u32]) { let f = &FOLD[..FLEN]; let s = START[d] as usize; let e = (START[d + 1] as usize - 1).min(FLEN); let h = &HIT[..nh]; let (mut top, mut l0, mut l1, mut first) = (-1i32, s, s, s); let mut x = s; let mut line = 0;
  while x <= e { let mut y = x; while y < e && f[y] != b'\n' { y += 1 }
    if line > 0 && f[x.min(FLEN - 1)] != 1 { let (mut set, mut c, mut p0) = (0u32, 0, x); for k in h { if k.at as usize >= x && (k.at as usize) < y { if set == 0 || (k.at as usize) < p0 { p0 = k.at as usize } set |= 1 << k.term; c += 1 } } let v = set.count_ones() as i32 * 100 + if c > 9 { 9 } else { c } - line.min(60) as i32 / 6 - if y - x < 40 { 12 } else { 0 }; if set > 0 && v > top || top < 0 && l1 == s { if set > 0 { top = v } l0 = x; l1 = y; first = p0 } }
    line += 1; if y >= e { break } x = y + 1 }
  let (mut a, mut b) = (l0, l1); if b - a > 190 { a = if first > l0 + 60 { first - 50 } else { l0 }; if a + 170 > l1 { a = l1 - 170 } while a > l0 && f[a - 1] != b' ' { a -= 1 } if a + 170 < l1 { b = a + 170; while b > a + 100 && f[b] != b' ' { b -= 1 } } }
  let mut g = 0; let mut i = l0; while i > s { i -= 1; if f[i] == 1 { g = i + 1; break } }
  o.fill(0); o[0] = d as u32; o[1] = FROM[a]; o[2] = FROM[b]; o[3] = if g > 0 { FROM[g] } else { 0 }; o[4] = (a > l0) as u32 | ((b < l1) as u32) << 1; let mut n = 0;
  // marks in the order they stand in the passage
  let mut at = a; while n < 9 { let mut z = Hit { at: u32::MAX, len: 0, term: 0, doc: 0 }; for k in h { if k.at as usize >= at && (k.at as usize + k.len as usize) <= b && k.at < z.at { z = *k } } if z.len == 0 { break } let mut q = z.at as usize + z.len as usize; if f[z.at as usize] < 128 { while q < b && letter(f[q]) { q += 1 } } o[6 + n * 2] = FROM[z.at as usize]; o[7 + n * 2] = FROM[q]; n += 1; at = q } o[5] = n as u32 }
