// 原材料表示とアレルギー(SPEC.md 13章)。表示の下書きを作るだけ。最後は店主が確かめる。
import { produceNeeds } from "./stock";
import type { MatLookup } from "./calc";
import type { Material, Product } from "./types";

/** 特定原材料(表示が必要な8品目) */
export const TOKUTEI = ["えび", "かに", "くるみ", "小麦", "そば", "卵", "乳成分", "落花生"] as const;
/** 特定原材料に準ずるもの(表示がすすめられている20品目) */
export const JUNZURU = [
  "アーモンド", "あわび", "いか", "いくら", "オレンジ", "カシューナッツ", "キウイフルーツ", "牛肉", "ごま", "さけ",
  "さば", "大豆", "鶏肉", "バナナ", "豚肉", "マカダミアナッツ", "もも", "やまいも", "りんご", "ゼラチン",
] as const;
const ALL_ALG: readonly string[] = [...TOKUTEI, ...JUNZURU];

/** 名前からアレルギーを推測する言葉 */
const ALG_RULES: [string, RegExp][] = [
  ["小麦", /小麦|薄力|強力|中力|全粒|ドゥノール|リスドォル|ふすま|パン粉|クッキー|ビスケット|グラノーラ/],
  ["卵", /卵|たまご|玉子|メレンゲ|マヨネーズ/],
  ["乳成分", /バター|(?<!ココナッツ|アーモンド|オーツ|ライス|ソイ)ミルク|生クリーム|チーズ|ヨーグルト|練乳|脱脂粉乳|スキム|ホワイトチョコ|(?<!豆)乳(?!化)/],
  ["くるみ", /くるみ|クルミ|胡桃|ウォールナット/],
  ["落花生", /落花生|ピーナッツ|ピーナツ/],
  ["そば", /そば|蕎麦/],
  ["えび", /えび|エビ|海老/],
  ["かに", /かに|カニ|蟹/],
  ["アーモンド", /アーモンド/],
  ["カシューナッツ", /カシュー/],
  ["マカダミアナッツ", /マカダミア/],
  ["ごま", /ごま|ゴマ|胡麻|セサミ/],
  ["大豆", /大豆|豆乳|きな粉|きなこ|おから|味噌|醤油|レシチン/],
  ["オレンジ", /オレンジ/],
  ["りんご", /りんご|リンゴ|林檎|アップル/],
  ["バナナ", /バナナ/],
  ["もも", /もも|モモ|桃|ピーチ/],
  ["キウイフルーツ", /キウイ/],
  ["ゼラチン", /ゼラチン/],
];

export function guessAllergens(name: string): string[] {
  const s = name.normalize("NFKC");
  return ALL_ALG.filter((a) => ALG_RULES.some(([k, re]) => k === a && re.test(s)));
}

/** 名前から添加物を推測(膨張剤・香料など) */
const ADD_RULES: [RegExp, string][] = [
  [/ベーキングパウダー|ベーキング|重曹|炭酸水素/, "膨張剤"],
  [/香料|エッセンス/, "香料"],
  [/色素|着色/, "着色料"],
  [/ペクチン|アガー/, "ゲル化剤"],
  [/乳化剤/, "乳化剤"],
];
function guessAdd(name: string): string | null {
  const s = name.normalize("NFKC");
  for (const [re, label] of ADD_RULES) if (re.test(s)) return label;
  return null;
}

/** 店主が決めた値、なければ推測 */
export function matAllergens(m: Pick<Material, "name" | "alg">): string[] {
  return m.alg ?? guessAllergens(m.name);
}
export function matIsAdd(m: Pick<Material, "name" | "add">): boolean {
  return m.add ?? guessAdd(m.name) !== null;
}
export function matLabel(m: Pick<Material, "name" | "label" | "add">): string {
  if (m.label?.trim()) return m.label.trim();
  if (m.add !== false) {
    const g = guessAdd(m.name);
    if (g) return g;
  }
  return m.name;
}

/** 材料1単位の重さ(g)。分からなければ null */
export function gramsPerUnit(m: Pick<Material, "unit" | "gpu" | "name">): number | null {
  const u = m.unit.trim().toLowerCase();
  if (u === "g" || u === "ml" || u === "cc") return 1;
  if (u === "kg" || u === "l") return 1000;
  if (m.gpu && m.gpu > 0) return m.gpu;
  if (/卵|たまご|玉子/.test(m.name) && /個|こ/.test(u)) return 50;
  return null;
}

export interface LabelItem {
  name: string;
  grams: number | null;
}

export interface IngredientLabel {
  /** 原材料(重い順) */
  main: LabelItem[];
  /** 添加物(重い順) */
  adds: LabelItem[];
  tokutei: string[];
  junzuru: string[];
  /** アレルギーをまだ確かめていない材料 */
  unchecked: Material[];
  /** 重さが分からない材料(並びは最後) */
  noWeight: Material[];
  /** 表示の文(原材料名:の後ろ) */
  text: string;
  /** 使っている材料(表示の順) */
  mats: Material[];
}

/** 商品の原材料表示の下書き。トッピングの枠は入れない。生地の行は元の材料に広げる */
export function ingredientLabel(p: Product, mat: MatLookup): IngredientLabel {
  const per = new Map<string, { m: Material; q: number }>();
  for (const x of produceNeeds(p, 1, "event", mat)) {
    if (x.kind !== "recipe") continue;
    const cur = per.get(x.mat.id);
    if (cur) cur.q += x.need;
    else per.set(x.mat.id, { m: x.mat, q: x.need });
  }
  // 1回分の量でそろえる(作る数 1 の量でも、比べるだけなので同じ)
  const byName = new Map<string, { name: string; grams: number | null; add: boolean; ms: Material[] }>();
  const noWeight: Material[] = [];
  const unchecked: Material[] = [];
  const algs = new Set<string>();
  for (const { m, q } of per.values()) {
    const name = matLabel(m);
    const gpu = gramsPerUnit(m);
    if (gpu === null) noWeight.push(m);
    if (m.alg === undefined) unchecked.push(m);
    for (const a of matAllergens(m)) algs.add(a);
    const add = matIsAdd(m);
    const key = (add ? "+" : "") + name;
    const g = gpu === null ? null : q * gpu;
    const cur = byName.get(key);
    if (cur) {
      cur.grams = cur.grams === null || g === null ? (cur.grams ?? g) : cur.grams + g;
      cur.ms.push(m);
    } else byName.set(key, { name, grams: g, add, ms: [m] });
  }
  const order = (xs: { grams: number | null }[]) => xs.sort((a, b) => (b.grams ?? -1) - (a.grams ?? -1));
  const all = [...byName.values()];
  const mainE = order(all.filter((x) => !x.add)) as typeof all;
  const addsE = order(all.filter((x) => x.add)) as typeof all;
  const main = mainE.map(({ name, grams }) => ({ name, grams }));
  const adds = addsE.map(({ name, grams }) => ({ name, grams }));
  const mats = [...mainE, ...addsE].flatMap((x) => x.ms);
  const tokutei = TOKUTEI.filter((a) => algs.has(a));
  const junzuru = JUNZURU.filter((a) => algs.has(a));
  const alg = [...tokutei, ...junzuru];
  const names = (xs: LabelItem[]) => xs.map((x) => x.name).join("、");
  let text = names(main);
  if (adds.length) text += ` / ${names(adds)}`;
  if (alg.length) text += `${text ? "、" : ""}(一部に${alg.join("・")}を含む)`;
  return { main, adds, tokutei, junzuru, unchecked, noWeight, text, mats };
}
