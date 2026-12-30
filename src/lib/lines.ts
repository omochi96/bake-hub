// ルセットの行の並べ替えと、計量のチェック(SPEC.md 3章「ルセット」)。画面に触らない計算だけ。
import type { Material, Product } from "./types";

/**
 * 行の並べ替え。idxs は同じ枠の行の位置(lines の中の番号)で、その中の from 番目を to 番目へ動かす。
 * ほかの枠の行の位置は変えない。
 */
export function moveLine<T>(lines: T[], idxs: number[], from: number, to: number): T[] {
  if (from === to || !(from in idxs) || !(to in idxs)) return lines;
  const xs = idxs.map((i) => lines[i]);
  xs.splice(to, 0, ...xs.splice(from, 1));
  const out = lines.slice();
  idxs.forEach((i, k) => (out[i] = xs[k]));
  return out;
}

/** 材料がルセット・包装資材のどこかで使われているか */
export function matUsed(id: string, prods: Pick<Product, "lines" | "packs" | "wpacks">[]): boolean {
  return prods.some((p) => [...p.lines, ...(p.packs ?? []), ...(p.wpacks ?? [])].some((l) => l.m === id));
}

/** 材料一覧に出す材料(消した印のないもの) */
export function liveMats(mats: Material[]): Material[] {
  return mats.filter((m) => !m.gone);
}

/** 計量のチェック。at は最後に付け外しした時刻、on は 行の名前 → チェックしたときの量 */
export interface Checks {
  at: number;
  on: Record<string, number>;
}

/** 前の仕込みのチェックが残って計量を忘れないよう、12時間で無効にする */
export const CHECK_MS = 12 * 3600_000;

/** チェックが有効か。量が変わったら(作る数を変えたら)外れる */
export function isChecked(c: Checks | undefined, key: string, need: number, now: number): boolean {
  return !!c && now - c.at < CHECK_MS && c.on[key] === need;
}

/** チェックの付け外し。古いチェックは捨ててから付ける */
export function toggleCheck(c: Checks | undefined, key: string, need: number, now: number): Checks {
  const on = c && now - c.at < CHECK_MS ? { ...c.on } : {};
  if (on[key] === need) delete on[key];
  else on[key] = need;
  return { at: now, on };
}
