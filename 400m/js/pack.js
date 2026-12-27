// 形・高さ・動き・音をまとめた1つのファイルを読む
const M = new Map();
export async function loadPack(url, onp) {
  const r = await fetch(url); if (!r.ok) throw new Error('pack ' + r.status); const total = 6292688; let got = 0; const parts = []; const rd = r.body?.getReader();
  let b; if (rd) { for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onp?.(Math.min(1, got / total)); } b = await new Blob(parts).arrayBuffer(); } else b = await r.arrayBuffer();
  const n = new DataView(b).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const k in idx) M.set(k, b.slice(idx[k][0], idx[k][0] + idx[k][1]));
}
export const buf = u => M.get(u.split('/').pop());
export const json = u => JSON.parse(new TextDecoder().decode(new Uint8Array(buf(u))));
