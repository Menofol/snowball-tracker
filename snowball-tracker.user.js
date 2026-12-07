// ==UserScript==
// @name         Snowball Tracker for Discord
// @namespace    https://github.com/Menofol/snowball-tracker
// @version      1.2.0
// @description  Live overlay for the Discord Snowball bot: stats, cooldowns, leaderboards, streaks
// @match        https://discord.com/channels/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Menofol/snowball-tracker/main/snowball-tracker.user.js
// @downloadURL  https://raw.githubusercontent.com/Menofol/snowball-tracker/main/snowball-tracker.user.js
// ==/UserScript==

(() => {
  const VERSION = "1.2.0";
  // Your names are entered in the ⚙️ panel and saved in the browser. You may also prefill them here.
  const CFG = { targets: [], throwCd: 3, collectCd: 14, maxCards: 100 };

  window._sb?.cleanup?.();

  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const has = (s, t) => s.toLowerCase().includes(t.toLowerCase());
  const isMine = s => CFG.targets.some(t => has(s, t));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = n => Number(n).toLocaleString("en-US");
  const fmtDur = m => m < 60 ? Math.round(m) + " min" : m < 1440 ? (m / 60).toFixed(1) + " h" : (m / 1440).toFixed(1) + " d";

  // ───────────── storage (Discord removes window.localStorage, so fall back to an iframe) ─────────────
  const KEY = "snowball-tracker:v1";
  let ifr = null;
  const store = (() => {
    let ls = null, mem = null;
    try { ls = window.localStorage; ls.getItem(KEY); } catch { ls = null; }
    if (!ls) {
      try {
        ifr = document.createElement("iframe"); ifr.style.display = "none"; document.body.appendChild(ifr);
        ls = ifr.contentWindow.localStorage; ls.getItem(KEY);
      } catch { ls = null; }
    }
    return {
      get() { try { return ls ? JSON.parse(ls.getItem(KEY)) : mem; } catch { return null; } },
      set(o) { try { ls ? ls.setItem(KEY, JSON.stringify(o)) : (mem = o); } catch {} },
      del() { try { ls ? ls.removeItem(KEY) : (mem = null); } catch {} },
    };
  })();
  const saved = store.get() || {};
  const cleanNames = a => (Array.isArray(a) ? a : []).map(x => String(x).trim()).filter(x => x.length >= 2 && !/^your_/i.test(x));
  CFG.targets = cleanNames(saved.targets?.length ? saved.targets : CFG.targets);
  if (saved.cd > 0) CFG.collectCd = saved.cd;

  // message text from DOM, emoji images replaced with their alt text
  const textOf = el => {
    let out = "";
    const BLK = /^(DIV|P|LI|BR|H\d|BLOCKQUOTE|PRE|ARTICLE|SECTION|HEADER)$/;
    const w = n => {
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeType !== 1) return;
      if (n.tagName === "IMG") { out += n.alt || ""; return; }
      const b = BLK.test(n.tagName);
      if (b && out && !out.endsWith("\n")) out += "\n";
      n.childNodes.forEach(w);
      if (b && !out.endsWith("\n")) out += "\n";
    };
    w(el);
    return out;
  };

  // ───────────── styles ─────────────
  const style = document.createElement("style");
  style.textContent = `
  @keyframes sb-in{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
  @keyframes sb-pop{from{opacity:0;transform:translateY(-10px) scale(.92)}to{opacity:1;transform:none}}
  @keyframes sb-flash{0%{background:rgba(255,255,255,.14)}100%{background:rgba(43,45,49,.85)}}
  @keyframes sb-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
  @keyframes sb-ready{0%{transform:scale(1);box-shadow:0 0 0 0 rgba(35,165,90,.7)}50%{transform:scale(1.04)}100%{transform:scale(1);box-shadow:0 0 0 12px rgba(35,165,90,0)}}
  @keyframes sb-float{0%{opacity:0;transform:translate(-50%,6px) scale(.7)}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-34px) scale(1.15)}}
  @keyframes sb-glow{0%,100%{opacity:.55}50%{opacity:1}}
  @keyframes sb-dots{0%,80%,100%{opacity:.2}40%{opacity:1}}
  @keyframes sb-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  @keyframes sb-row{from{opacity:0;transform:translateX(-10px)}to{opacity:1;transform:none}}
  @keyframes sb-shine{0%{background-position:-200% 0}100%{background-position:200% 0}}
  @keyframes sb-burst{0%{transform:scale(.4);opacity:1}100%{transform:scale(2.4);opacity:0}}

  #sb-feed{position:fixed;top:55px;right:260px;width:400px;max-height:80vh;z-index:99999;display:flex;flex-direction:column;
    color:#e3e5e8;font:13px/1.35 "Segoe UI",system-ui,sans-serif;overflow:hidden;border-radius:16px;
    background:linear-gradient(160deg,rgba(30,31,34,.96),rgba(22,24,28,.96));
    border:1px solid rgba(255,255,255,.08);backdrop-filter:blur(14px);
    box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(88,101,242,.12),inset 0 1px 0 rgba(255,255,255,.06);
    animation:sb-pop .35s cubic-bezier(.2,.9,.3,1.2)}
  #sb-feed.shake{animation:sb-shake .45s;border-color:#da373c;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 28px rgba(218,55,60,.55)}
  #sb-feed *{box-sizing:border-box}
  #sb-head{position:relative;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;
    cursor:move;user-select:none;background:linear-gradient(90deg,#2b2d4a,#2b3a55 60%,#2b2d31);
    border-bottom:1px solid rgba(255,255,255,.07);overflow:hidden}
  #sb-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  #sb-head>*:not(canvas){position:relative}
  #sb-title{font-weight:700;letter-spacing:.2px;text-shadow:0 1px 8px rgba(0,168,252,.5)}
  #sb-n{display:inline-block;min-width:18px;padding:0 6px;margin-left:4px;border-radius:9px;background:rgba(255,255,255,.14);
    text-align:center;font-size:11px;transition:transform .2s}
  #sb-n.bump{transform:scale(1.35)}
  .sb-btn{border:0;border-radius:7px;padding:4px 9px;cursor:pointer;color:#fff;font-size:12px;
    background:rgba(255,255,255,.1);transition:background .15s,transform .15s}
  .sb-btn:hover{background:rgba(255,255,255,.2);transform:translateY(-1px)}
  .sb-btn:active{transform:scale(.92)}
  .sb-btn.red:hover{background:#da373c}
  .sb-btn.on{background:#23a55a}

  #sb-stats{padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:7px;background:rgba(0,0,0,.18)}
  .sb-tile{position:relative;padding:7px 4px 9px;border-radius:10px;text-align:center;background:rgba(255,255,255,.04);
    border:1px solid rgba(255,255,255,.05);transition:transform .2s,background .2s,box-shadow .3s,border-color .3s}
  .sb-tile:hover{transform:translateY(-2px);background:rgba(255,255,255,.08)}
  .sb-tile.can{border-color:#23a55a;box-shadow:0 0 14px rgba(35,165,90,.55)}
  .sb-tile.can::after{content:"🛒";position:absolute;top:2px;right:4px;font-size:11px}
  .sb-tile small{display:block;font-size:10px;color:#949ba4;margin-bottom:2px}
  .sb-tile b{font-size:15px;font-variant-numeric:tabular-nums}
  .sb-mini{position:absolute;left:8px;right:8px;bottom:3px;height:3px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}
  .sb-mini i{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(var(--p,0));
    background:linear-gradient(90deg,#00a8fc,#5865f2);transition:transform .6s cubic-bezier(.2,.8,.2,1)}
  .sb-pop{position:absolute;left:50%;top:6px;font-weight:800;font-size:13px;pointer-events:none;white-space:nowrap;
    animation:sb-float 1.1s ease-out forwards;text-shadow:0 2px 6px rgba(0,0,0,.6)}
  #sb-cd{padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:rgba(0,0,0,.28);border-top:1px solid rgba(255,255,255,.04)}
  .sb-cd{padding:6px 9px;border-radius:9px;background:rgba(255,255,255,.04);font-weight:700;font-size:12px;color:#f0b232;transition:color .25s,background .25s}
  .sb-cd.ready{color:#3ddc84;background:rgba(35,165,90,.12)}
  .sb-cd.pulse{animation:sb-ready .7s ease-out}
  .sb-bar{height:4px;margin-top:5px;border-radius:2px;background:rgba(255,255,255,.1);overflow:hidden}
  .sb-bar i{display:block;height:100%;transform-origin:left;transform:scaleX(0);background:currentColor;transition:transform .12s linear;border-radius:2px}
  #sb-ses{padding:8px 10px;display:grid;grid-template-columns:1fr 1.25fr 1fr 1.1fr;gap:6px;background:rgba(0,0,0,.28);
    border-bottom:1px solid rgba(255,255,255,.06)}
  #sb-ses .sb-chip b{font-size:12px;font-variant-numeric:tabular-nums;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #sb-ses .sb-chip.click{cursor:pointer;transition:background .15s}
  #sb-ses .sb-chip.click:hover{background:rgba(218,55,60,.25)}
  #sb-sp{grid-column:1/-1;width:100%;height:26px;border-radius:6px;background:rgba(0,0,0,.2)}
  #s-st.hot{color:#ff8a3d;text-shadow:0 0 10px rgba(255,138,61,.8)}
  #sb-list{padding:10px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin;scrollbar-color:#3f4147 transparent}
  .sb-card{padding:8px 10px;border-radius:10px;border-left:4px solid var(--c);position:relative;
    background:rgba(43,45,49,.85);animation:sb-in .35s cubic-bezier(.2,.9,.3,1.1);
    box-shadow:0 2px 10px rgba(0,0,0,.25),inset 0 0 24px -14px var(--c)}
  .sb-card.flash{animation:sb-flash .6s ease-out}
  .sb-card .h{display:flex;justify-content:space-between;font-size:11px;color:#949ba4;margin-bottom:4px}
  .sb-card .h b{color:var(--c);font-size:12px}
  @property --c{syntax:"<color>";inherits:true;initial-value:#f0b232}
  @keyframes sb-morph{from{opacity:0;transform:translateY(8px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}
  @keyframes sb-sweep{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
  @keyframes sb-spin{to{transform:rotate(360deg)}}
  @keyframes sb-done{0%{transform:scale(1)}40%{transform:scale(1.03)}100%{transform:scale(1)}}
  .sb-card{transition:--c .5s ease}
  .sb-card.morph{animation:sb-done .5s ease-out}
  .sb-card.morph .b{animation:sb-morph .45s cubic-bezier(.2,.9,.3,1.1)}
  .sb-pend .b{display:flex;align-items:center;gap:9px;color:#b5bac1}
  .sb-spin{width:14px;height:14px;flex-shrink:0;border-radius:50%;border:2px solid rgba(255,255,255,.15);border-top-color:var(--c);animation:sb-spin .8s linear infinite}
  .sb-track{position:relative;height:3px;margin-top:7px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}
  .sb-track i{position:absolute;top:0;bottom:0;left:0;width:38%;border-radius:2px;background:linear-gradient(90deg,transparent,var(--c),transparent);animation:sb-sweep 1.2s ease-in-out infinite}
  .sb-card .el{font-variant-numeric:tabular-nums}
  .sb-chips{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:2px}
  .sb-chip{padding:4px 6px;border-radius:7px;background:rgba(0,0,0,.25);text-align:center}
  .sb-chip small{display:block;font-size:10px;color:#949ba4}
  .sb-up{margin-top:7px;display:grid;gap:5px}
  .sb-up div{display:grid;grid-template-columns:96px 1fr 38px;align-items:center;gap:7px;font-size:11px}
  .sb-up .t{height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
  .sb-up .t i{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(var(--p));
    background:linear-gradient(90deg,#a855f7,#5865f2);animation:sb-grow .8s cubic-bezier(.2,.8,.2,1) backwards}
  .sb-up span:last-child{text-align:right;color:#b5bac1;font-variant-numeric:tabular-nums}
  .sb-row{margin-top:5px;padding:6px 8px;border-radius:8px;background:rgba(0,0,0,.25);display:flex;
    justify-content:space-between;align-items:center;transition:transform .15s}
  .sb-row:hover{transform:translateX(3px)}
  .sb-price{padding:2px 8px;border-radius:6px;font-size:11px;font-weight:700;color:#fff}
  .sb-price.ok{background:#23a55a;animation:sb-glow 1.4s infinite}
  .sb-price.no{background:#383a40}

  .sb-lb{display:grid;gap:3px;margin-top:2px}
  .sb-lr{position:relative;display:grid;grid-template-columns:26px 1fr auto;gap:6px;align-items:center;padding:4px 7px;
    border-radius:7px;background:rgba(0,0,0,.22);overflow:hidden;font-size:12px;
    animation:sb-row .35s backwards;animation-delay:calc(var(--i)*45ms)}
  .sb-lr .f{position:absolute;inset:0;transform-origin:left;transform:scaleX(var(--p));opacity:.16;background:var(--g);
    animation:sb-grow .9s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i)*45ms)}
  .sb-lr>*:not(.f){position:relative}
  .sb-lr .p{text-align:center;font-weight:700;color:#949ba4}
  .sb-lr .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sb-lr .v{font-variant-numeric:tabular-nums;font-weight:700}
  .sb-lr.g1{--g:#f0b232}.sb-lr.g2{--g:#c0c5cc}.sb-lr.g3{--g:#cd7f32}
  .sb-lr.me{outline:1px solid #5865f2;background:rgba(88,101,242,.22)}
  .sb-lr.me .nm{color:#9aa5ff;font-weight:700}
  .sb-lr:not(.g1):not(.g2):not(.g3){--g:#5865f2}
  .sb-lr.g1 .nm{background:linear-gradient(90deg,#f0b232,#fff3b0,#f0b232);background-size:200% 100%;
    -webkit-background-clip:text;background-clip:text;color:transparent;animation:sb-shine 3s linear infinite}
  .sb-me{margin-top:6px;padding:7px 9px;border-radius:9px;display:flex;justify-content:space-between;align-items:center;
    background:linear-gradient(90deg,rgba(88,101,242,.3),rgba(88,101,242,.08));border:1px solid rgba(88,101,242,.5)}
  .sb-me b{font-size:16px}
  .sb-d{font-size:11px;font-weight:700;margin-left:6px}
  .sb-d.up{color:#3ddc84}.sb-d.dn{color:#da373c}.sb-d.eq{color:#949ba4}
  .sb-gap{margin-top:5px;font-size:11px;color:#b5bac1;display:flex;gap:10px;flex-wrap:wrap}

  .sb-buy{display:flex;align-items:center;gap:10px}
  .sb-buy .ic{font-size:26px;position:relative}
  .sb-buy .ic::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid var(--c);
    opacity:0;pointer-events:none;animation:sb-burst .9s ease-out forwards}
  .sb-lv{display:flex;gap:2px;margin-top:5px}
  .sb-lv i{flex:1;height:5px;border-radius:2px;background:rgba(255,255,255,.1)}
  .sb-lv i.on{background:linear-gradient(90deg,#a855f7,#5865f2)}
  .sb-lv i.new{background:#3ddc84;animation:sb-glow .8s 3}

    .sb-goal{margin-top:6px;padding:6px 9px;border-radius:8px;background:rgba(240,178,50,.12);border:1px solid rgba(240,178,50,.25);font-size:12px}
  #sb-set{display:none;position:absolute;left:0;right:0;top:44px;bottom:0;z-index:6;padding:14px;overflow:auto;
    flex-direction:column;gap:11px;background:rgba(22,24,28,.98)}
  #sb-set.open{display:flex;animation:sb-in .25s}
  #sb-set .t{font-weight:700;font-size:14px}
  #sb-set .t small{color:#949ba4;font-weight:400;margin-left:6px}
  #sb-set label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#b5bac1}
  #sb-set label small{color:#949ba4}
  #sb-set label.chk{flex-direction:row;align-items:center;gap:8px;color:#e3e5e8;font-size:13px}
  #sb-set input[type=text]{padding:7px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:#fff;font:inherit;outline:none}
  #sb-set input[type=text]:focus{border-color:#5865f2}
  .sb-sbtns{display:flex;gap:6px;flex-wrap:wrap}
  .sb-btn.pri{background:#5865f2}
  .sb-btn.pri:hover{background:#6d78f5}
  #sb-msg{font-size:12px;color:#f0b232;min-height:16px}
  #sb-ta{display:none;width:100%;height:110px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:#cfd2d6;font:11px monospace;padding:6px}
  #sb-ta.open{display:block}
  #sb-feed.min #sb-stats,#sb-feed.min #sb-list,#sb-feed.min #sb-ses,#sb-feed.min #sb-set{display:none}
  @media (prefers-reduced-motion:reduce){#sb-feed *,#sb-feed{animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(style);

  const box = document.createElement("div");
  box.id = "sb-feed";
  box.innerHTML = `
    <div id="sb-head"><canvas id="sb-cv"></canvas>
      <b id="sb-title">❄️ Snowball<span id="sb-n">0</span></b>
      <div><button class="sb-btn" id="sb-cfg" title="Settings">⚙️</button>
      <button class="sb-btn" id="sb-snd" title="Sound">🔕</button>
      <button class="sb-btn" id="sb-min" title="Minimize">—</button>
      <button class="sb-btn" id="sb-clr">Clear</button>
      <button class="sb-btn red" id="sb-x">✕</button></div></div>
    <div id="sb-set">
      <div class="t">Settings<small>v${VERSION}</small></div>
      <label>Your names / IDs <small>comma-separated: username, display name, user ID (case-insensitive)</small>
        <input type="text" id="sb-in-t" placeholder="e.g. Menofol, 123456789012345678" autocomplete="off" spellcheck="false"></label>
      <label class="chk"><input type="checkbox" id="sb-in-snd"> Sound alerts</label>
      <label class="chk"><input type="checkbox" id="sb-in-ntf"> System notifications when Discord is not in focus</label>
      <div class="sb-sbtns">
        <button class="sb-btn pri" id="sb-save">Save</button>
        <button class="sb-btn" id="sb-dbg">Copy debug</button>
        <button class="sb-btn red" id="sb-rst">Reset saved data</button></div>
      <div id="sb-msg"></div>
      <textarea id="sb-ta" readonly></textarea>
    </div>
    <div id="sb-stats">
      <div class="sb-tile"><small>❄️ Snowballs</small><b id="ps">—</b><div class="sb-mini"><i id="psb"></i></div></div>
      <div class="sb-tile"><small>🪙 Coins</small><b id="pc" style="color:#f0b232">—</b></div>
      <div class="sb-tile"><small>🎯 Accuracy</small><b id="pa" style="color:#3ddc84">—</b></div>
      <div class="sb-tile"><small>🍀 Hit chance</small><b id="ph" style="color:#00a8fc">—</b></div></div>
    <div id="sb-cd">
      <div class="sb-cd ready" id="cd-t"><span id="cdl-t">🎯 /throw ready</span><div class="sb-bar"><i id="cdb-t"></i></div></div>
      <div class="sb-cd ready" id="cd-c"><span id="cdl-c">🧺 /collect ready</span><div class="sb-bar"><i id="cdb-c"></i></div></div></div>
    <div id="sb-ses">
      <div class="sb-chip"><small>🔥 Streak</small><b id="s-st">0</b></div>
      <div class="sb-chip"><small>📈 Session</small><b id="s-se">0✓ 0✗</b></div>
      <div class="sb-chip"><small>🏆 Ranks</small><b id="s-rk">—</b></div>
      <div class="sb-chip click" id="s-nmc" title="Click to copy nickname"><small>😈 Nemesis</small><b id="s-nm">—</b></div>
      <canvas id="sb-sp" width="380" height="26"></canvas></div>
    <div id="sb-list"><div id="sb-wait" style="color:#949ba4;text-align:center;padding:15px">Waiting for bot replies...</div></div>`;
  document.body.appendChild(box);

  const $ = id => document.getElementById(id);
  const list = $("sb-list");

  // ───────────── snowfall ─────────────
  const cv = $("sb-cv"), cx = cv.getContext("2d");
  cv.width = 400; cv.height = 44;
  const flakes = Array.from({ length: 24 }, () => ({
    x: Math.random() * 400, y: Math.random() * 44, r: Math.random() * 1.7 + .5, v: Math.random() * .35 + .12, d: Math.random() * 6 }));
  let raf = 0;
  const tick = t => {
    cx.clearRect(0, 0, 400, 44);
    cx.fillStyle = "rgba(255,255,255,.75)";
    for (const f of flakes) {
      f.y += f.v; f.x += Math.sin(t / 1000 + f.d) * .25;
      if (f.y > 46) { f.y = -2; f.x = Math.random() * 400; }
      cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill();
    }
    raf = requestAnimationFrame(tick);
  };
  if (!reduce) raf = requestAnimationFrame(tick);

  // ───────────── dragging ─────────────
  let drag = null;
  const onMove = e => {
    if (!drag) return;
    box.style.left = e.clientX - drag.x + "px";
    box.style.top = e.clientY - drag.y + "px";
    box.style.right = "auto";
  };
  let posSaved = saved.pos || null;
  const onUp = () => {
    if (drag) { posSaved = { l: box.offsetLeft, t: box.offsetTop }; persist(); }
    drag = null;
  };
  $("sb-head").addEventListener("mousedown", e => {
    if (!e.target.closest("button")) drag = { x: e.clientX - box.offsetLeft, y: e.clientY - box.offsetTop };
  });
  document.addEventListener("mousemove", onMove);
  document.addEventListener("mouseup", onUp);

  // ───────────── sound & tab blink ─────────────
  let soundOn = !!saved.sound, notifyOn = !!saved.notify, actx = null;
  if (notifyOn && (typeof Notification === "undefined" || Notification.permission !== "granted")) notifyOn = false;
  const beep = (f = 880) => {
    if (!soundOn) return;
    try {
      actx ??= new AudioContext(); actx.resume?.();
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(.15, actx.currentTime + .02);
      g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + .25);
      o.connect(g).connect(actx.destination);
      o.start(); o.stop(actx.currentTime + .26);
    } catch {}
  };

  let blinkT = 0, savedTitle = "";
  const startBlink = msg => {
    if (!document.hidden || blinkT) return;
    savedTitle = document.title;
    let on = 0;
    blinkT = setInterval(() => { document.title = (on ^= 1) ? msg : savedTitle; }, 800);
  };
  const stopBlink = () => {
    if (!blinkT) return;
    clearInterval(blinkT); blinkT = 0; document.title = savedTitle;
  };
  const onVis = () => { if (!document.hidden) stopBlink(); };
  document.addEventListener("visibilitychange", onVis);

  // system notification, only when the Discord window is hidden or not focused
  const away = () => document.hidden || !document.hasFocus();
  const notify = (title, body, tag) => {
    if (!notifyOn || !away()) return;
    try { if (Notification.permission === "granted") new Notification(title, { body, tag, silent: true }); } catch {}
  };

  // ───────────── state ─────────────
  const S = { snow: "—", cur: null, max: null, coins: null, acc: "—", hit: "—" };
  const SS = { h: 0, m: 0, streak: 0, best: 0, ms: 0, earn: 0, hist: [] };
  const T0 = Date.now();
  const RANKS = {}, LB_PREV = {}, NEXT = {}, HITBY = {};
  const pending = [], PEND_TTL = 20000;   // commands waiting for the bot
  const SHOP = {};                         // last seen shop data: {item: {ic, lv, now, next, cost}}

  // restore what was saved last time
  if (saved.S) for (const k of ["snow", "cur", "max", "coins", "acc", "hit"]) if (saved.S[k] !== undefined) S[k] = saved.S[k];
  SS.best = +saved.best || 0;
  Object.assign(HITBY, saved.hitby || {}); Object.assign(RANKS, saved.ranks || {}); Object.assign(LB_PREV, saved.lbprev || {});
  for (const [k, v] of Object.entries(saved.shop || {})) { SHOP[k] = v; NEXT[k] = v.cost == null ? Infinity : v.cost; }

  let noSave = false, saveT = 0;
  const doSave = () => {
    if (noSave) return;
    store.set({ v: 1, targets: CFG.targets, sound: soundOn, notify: notifyOn, min: box.classList.contains("min"), pos: posSaved,
      best: SS.best, hitby: HITBY, ranks: RANKS, lbprev: LB_PREV, cd: CFG.collectCd,
      S: { snow: S.snow, cur: S.cur, max: S.max, coins: S.coins, acc: S.acc, hit: S.hit }, shop: SHOP });
  };
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(doSave, 400); };

  // shop advisor: how long until the cheapest upgrade is affordable (based on this session's coin rate)
  const etaTxt = need => {
    if (SS.h + SS.m < 3 || !(SS.earn > 0) || !(need > 0) || !SS.t1) return "";
    const rate = SS.earn / Math.max((Date.now() - SS.t1) / 60000, 0.05);
    return fmtDur(need / rate);
  };
  const goalText = () => {
    const items = Object.entries(SHOP).filter(([, v]) => v.cost != null).sort((a, b) => a[1].cost - b[1].cost);
    if (!items.length) return "";
    if (S.coins === null) return `Cheapest upgrade: ${items[0][1].ic} ${items[0][0]} · ${items[0][1].cost} 🪙`;
    const can = items.filter(([, v]) => S.coins >= v.cost);
    if (can.length) return "Can afford now: " + can.map(([k, v]) => `${v.ic} ${k} (${v.cost})`).join(", ");
    const [k, v] = items[0], need = v.cost - S.coins, eta = etaTxt(need);
    return `Next goal: ${v.ic} ${k} · ${v.cost} 🪙, need ${need} more${eta ? ` (~${eta})` : ""}`;
  };

  // debug log of recent bot messages (for bug reports)
  const DBG = [];
  const dbgPush = (id, raw) => {
    const last = DBG[DBG.length - 1];
    if (last && last.id === id && last.raw === raw) return last;
    const r = { id, t: new Date().toISOString(), kind: "?", raw: raw.slice(0, 1200) };
    DBG.push(r); if (DBG.length > 15) DBG.shift();
    return r;
  };
  const redact = str => CFG.targets.reduce((a, t) => a.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "<me>"), str);
  const debugText = () => [
    `Snowball Tracker v${VERSION}`, `UA: ${navigator.userAgent}`, `Language: ${navigator.language}`,
    `Cards: ${count}, names configured: ${CFG.targets.length}`, "",
    ...DBG.map((r, i) => `--- #${i + 1} [${r.kind}] ${r.t}\n${redact(r.raw)}`)
  ].join("\n");
  let throwEnd = 0, throwTot = 1, collectEnd = 0, collectTot = 1, count = 0;
  let shownCoins = null, coinRaf = 0;

  const setThrow = s => { throwTot = Math.max(s * 1000, 1); throwEnd = Date.now() + throwTot; };
  const setCollect = s => { collectTot = Math.max(s * 1000, 1); collectEnd = Date.now() + collectTot; };

  const popText = (txt, color) => {
    if (reduce) return;
    const p = document.createElement("span");
    p.className = "sb-pop"; p.style.color = color; p.textContent = txt;
    $("pc").parentElement.appendChild(p);
    p.addEventListener("animationend", () => p.remove());
  };

  const tweenCoins = to => {
    cancelAnimationFrame(coinRaf);
    if (shownCoins === null || reduce) { shownCoins = to; $("pc").textContent = to; return; }
    const from = shownCoins, t0 = performance.now(), dur = 600;
    const step = now => {
      const k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      shownCoins = Math.round(from + (to - from) * e);
      $("pc").textContent = shownCoins;
      if (k < 1) coinRaf = requestAnimationFrame(step);
    };
    coinRaf = requestAnimationFrame(step);
  };

  const sp = $("sb-sp"), spx = sp.getContext("2d");
  const drawSpark = () => {
    spx.clearRect(0, 0, 380, 26);
    const w = 380 / 20;
    SS.hist.forEach((v, i) => {
      spx.fillStyle = v ? "#3ddc84" : "#5c6068";
      const h = v ? 22 : 9;
      spx.fillRect(i * w + 2, 26 - h, w - 4, h);
    });
  };

  const topNemesis = () => Object.entries(HITBY).sort((a, b) => b[1] - a[1])[0];

  const render = () => {
    $("ps").textContent = S.snow;
    $("psb").style.setProperty("--p", S.cur != null && S.max ? Math.min(S.cur / S.max, 1) : 0);
    if (S.coins === null) $("pc").textContent = "—"; else tweenCoins(S.coins);
    $("pa").textContent = S.acc;
    $("ph").textContent = S.hit;

    const st = $("s-st");
    st.textContent = SS.streak + (SS.best ? ` (best ${SS.best})` : "");
    st.classList.toggle("hot", SS.streak >= 3);

    const tot = SS.h + SS.m, mins = Math.max((Date.now() - T0) / 60000, 1 / 60);
    $("s-se").textContent = `${SS.h}✓ ${SS.m}✗${tot ? ` · ${Math.round(SS.h / tot * 100)}%` : ""}`;
    $("s-se").title = `Throws/min: ${(tot / mins).toFixed(1)}\nCoins/min: ${(SS.earn / mins).toFixed(1)}`;

    const rk = Object.values(RANKS);
    $("s-rk").textContent = rk.length ? rk.map(r => `${r.icon}#${r.rank}`).join(" ") : "—";
    $("s-rk").title = Object.entries(RANKS).map(([k, r]) => `${k}: #${r.rank} (${fmt(r.value)})`).join("\n");

    const nm = topNemesis();
    $("s-nm").textContent = nm ? `${nm[0]} ×${nm[1]}` : "—";

    const cheapest = Math.min(...Object.values(NEXT));
    $("pc").parentElement.classList.toggle("can", S.coins !== null && isFinite(cheapest) && S.coins >= cheapest);
    $("pc").parentElement.title = goalText();
    drawSpark();
    persist();
  };
  const addCoins = n => {
    if (S.coins !== null) { S.coins += n; popText("+" + n + " 🪙", n >= 10 ? "#3ddc84" : "#f0b232"); }
    SS.earn += n; SS.t1 ||= Date.now();
  };
  const setSnow = (cur, max) => {
    S.cur = +cur; if (max) S.max = +max;
    S.snow = `${S.cur}/${S.max ?? "?"}`;
  };
  const pushHist = v => { SS.hist.push(v); if (SS.hist.length > 20) SS.hist.shift(); };

  const prev = { t: true, c: true };
  const upd = (k, end, tot, label, icon) => {
    const left = end - Date.now(), ready = left <= 0, el = $("cd-" + k);
    el.classList.toggle("ready", ready);
    $("cdl-" + k).textContent = ready ? `${icon} ${label} ready` : `⏳ ${label} ${Math.ceil(left / 1000)}s`;
    $("cdb-" + k).style.transform = `scaleX(${ready ? 1 : 1 - left / tot})`;
    if (ready && prev[k] === false) {
      el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse");
      beep(k === "t" ? 760 : 980);
      startBlink(k === "t" ? "🎯 /throw is ready!" : "🧺 /collect is ready!");
      notify(k === "t" ? "🎯 /throw is ready" : "🧺 /collect is ready", "Snowball Tracker", "sb-" + k);
    }
    prev[k] = ready;
  };
  const timer = setInterval(() => {
    upd("t", throwEnd, throwTot, "/throw", "🎯");
    upd("c", collectEnd, collectTot, "/collect", "🧺");
    const now = Date.now();
    for (let i = pending.length - 1; i >= 0; i--) {
      const p = pending[i], d = cards.get(p.id);
      if (!d) { pending.splice(i, 1); continue; }
      const age = now - p.t, el = d.querySelector(".el");
      if (el) el.textContent = (age / 1000).toFixed(1) + "s";
      if (age > PEND_TTL) {
        pending.splice(i, 1);
        drawCard(p.id, "#949ba4", "⚠️ No response",
          `<div style="color:#949ba4">The bot did not answer within ${PEND_TTL / 1000}s</div>`);
      }
    }
  }, 100);

  // ───────────── cards ─────────────
  const cards = new Map(), done = new Set();
  const drawCard = (id, color, title, body, cls = "") => {
    let d = cards.get(id);
    const fresh = !d;
    if (fresh) {
      d = document.createElement("div");
      d.dataset.t = new Date().toLocaleTimeString();
      d.dataset.s = Date.now();
      cards.set(id, d);
      list.appendChild(d);
      const n = $("sb-n"); n.textContent = ++count;
      n.classList.add("bump"); setTimeout(() => n.classList.remove("bump"), 200);
      while (list.children.length > CFG.maxCards) list.firstChild.remove();
    }
    const pend = cls.includes("sb-pend"), wasPend = d.classList.contains("sb-pend");
    d.className = "sb-card " + cls;
    if (!fresh && !pend) { void d.offsetWidth; d.classList.add("morph"); }
    d.style.setProperty("--c", color);
    const secs = ((Date.now() - d.dataset.s) / 1000).toFixed(1) + "s";
    const tm = pend ? ` · <span class="el">${secs}</span>` : wasPend ? ` · ${secs}` : "";
    d.innerHTML = `<div class="h"><b>${title}</b><span>${d.dataset.t}${tm}</span></div><div class="b">${body}</div>`;
    list.scrollTo({ top: list.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  };

  // pending card -> result card, updated in place (Sending… -> thinking -> result)
  const rekey = (p, id) => {
    const d = cards.get(p.id);
    if (d) { cards.delete(p.id); cards.set(id, d); }
    p.id = id;
  };
  const claim = (id, final) => {
    let p = pending.find(x => x.id === id);
    if (!p && !cards.has(id)) {
      p = pending.find(x => final || x.stage === "sending");
      if (p) rekey(p, id);
    }
    if (!p) return;
    if (final) pending.splice(pending.indexOf(p), 1); else p.stage = "thinking";
  };
  const showPending = (id, label, sub) => {
    const d = cards.get(id);
    if (d && d.dataset.st === label) return;
    drawCard(id, "#5865f2", label,
      `<span class="sb-spin"></span><div style="flex:1"><div>${esc(sub)}</div><div class="sb-track"><i></i></div></div>`, "sb-pend");
    cards.get(id).dataset.st = label;
  };
  const shake = () => {
    box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    setTimeout(() => box.classList.remove("shake"), 500);
  };

  const SHOP_ITEMS = [["🎒", "Bigger Pockets"], ["🪣", "Snow Shovel"], ["🎯", "Aim Training"], ["🧤", "Warm Mittens"]];

  // ───────────── leaderboard ─────────────
  // row format: @nick · 23447 hits   (position = order of appearance)
  const ROW_RE = /(@[^@·•|]+?)\s*[·•|]\s*(\d[\d.,\u00a0]*)\s*([A-Za-z]+)?/g;
  const ME_RE = /Your rank:?\s*#?\s*(\d+)(?:\s*\(\s*([\d.,\s\u00a0]+)?\s*([^)]*)\))?/i;
  const num = s => +String(s).replace(/\D/g, "");
  const lbIcon = k => /coin|rich|wealth/i.test(k) ? "🪙" : /pelt|hit by|target/i.test(k) ? "💥" : "🎯";

  const parseLB = (clean, dom) => {
    const flat = (dom || clean.join(" ")).replace(/\uFE0F/g, "").replace(/\s+/g, " ");
    const title = clean.find(l => /\btop\b|leader|most/i.test(l) && !/@/.test(l)) || "";
    const rows = [];
    for (const m of flat.matchAll(ROW_RE))
      rows.push({ pos: rows.length + 1, name: m[1].trim(), val: num(m[2]), unit: (m[3] || "").trim() });
    if (rows.length < 3) {
      if (title) console.log("[sb] leaderboard not parsed, raw text:", JSON.stringify(flat));
      return null;
    }
    let me = null;
    const mm = flat.match(ME_RE);
    if (mm) me = { rank: +mm[1], val: mm[2] ? num(mm[2]) : null, unit: (mm[3] || "").trim() };
    return { title, rows, me };
  };

  const drawLB = (id, lb) => {
    const key = (lb.title || lb.rows[0].unit || "lb").toLowerCase();
    const icon = lbIcon(key + " " + lb.rows[0].unit);
    const max = Math.max(...lb.rows.map(r => r.val), 1);
    const rowsHtml = lb.rows.map((r, i) => {
      const mine = isMine(r.name);
      const medal = ["🥇", "🥈", "🥉"][r.pos - 1] || r.pos + ".";
      return `<div class="sb-lr ${r.pos <= 3 ? "g" + r.pos : ""} ${mine ? "me" : ""}" style="--i:${i};--p:${r.val / max}">
        <i class="f"></i><span class="p">${medal}</span><span class="nm">${esc(r.name)}</span>
        <span class="v">${fmt(r.val)} <small style="color:#949ba4;font-weight:400">${esc(r.unit)}</small></span></div>`;
    }).join("");

    let meHtml = "", gapHtml = "";
    const inTop = lb.rows.find(r => isMine(r.name));
    const myRank = inTop ? inTop.pos : lb.me?.rank;
    const myVal = inTop ? inTop.val : lb.me?.val;
    const unit = lb.me?.unit || lb.rows[0].unit;
    if (myRank) {
      const was = LB_PREV[key];
      let d = "";
      if (was != null) {
        const diff = was - myRank;
        d = diff > 0 ? `<span class="sb-d up">▲ ${diff}</span>` : diff < 0 ? `<span class="sb-d dn">▼ ${-diff}</span>` : `<span class="sb-d eq">＝</span>`;
        if (diff > 0) beep(900);
      }
      LB_PREV[key] = myRank;
      RANKS[key] = { icon, rank: myRank, value: myVal ?? 0 };
      meHtml = `<div class="sb-me"><span>Your rank</span><span><b>#${myRank}</b>${d}
        ${myVal != null ? `<small style="color:#b5bac1"> · ${fmt(myVal)} ${esc(unit)}</small>` : ""}</span></div>`;
      if (myVal != null && !inTop) {
        const last = lb.rows[lb.rows.length - 1], first = lb.rows[0];
        let fc = "";
        if (icon === "🎯" && SS.h >= 5) {
          const mins = Math.max((Date.now() - T0) / 60000, 1 / 60), rate = SS.h / mins;
          if (rate > 0) fc = `<span title="Estimate, ignores competitors' growth">⏱ to top-${last.pos} ≈ <b>${fmtDur((last.val - myVal) / rate)}</b></span>`;
        }
        gapHtml = `<div class="sb-gap"><span>To top-${last.pos}: <b>${fmt(last.val - myVal)}</b></span>
          <span>To #1: <b>${fmt(first.val - myVal)}</b></span>${fc}</div>`;
      }
    }
    render();
    drawCard(id, "#f0b232", `${icon} ${esc(lb.title || "Leaderboard")}`,
      `<div class="sb-lb">${rowsHtml}</div>${meHtml}${gapHtml}`);
  };

  // ───────────── upgrade purchase ─────────────
  const parseUpgrade = (raw, clean, text) => {
    if (!/upgrad|purchas|bought|level|leveled|improved/i.test(text)) return null;
    const item = SHOP_ITEMS.find(([, k]) => has(text, k));
    if (!item) return null;
    const [ic, k] = item;
    const lv = text.match(/Lv\.?\s*(\d+)\s*\/\s*(\d+)/i) || text.match(/level\s*(\d+)\s*\/\s*(\d+)/i);
    const spent = text.match(/(?:for|cost|spent|-)\s*(\d+)\s*(?:🪙|coins?)/i);
    const left = text.match(/(\d+)\s*(?:🪙\s*)?(?:coins?\s*)?(?:left|remaining)/i) || text.match(/You have (\d+)/i);
    const now = text.match(/Now:\s*([^•\n]+?)(?=\s*(?:Next:|$))/i);
    return { ic, k, lv: lv ? [+lv[1], +lv[2]] : null, spent: spent ? +spent[1] : null, left: left ? +left[1] : null, now: now ? now[1].trim() : "" };
  };

  // ───────────── message parsing ─────────────
  const processMessage = m => {
    if (done.has(m.id)) return;
    const raw = m.innerText || "";
    if (!raw.trim()) return;
    const sendingPh = /sending command|отправка команды/i.test(raw);
    const pid = parseId(m.id);
    if (!sendingPh && pid && pid.ch in BASE && pid.n <= BASE[pid.ch]) return;   // history: already there before we started

    // Discord's local "Sending command…" placeholder (always your own command)
    if (sendingPh) {
      if (!cards.has(m.id)) {
        const cmd = (raw.match(/\/([a-z]+)/i) || [])[1];
        $("sb-wait")?.remove();
        pending.push({ id: m.id, t: Date.now(), stage: "sending" });
        showPending(m.id, `⏳ Sending${cmd ? " /" + cmd : " command"}…`, "Waiting for Discord");
      }
      return;
    }
    if (!(raw.includes("Snowball Bot") || raw.includes("APP")) || !isMine(raw)) return;
    $("sb-wait")?.remove();
    const rec = dbgPush(m.id, raw);

    if (has(raw, "is thinking") || raw.includes("думает")) {
      rec.kind = "thinking";
      claim(m.id, false);
      if (!pending.some(p => p.id === m.id)) pending.push({ id: m.id, t: Date.now(), stage: "thinking" });
      showPending(m.id, "💭 Snowball Bot is thinking", "Waiting for bot reply");
      return;
    }
    done.add(m.id);

    const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const SKIP = ["APP", "БОТ", "used", "throw", "collect", "stats", "upgrade", "leaderboard"];
    const clean = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (l === "Server Tag") { i++; continue; }
      if (SKIP.includes(l) || l.includes("used /") || l.startsWith("Snowball Bot") ||
          l.includes("Only you can see") || l.includes("Dismiss message") ||
          /^(Today|Yesterday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|—|\d{1,2}:\d{2})/i.test(l)) continue;
      clean.push(l);
    }
    const text = clean.join(" ");
    // who ran the command? (name sits a few lines above "used /cmd")
    const hi = lines.findIndex(l => l === "used" || l.includes("used /"));
    const viaCmd = hi !== -1 || lines.some(l => ["throw", "collect", "stats", "upgrade", "leaderboard"].includes(l));
    const cmdMine = hi === -1 || isMine(lines.slice(Math.max(0, hi - 4), hi + 1).join(" "));
    const usedThrow = cmdMine && (raw.includes("used /throw") || lines.includes("throw"));
    const usedCollect = cmdMine && (raw.includes("used /collect") || lines.includes("collect"));

    // a result of one of YOUR commands takes over the pending card
    if (viaCmd && cmdMine) claim(m.id, true);

    const isStats = clean.some(l => /Snowball Stats/i.test(l));
    const isShop = raw.includes("Upgrade Shop");
    const isCollect = raw.includes("scooped up");
    const lb = !isStats && !isShop ? parseLB(clean, textOf(m)) : null;
    const isHit = /\bhit\b/i.test(text);
    const isMiss = /\bmiss(ed)?\b/i.test(text);

    if (usedThrow) setThrow(CFG.throwCd);
    if (isCollect || usedCollect) setCollect(CFG.collectCd);
    const wait = raw.match(/(\d+)\s*second/i);
    if (wait && !isShop && !isStats && !lb) has(raw, "collect") ? setCollect(+wait[1]) : setThrow(+wait[1]);

    const val = k => { const i = clean.indexOf(k); return i !== -1 && clean[i + 1] ? clean[i + 1] : "—"; };

    // ── /stats ──
    if (isStats) {
      rec.kind = "stats";
      const sn = val("Snowballs").match(/(\d+)\s*\/\s*(\d+)/);
      if (sn) setSnow(sn[1], sn[2]); else S.snow = val("Snowballs");
      S.coins = parseInt(val("Coins")) || S.coins;
      S.acc = val("Accuracy");
      S.hit = val("Hit chance");
      const cd = parseInt(val("Collect cooldown"));
      if (cd > 0) CFG.collectCd = cd;
      render();
      const hits = parseInt(val("Hits")) || 0, misses = parseInt(val("Misses")) || 0;
      const chip = (l, v) => `<div class="sb-chip"><small>${l}</small><b>${esc(v)}</b></div>`;
      const ups = clean.map(l => l.match(/^(\S+)\s+(.+?):\s*Lv\s*(\d+)\s*\/\s*(\d+)/)).filter(Boolean)
        .map(([, ic, name, lv, mx]) => `<div><span>${esc(ic)} ${esc(name)}</span>
          <span class="t"><i style="--p:${+lv / +mx}"></i></span><span>${lv}/${mx}</span></div>`).join("");
      drawCard(m.id, "#5865f2", "📊 Stats",
        `<div class="sb-chips">
          ${chip("Hits", hits)}${chip("Misses", misses)}${chip("Throws", hits + misses)}
          ${chip("Collected", val("Snowballs collected"))}${chip("Times hit", val("Times hit"))}${chip("Collect CD", val("Collect cooldown"))}
        </div>${ups ? `<div class="sb-up">${ups}</div>` : ""}`);
      return;
    }

    // ── shop ──
    if (isShop) {
      rec.kind = "shop";
      const cm = raw.match(/You have (\d+) coins/i);
      if (cm) S.coins = +cm[1];
      const rows = SHOP_ITEMS.map(([ic, k]) => {
        const i = clean.findIndex(l => l.includes(k));
        if (i === -1) return "";
        const lv = (clean[i].match(/\(Lv [^)]+\)/) || [""])[0];
        const now = (clean[i + 2] || "").replace("Now: ", "");
        const next = (clean[i + 3] || "").replace("Next: ", "");
        const price = next.match(/for (\d+)/);
        const cost = price ? +price[1] : Infinity;
        NEXT[k] = cost;
        SHOP[k] = { ic, lv, now, next, cost: isFinite(cost) ? cost : null };
        const ok = S.coins !== null && S.coins >= cost;
        if (k === "Warm Mittens") { const x = now.match(/(\d+)s/); if (x) CFG.collectCd = +x[1]; }
        if (k === "Aim Training") { const x = now.match(/(\d+%)/); if (x) S.hit = x[1]; }
        const gain = price ? next.replace(/\s*for \d+.*$/i, "") : "";
        const eta = !ok && price && S.coins !== null ? etaTxt(cost - S.coins) : "";
        return `<div class="sb-row"><div><b>${ic} ${esc(k)}</b> <small style="color:#949ba4">${esc(lv)}</small><br>
          <small style="color:#b5bac1">${esc(now)}${gain ? " → " + esc(gain) : ""}</small>${eta ? `<br><small style="color:#949ba4">⏱ ~${eta}</small>` : ""}</div>
          <span class="sb-price ${ok ? "ok" : "no"}">${price ? cost + " 🪙" : "MAX"}</span></div>`;
      }).join("");
      render();
      const goal = goalText();
      drawCard(m.id, "#a855f7", "🛒 Shop", rows + (goal ? `<div class="sb-goal">💡 ${esc(goal)}</div>` : ""));
      return;
    }

    // ── leaderboard ──
    if (lb) { rec.kind = "leaderboard"; drawLB(m.id, lb); return; }

    // ── upgrade purchase ──
    const up = parseUpgrade(raw, clean, text);
    if (up) {
      rec.kind = "upgrade";
      if (up.left != null) S.coins = up.left;
      else if (up.spent != null && S.coins !== null) S.coins -= up.spent;
      delete NEXT[up.k]; delete SHOP[up.k];
      if (up.k === "Warm Mittens") { const x = up.now.match(/(\d+)s/); if (x) CFG.collectCd = +x[1]; }
      if (up.k === "Aim Training") { const x = up.now.match(/(\d+%)/); if (x) S.hit = x[1]; }
      const bars = up.lv ? `<div class="sb-lv">${Array.from({ length: up.lv[1] }, (_, i) =>
        `<i class="${i < up.lv[0] - 1 ? "on" : i === up.lv[0] - 1 ? "new" : ""}"></i>`).join("")}</div>` : "";
      render();
      drawCard(m.id, "#3ddc84", "✅ Upgrade purchased",
        `<div class="sb-buy"><span class="ic">${up.ic}</span><div style="flex:1">
          <b>${esc(up.k)}</b>${up.lv ? ` <small style="color:#b5bac1">Lv ${up.lv[0]}/${up.lv[1]}</small>` : ""}
          ${up.now ? `<br><small style="color:#b5bac1">${esc(up.now)}</small>` : ""}
          ${up.spent != null ? `<br><small style="color:#f0b232">−${up.spent} 🪙</small>` : ""}
          ${S.coins !== null ? `<small style="color:#949ba4"> · ${S.coins} left 🪙</small>` : ""}
          ${bars}</div></div>`);
      popText(up.spent != null ? "−" + up.spent + " 🪙" : "✅", "#da373c");
      return;
    }

    // ── collect ──
    if (isCollect) {
      rec.kind = "collect";
      const sm = raw.match(/now have (\d+)\/(\d+)/i);
      if (sm) setSnow(sm[1], sm[2]);
      render();
      drawCard(m.id, "#00a8fc", "🧺 Snowballs collected", `<div>Snowballs restocked! Stock: <b>${esc(S.snow)}</b></div>`);
      return;
    }

    // ── throw / hit / info ──
    const lm = raw.match(/(\d+)\s*snowballs?\s*left/i);
    const left = lm ? lm[1] : "?";
    if (lm) setSnow(left, S.max);
    const mine = usedThrow || (!!lm && cmdMine);

    if (mine && isHit) {
      rec.kind = "hit";
      addCoins(10);
      SS.h++; SS.streak++; SS.ms = 0; SS.best = Math.max(SS.best, SS.streak);
      pushHist(1); render();
      drawCard(m.id, "#23a55a", "🎯 Hit!",
        `<div>Reward: <b style="color:#3ddc84">+10 🪙</b> • Left: <b>${esc(left)}</b>${SS.streak >= 3 ? ` • 🔥 streak ${SS.streak}` : ""}</div>`);
    } else if (mine && isMiss) {
      rec.kind = "miss";
      addCoins(3);
      SS.m++; SS.streak = 0; SS.ms++;
      pushHist(0);
      if (SS.ms === 5) beep(240);
      render();
      drawCard(m.id, "#949ba4", "💨 Miss",
        `<div>Reward: <b style="color:#f0b232">+3 🪙</b> • Left: <b>${esc(left)}</b>${SS.ms >= 3 ? ` • 🥶 ${SS.ms} misses in a row` : ""}</div>`);
    } else {
      const c = [...clean];
      if (c.length > 1 && isMine(c[0]) && !c[0].startsWith("@")) c.shift();
      const gotHit = !mine && isHit;
      rec.kind = gotHit ? "hit-by-other" : "info (not recognised)";
      let extra = "";
      if (gotHit) {
        shake(); beep(300);
        const who = (text.match(/@[^\s·•,!.]+/g) || []).find(x => !isMine(x));
        notify("💥 You got hit!", who || "", "sb-hit");
        if (who) {
          HITBY[who] = (HITBY[who] || 0) + 1;
          extra = `<div style="margin-top:3px;color:#ff8a8d">😈 ${esc(who)} <small>(total ×${HITBY[who]})</small></div>`;
        }
      }
      render();
      drawCard(m.id, gotHit ? "#da373c" : "#f0b232", gotHit ? "💥 You got hit!" : "ℹ️ Info",
        `<div>${esc(c.join(" • "))}</div>${extra}`);
    }
  };

  // ───────────── observer ─────────────
  // Messages that were already in a channel when we first saw it are history: never counted.
  // Discord message ids grow with time, so "newer than the newest one we saw first" works without clocks.
  const BASE = {};
  const parseId = id => { const m = /^(chat-messages-.+)-(\d+)$/.exec(id); return m ? { ch: m[1], n: BigInt(m[2]) } : null; };
  const ensureBase = lis => {
    const fresh = {};
    lis.forEach(li => {
      const p = parseId(li.id);
      if (!p || p.ch in BASE) return;
      if (!(p.ch in fresh) || p.n > fresh[p.ch]) fresh[p.ch] = p.n;
    });
    Object.assign(BASE, fresh);
  };
  const rebase = () => { for (const k in BASE) delete BASE[k]; ensureBase(document.querySelectorAll('li[id^="chat-messages-"]')); };

  let queued = false;
  const scan = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const lis = document.querySelectorAll('li[id^="chat-messages-"]');
      ensureBase(lis);
      lis.forEach(processMessage);
    });
  };
  const obs = new MutationObserver(scan);
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  scan();

  // ───────────── buttons / cleanup ─────────────
  const onHide = () => doSave();
  window.addEventListener("pagehide", onHide);
  let rstArm = 0;
  const cleanup = () => {
    doSave(); clearTimeout(saveT); clearTimeout(rstArm);
    window.removeEventListener("pagehide", onHide);
    obs.disconnect();
    clearInterval(timer);
    stopBlink();
    cancelAnimationFrame(raf);
    cancelAnimationFrame(coinRaf);
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
    document.removeEventListener("visibilitychange", onVis);
    try { actx?.close(); } catch {}
    box.remove();
    style.remove();
    try { ifr?.remove(); } catch {}
  };
  window._sb = { cleanup };
  $("sb-x").onclick = cleanup;
  $("sb-min").onclick = () => {
    box.classList.toggle("min");
    $("sb-min").textContent = box.classList.contains("min") ? "▢" : "—";
    persist();
  };
  const setSound = v => {
    soundOn = v;
    $("sb-snd").textContent = v ? "🔔" : "🔕";
    $("sb-snd").classList.toggle("on", v);
    $("sb-in-snd").checked = v;
    persist();
  };
  $("sb-snd").onclick = () => { setSound(!soundOn); beep(660); };
  $("sb-clr").onclick = () => { pending.length = 0; count = 0; $("sb-n").textContent = 0; list.innerHTML = ""; cards.clear(); };
  $("s-nmc").onclick = () => {
    const nm = topNemesis();
    if (!nm) return;
    try {
      navigator.clipboard.writeText(nm[0]);
      const b = $("s-nm"), old = b.textContent;
      b.textContent = "Copied!";
      setTimeout(() => { b.textContent = old; }, 1200);
    } catch {}
  };

  // ───────────── settings panel ─────────────
  const setMsg = t => { $("sb-msg").textContent = t || ""; };
  const openSet = open => {
    $("sb-set").classList.toggle("open", open);
    if (open) {
      $("sb-in-t").value = CFG.targets.join(", ");
      $("sb-in-snd").checked = soundOn;
      $("sb-in-ntf").checked = notifyOn;
      $("sb-ta").classList.remove("open");
    }
  };
  const blockedNtf = () => { notifyOn = false; $("sb-in-ntf").checked = false; setMsg("Notifications are blocked in your browser settings."); };
  const setNotify = v => {
    notifyOn = v;
    if (v) {
      if (typeof Notification === "undefined" || Notification.permission === "denied") blockedNtf();
      else if (Notification.permission === "default")
        Notification.requestPermission().then(p => { if (p !== "granted") blockedNtf(); persist(); });
    }
    persist();
  };
  $("sb-cfg").onclick = () => { setMsg(""); openSet(!$("sb-set").classList.contains("open")); };
  $("sb-save").onclick = () => {
    const names = cleanNames($("sb-in-t").value.split(/[,\n]/));
    if (!names.length) { setMsg("Enter at least one name or ID (2+ characters)."); return; }
    const changed = names.join("|") !== CFG.targets.join("|");
    CFG.targets = names;
    setSound($("sb-in-snd").checked);
    const wantNtf = $("sb-in-ntf").checked;
    setNotify(wantNtf);
    if (changed) rebase();
    render(); persist();
    if (wantNtf && !notifyOn) return;   // blocked: keep the panel open so the message stays visible
    openSet(false);
  };
  $("sb-dbg").onclick = async () => {
    const t = debugText();
    try {
      await navigator.clipboard.writeText(t);
      setMsg("Debug info copied. Your names are replaced with <me>, other players' names are kept. Review it before posting.");
    } catch {
      const ta = $("sb-ta"); ta.value = t; ta.classList.add("open"); ta.select();
      setMsg("Clipboard is not available. Select the text below and copy it (Ctrl+C).");
    }
  };
  $("sb-rst").onclick = () => {
    if (!rstArm) {
      $("sb-rst").textContent = "Click again to confirm";
      rstArm = setTimeout(() => { rstArm = 0; $("sb-rst").textContent = "Reset saved data"; }, 3000);
      return;
    }
    clearTimeout(rstArm); rstArm = 0; $("sb-rst").textContent = "Reset saved data";
    noSave = true; clearTimeout(saveT); store.del();
    setMsg("Saved data removed. Reload the page to start fresh.");
  };

  // restore position / minimized / sound, and ask for names on the first run
  if (posSaved) {
    box.style.left = Math.max(0, Math.min(posSaved.l, innerWidth - 120)) + "px";
    box.style.top = Math.max(0, Math.min(posSaved.t, innerHeight - 60)) + "px";
    box.style.right = "auto";
  }
  if (saved.min) { box.classList.add("min"); $("sb-min").textContent = "▢"; }
  $("sb-snd").textContent = soundOn ? "🔔" : "🔕";
  $("sb-snd").classList.toggle("on", soundOn);
  if (!CFG.targets.length) { openSet(true); setMsg("Welcome! Enter your Discord username, display name or user ID to start."); }
  render();
})();
