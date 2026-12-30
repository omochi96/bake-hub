// 並べ替えのできる一覧。右の ≡ を押したまま上下に動かす(指でもマウスでも)。矢印キーでも動く。
import { useRef, useState } from "preact/hooks";

/** 1行の高さ(px)。styles.css の .reorder li と合わせる */
const ROW = 52;

export function ReorderList({ items, onMove }: { items: { key: string; name: string; sub: string }[]; onMove: (from: number, to: number) => void }) {
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);
  const start = useRef(0);
  const clamp = (k: number) => Math.max(0, Math.min(items.length - 1, k));
  const to = drag ? clamp(drag.from + Math.round(drag.dy / ROW)) : -1;
  const shift = (k: number) => {
    if (!drag) return 0;
    if (k === drag.from) return drag.dy;
    if (k > drag.from && k <= to) return -ROW;
    if (k < drag.from && k >= to) return ROW;
    return 0;
  };
  return (
    <ul class={"reorder" + (drag ? " moving" : "")}>
      {items.map((x, k) => (
        <li key={x.key} class={drag?.from === k ? "held" : ""} style={{ transform: `translateY(${shift(k)}px)` }}>
          <span class="nm">{x.name}</span>
          <b>{x.sub}</b>
          <button
            class="grip"
            aria-label={`${x.name}を並べ替える(上下の矢印キーでも動きます)`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = e.clientY;
              setDrag({ from: k, dy: 0 });
            }}
            onPointerMove={(e) => drag && setDrag({ from: drag.from, dy: e.clientY - start.current })}
            onPointerUp={() => {
              if (!drag) return;
              setDrag(null);
              if (to !== drag.from) onMove(drag.from, to);
            }}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(e) => {
              const n = e.key === "ArrowUp" ? k - 1 : e.key === "ArrowDown" ? k + 1 : -1;
              if (n < 0 || n >= items.length) return;
              e.preventDefault();
              onMove(k, n);
            }}
          >
            ≡
          </button>
        </li>
      ))}
    </ul>
  );
}
