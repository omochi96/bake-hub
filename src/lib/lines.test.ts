import { describe, expect, it } from "vitest";
import { CHECK_MS, isChecked, matUsed, moveLine, toggleCheck } from "./lines";

describe("行の並べ替え", () => {
  it("上へも下へも動かせる", () => {
    expect(moveLine(["a", "b", "c"], [0, 1, 2], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveLine(["a", "b", "c"], [0, 1, 2], 2, 0)).toEqual(["c", "a", "b"]);
  });
  it("ほかの枠の行は動かさない", () => {
    expect(moveLine(["a", "X", "b", "Y", "c"], [0, 2, 4], 2, 0)).toEqual(["c", "X", "a", "Y", "b"]);
  });
  it("範囲の外なら何もしない", () => {
    const xs = ["a", "b"];
    expect(moveLine(xs, [0, 1], 0, 5)).toBe(xs);
  });
});

describe("計量のチェック", () => {
  it("付け外しできる", () => {
    const c = toggleCheck(undefined, "粉", 200, 1000);
    expect(isChecked(c, "粉", 200, 2000)).toBe(true);
    expect(isChecked(toggleCheck(c, "粉", 200, 2000), "粉", 200, 3000)).toBe(false);
  });
  it("量が変わったら外れる", () => {
    expect(isChecked(toggleCheck(undefined, "粉", 200, 0), "粉", 400, 1)).toBe(false);
  });
  it("12時間たったら全部外れる", () => {
    const c = toggleCheck(undefined, "粉", 200, 0);
    expect(isChecked(c, "粉", 200, CHECK_MS)).toBe(false);
    expect(toggleCheck(c, "卵", 1, CHECK_MS).on).toEqual({ 卵: 1 });
  });
});

it("ルセットか包装資材で使っている材料が分かる", () => {
  const ps = [{ lines: [{ m: "a", qty: 1 }], packs: [{ m: "b", qty: 1 }], wpacks: [{ m: "c", qty: 1 }] }];
  expect(["a", "b", "c", "d"].map((x) => matUsed(x, ps))).toEqual([true, true, true, false]);
});
