// ホーム
import heroImg from "../assets/home-cookies.jpg";
import logoMark from "../assets/logo-mark.jpg";
import { useData } from "../data/store";
import { period } from "../lib/calc";
import { daysUntil, today, yen } from "../lib/format";
import { go } from "../ui/router";
import { schedTime, upcoming } from "./Events";

export function Home() {
  const d = useData();
  const td = today();
  const up = upcoming(d.sched, td).slice(0, 3);
  const now = new Date();
  // 売上タブの利益率カードと同じ計算(SPEC.md 4章)
  const sum = (month: number) => period(now.getFullYear(), month, d.events, d.base, d.cfg, now, d.wsales ?? []);
  const cur = sum(now.getMonth() + 1);
  const yr = sum(0);
  return (
    <>
      <div class="hero">
        <img class="ph-main" src={heroImg} alt="" width="1333" height="1050" />
        <img class="ph-logo" src={logoMark} alt="" />
      </div>
      <h1>ホーム</h1>
      {up.length ? (
        <>
          {(() => {
            const x = up[0];
            const dd = daysUntil(x.date, td);
            return (
              <button class="card next evb" onClick={() => go.event(x.id)}>
                <small>次回のイベント{dd === 0 ? "(今日)" : `(あと${dd}日)`}</small>
                <div class="nm">{x.name}</div>
                <div>{schedTime(x, false)}</div>
                <div>{x.place}</div>
              </button>
            );
          })()}
          {up.slice(1).map((y) => (
            <button key={y.id} class="card sm evb" onClick={() => go.event(y.id)}>
              <b>{y.name}</b>
              <br />
              <small>
                {schedTime(y, false)}・{y.place}
              </small>
            </button>
          ))}
        </>
      ) : (
        <div class="card">
          <small>出店予定はまだありません。イベントのタブで登録できます。</small>
        </div>
      )}
      <div class="card">
        <h2>売上と粗利益</h2>
        <div class="res">
          <div>
            <span>今月の売上</span>
            <b>{yen(cur.sales)}</b>
          </div>
          <div>
            <span>今年の売上</span>
            <b>{yen(yr.sales)}</b>
          </div>
          <div>
            <span>イベント回数</span>
            <b>{d.events.length}</b>
          </div>
          <div class={cur.sales < cur.cost ? "neg" : ""}>
            <span>今月の粗利益</span>
            <b>{yen(cur.sales - cur.cost)}</b>
          </div>
          <div class={yr.sales < yr.cost ? "neg" : ""}>
            <span>今年の粗利益</span>
            <b>{yen(yr.sales - yr.cost)}</b>
          </div>
        </div>
        <small class="mut">粗利益 = 売上 − 原価(手数料や出店料などを引く前)</small>
      </div>
      <a class="btn" href="https://admin.thebase.in/" target="_blank" rel="noopener">
        BASE管理画面を開く
      </a>
    </>
  );
}
