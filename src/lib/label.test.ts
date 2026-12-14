import { describe, expect, it } from "vitest";
import { matLookup } from "./calc";
import { guessAllergens, ingredientLabel } from "./label";
import type { Material, Product } from "./types";

const M = (id: string, name: string, unit = "g", extra: Partial<Material> = {}): Material => ({ id, name, unit, packQty: 1, packPrice: 1, qty: 0, min: 0, ...extra });

describe("アレルギーの推測", () => {
  it("名前から", () => {
    expect(guessAllergens("薄力粉")).toEqual(["小麦"]);
    expect(guessAllergens("無塩バター")).toEqual(["乳成分"]);
    expect(guessAllergens("豆乳")).toEqual(["大豆"]);
    expect(guessAllergens("ココナッツミルク")).toEqual([]);
    expect(guessAllergens("アーモンドプードル")).toEqual(["アーモンド"]);
  });
});

describe("原材料表示", () => {
  const mats = [
    M("fl", "薄力粉", "g", { label: "小麦粉" }),
    M("bt", "バター"),
    M("su", "砂糖"),
    M("eg", "卵", "個"),
    M("bp", "ベーキングパウダー"),
    M("ch", "チョコチップ", "g", { alg: ["乳成分", "大豆"] }),
    M("st", "強力粉", "g", { label: "小麦粉", alg: ["小麦"] }),
  ];
  const p: Product = {
    id: "p", genre: "焼き菓子", name: "クッキー", yield: 10, extra: 0, stock: 0, min: 0, price: 0, whole: 0,
    lines: [
      { m: "fl", qty: 150 },
      { m: "bt", qty: 100 },
      { m: "su", qty: 80 },
      { m: "eg", qty: 1 },
      { m: "bp", qty: 3 },
      { m: "ch", qty: 60 },
      { m: "st", qty: 50 },
    ],
  };
  it("重い順、同じ表示名はまとめる、添加物は / のあと、アレルギーを最後に", () => {
    const r = ingredientLabel(p, matLookup(mats));
    expect(r.text).toBe("小麦粉、バター、砂糖、チョコチップ、卵 / 膨張剤、(一部に小麦・卵・乳成分・大豆を含む)");
    expect(r.tokutei).toEqual(["小麦", "卵", "乳成分"]);
    expect(r.junzuru).toEqual(["大豆"]);
    expect(r.unchecked.map((m) => m.id)).toEqual(["fl", "bt", "su", "eg", "bp"]);
    expect(r.noWeight).toEqual([]);
  });
});
