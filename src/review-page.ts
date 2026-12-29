/**
 * The review page's CSS and browser script, kept as strings so `brand/review.html` stays one
 * file. Both use `String.raw`: don't put a backtick or `${` in either.
 * Colours follow DESIGN.md: lime-400 accent on dark, lime-700 on light, flat controls.
 */

export const REVIEW_CSS = `
:root{--bg:#0d1117;--bg2:#161b22;--bg3:#1c2330;--fg:#e6edf3;--mut:#8b949e;--bd:#30363d;--acc:#a3e635;--acc-fg:#0a0e16;--accsoft:rgba(163,230,53,.12);--warn-bg:#3d2e00;--warn-fg:#f0b429;--bad:#ff7b72;color-scheme:dark}
:root[data-theme=light]{--bg:#fff;--bg2:#f6f8fa;--bg3:#eaeef2;--fg:#1f2328;--mut:#57606a;--bd:#d0d7de;--acc:#4d7c0f;--acc-fg:#fff;--accsoft:rgba(77,124,15,.10);--warn-bg:#fff3cd;--warn-fg:#7a4b00;--bad:#cf222e;color-scheme:light}
@media (prefers-color-scheme:light){:root:not([data-theme=dark]){--bg:#fff;--bg2:#f6f8fa;--bg3:#eaeef2;--fg:#1f2328;--mut:#57606a;--bd:#d0d7de;--acc:#4d7c0f;--acc-fg:#fff;--accsoft:rgba(77,124,15,.10);--warn-bg:#fff3cd;--warn-fg:#7a4b00;--bad:#cf222e;color-scheme:light}}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:72px}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
code,.mono,.chip,pre,textarea.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:10px 20px;background:var(--bg);border-bottom:1px solid var(--bd)}
.brand{display:flex;align-items:center;gap:10px;font-weight:700}
.brand small{display:block;font-weight:400;color:var(--mut);font-size:12px;font-family:ui-monospace,Menlo,monospace}
.ctl{display:flex;align-items:center;gap:6px;color:var(--mut);font-size:12px}
.ctls{display:flex;gap:16px;margin-left:auto;flex-wrap:wrap}
.seg{display:inline-flex;border:1px solid var(--bd);border-radius:8px;overflow:hidden}
.seg button{background:transparent;border:0;padding:4px 10px;color:var(--mut);font-size:13px}
.seg button[aria-pressed=true]{background:var(--accsoft);color:var(--acc);font-weight:600}
.shell{display:grid;grid-template-columns:230px minmax(0,1fr) 340px;gap:24px;max-width:1700px;margin:0 auto;padding:20px}
.nav{position:sticky;top:76px;align-self:start;max-height:calc(100vh - 96px);overflow:auto;font-size:14px}
.nav .grp-link{margin-top:14px;font-weight:600}
.nav h4{margin:14px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut);font-weight:600}
.nav a{display:flex;gap:8px;align-items:center;padding:3px 8px;border-radius:6px;color:var(--fg);text-decoration:none}
.nav a:hover{background:var(--bg2)}
.nav a.on{background:var(--accsoft);color:var(--acc)}
.nav .cnt{margin-left:auto;color:var(--mut);font-size:12px}
.nav .mk{width:14px;text-align:center;color:var(--mut)}
.nav .mk.good{color:var(--acc)}.nav .mk.change{color:var(--warn-fg)}
.status{margin-top:16px;padding:10px 12px;border:1px solid var(--bd);border-radius:10px;background:var(--bg2);font-size:13px}
.status b{display:block}.status span{color:var(--mut)}
.grp{margin-bottom:36px}
.grp>h2{margin:0 0 12px;font-size:20px;letter-spacing:-.01em}
.dash{border:1px dashed var(--bd);border-radius:12px;padding:18px;color:var(--mut);text-align:center;font-family:ui-monospace,Menlo,monospace;font-size:13px}
.card{border:1px solid var(--bd);border-radius:14px;background:var(--bg2);margin-bottom:18px;overflow:hidden}
.card.good{border-color:var(--acc)}.card.change{border-color:var(--warn-fg)}.card.skip{opacity:.7}
.ch{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:14px 16px 6px}
.ch h3{margin:0;font-size:16px}
.chip{display:inline-block;border:1px solid var(--bd);border-radius:6px;padding:0 7px;font-size:12px;color:var(--mut);background:var(--bg)}
.chip.ok{color:var(--acc);border-color:var(--acc)}
.chip.warn{background:var(--warn-bg);color:var(--warn-fg);border-color:var(--warn-fg)}
.use{padding:0 16px 10px;color:var(--mut);font-size:13px;display:flex;gap:14px;flex-wrap:wrap}
.use a{color:var(--acc);text-decoration:none}.use a:hover{text-decoration:underline}
.panes{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--bd)}
body.s-light .panes,body.s-dark .panes{grid-template-columns:1fr}
body.s-light .pane.dk,body.s-dark .pane.lt{display:none}
.pane{min-width:0;padding:12px;overflow-x:auto}
.pane.lt{background:#fff;color:#57606a}.pane.dk{background:#0d1117;color:#8b949e}
.pl{display:flex;justify-content:space-between;font-size:11px;font-family:ui-monospace,Menlo,monospace;margin-bottom:8px;text-transform:uppercase;letter-spacing:.05em}
.pane img{display:block;max-width:100%;height:auto}
body.sc-1 .pane img.big{max-width:none}
.row{display:flex;align-items:flex-end;gap:18px;flex-wrap:wrap}
.row img{image-rendering:auto}
.px{image-rendering:pixelated!important}
.tab{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:8px 8px 0 0;font-size:13px;background:#e8ebef;color:#1f2328}
.dk .tab{background:#262c36;color:#e6edf3}
.sub{font-size:11px;margin-top:4px;font-family:ui-monospace,Menlo,monospace}
.yt{position:relative}
.yt .safe{position:absolute;border:2px dashed #a3e635;box-sizing:border-box}
.lt .yt .safe{border-color:#4d7c0f}
.rv{padding:12px 16px 16px;display:flex;flex-direction:column;gap:10px}
.vd{display:flex;gap:8px;flex-wrap:wrap}
.vd button{background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:6px 14px;font-weight:600}
.vd button[aria-pressed=true].good{background:var(--acc);border-color:var(--acc);color:var(--acc-fg)}
.vd button[aria-pressed=true].change{background:var(--warn-fg);border-color:var(--warn-fg);color:#0a0e16}
.vd button[aria-pressed=true].skip{background:var(--bg3);border-color:var(--mut)}
.note textarea{width:100%;min-height:64px;background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:8px;resize:vertical}
.sug{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.sug button{background:var(--bg);border:1px solid var(--bd);border-radius:999px;padding:2px 10px;font-size:12px;color:var(--mut)}
.sug button[aria-pressed=true]{border-color:var(--acc);color:var(--acc)}
.rail{position:sticky;top:76px;align-self:start;max-height:calc(100vh - 96px);overflow:auto;border:1px solid var(--bd);border-radius:14px;background:var(--bg2);padding:14px;display:flex;flex-direction:column;gap:14px;font-size:14px}
.rail h4{margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}
.fld{display:flex;flex-direction:column;gap:4px;margin-bottom:8px}
.fld .seg{align-self:flex-start}
.fld input[type=text]{background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:6px 8px;width:100%}
.fld input[type=color]{width:44px;height:30px;padding:0;border:1px solid var(--bd);border-radius:6px;background:var(--bg)}
.fld label{display:flex;gap:8px;align-items:center}
.tally{display:flex;gap:10px;flex-wrap:wrap;color:var(--mut);font-size:13px}.tally b{color:var(--fg)}
.chg{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid var(--bd);font-size:13px}
.chg:first-of-type{border-top:0}
.chg span{flex:1;min-width:0;overflow-wrap:anywhere}.chg em{color:var(--mut);font-style:normal}
.chg button{background:transparent;border:0;color:var(--mut);font-size:16px;line-height:1}
.ins{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:10px;margin:0;font-size:12px;max-height:280px;overflow:auto}
.btn{background:var(--acc);color:var(--acc-fg);border:0;border-radius:8px;padding:8px 14px;font-weight:700}
.btn:disabled{opacity:.5;cursor:default}
kbd{border:1px solid var(--bd);border-bottom-width:2px;border-radius:4px;padding:0 5px;font-size:12px;font-family:ui-monospace,Menlo,monospace}
.hint{color:var(--mut);font-size:12px}
.bar{display:none}
@media (max-width:1100px){.shell{grid-template-columns:200px minmax(0,1fr)}.rail{grid-column:1 / -1;position:static;max-height:none}}
@media (max-width:760px){
 .shell{grid-template-columns:1fr;padding:12px 12px 88px;gap:12px}
 .nav{position:sticky;top:0;z-index:10;display:flex;gap:6px;overflow-x:auto;background:var(--bg);padding:6px 0;max-height:none}
 .nav h4,.nav .cards,.status{display:none}
 .nav a.grp-link{white-space:nowrap;border:1px solid var(--bd);border-radius:999px;padding:3px 12px}
 .panes{grid-template-columns:1fr}
 .rail{position:fixed;left:0;right:0;bottom:56px;z-index:30;max-height:70vh;border-radius:14px 14px 0 0;display:none}
 .rail.open{display:flex}
 .bar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:31;height:56px;align-items:center;gap:10px;padding:0 12px;background:var(--bg2);border-top:1px solid var(--bd)}
 .bar .n{flex:1}
 .bar button.sheet{background:transparent;border:1px solid var(--bd);border-radius:8px;padding:6px 12px}
 .top .ctls{margin-left:0}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`

export const REVIEW_JS = String.raw`
(function () {
var D = REVIEW;
var qs = new URLSearchParams(location.search);
var pick = function (v, ok, d) { return ok.indexOf(v) >= 0 ? v : d; };
var UI = {
  theme: pick(qs.get('theme'), ['auto', 'light', 'dark'], 'auto'),
  scale: ['1', '1:1', '1x'].indexOf(qs.get('scale')) >= 0 ? '1' : 'fit',
  surface: pick(qs.get('surface'), ['both', 'light', 'dark'], 'both')
};
var NS = 'bk-review:';
var cards = [];
D.groups.forEach(function (g) { g.cards.forEach(function (c) { cards.push(c); }); });

function h(tag, attrs) {
  var el = document.createElement(tag);
  for (var k in (attrs || {})) {
    var v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (var i = 2; i < arguments.length; i++) {
    var ch = arguments[i];
    if (ch === null || ch === undefined || ch === false) continue;
    if (Array.isArray(ch)) ch.forEach(function (x) { if (x) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
    else el.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return el;
}
function store(key, val) {
  try {
    if (val === undefined) { var r = localStorage.getItem(NS + key); return r ? JSON.parse(r) : null; }
    localStorage.setItem(NS + key, JSON.stringify(val));
  } catch (e) { return null; }
}
var dom = function (id) { return 'c-' + id.replace(/[^a-z0-9]/gi, '_'); };
var SUG = {
  icon: ['too thin at 16px', 'more contrast on dark', 'simplify the mark', 'bigger in the frame'],
  banner: ['logo bigger', 'shorten the tagline', 'more padding', 'light version too faint'],
  preview: ['text inside the safe area', 'use the light variant', 'crop tighter']
};

cards.forEach(function (c) {
  var s = store(c.id + '@' + c.rev) || {};
  c.v = s.v || '';
  c.note = s.note || '';
});
var SET = Object.assign({ accentMode: 'keep', accent: D.set.accent, taglineMode: 'keep', tagline: D.set.tagline, light: D.set.light, social: D.set.social }, store('set') || {});

function autoNotes(c) {
  var n = [];
  if (c.missing) n.push('the PNG is missing');
  if (c.stale) n.push('the PNG is out of date with its SVG source');
  if (c.actual && c.expected[0] && (c.actual[0] !== c.expected[0] || c.actual[1] !== c.expected[1]))
    n.push('the file is ' + c.actual[0] + 'x' + c.actual[1] + ', expected ' + c.expected[0] + 'x' + c.expected[1]);
  return n;
}
// POSIX single quotes: the shell takes every character inside them literally.
function shq(s) { return "'" + s.replace(/'/g, "'\\''") + "'"; }
function flags() {
  var f = [];
  if (SET.accentMode === 'pick' && /^#[0-9a-f]{6}$/i.test(SET.accent) && SET.accent.toLowerCase() !== D.set.accent.toLowerCase()) f.push('--accent "' + SET.accent.toLowerCase() + '"');
  if (SET.taglineMode === 'new' && SET.tagline.trim() && SET.tagline !== D.set.tagline) f.push('--tagline ' + shq(SET.tagline.trim()));
  if (!D.set.light && SET.light) f.push('--light');
  if (!D.set.social && SET.social) f.push('--social');
  return f;
}
function instruction() {
  var fl = flags();
  var changed = cards.filter(function (c) { return c.v === 'change'; });
  return buildInstruction({
    items: changed.map(function (c) { return { name: c.name, files: c.files, sources: c.sources, note: c.note, auto: autoNotes(c) }; }),
    flags: fl,
    approved: cards.length > 0 && fl.length === 0 && cards.every(function (c) { return c.v === 'good'; }),
    stale: cards.filter(function (c) { return c.stale; }).map(function (c) { return c.files.join(', '); })
  });
}
function count(v) { return cards.filter(function (c) { return c.v === v; }).length; }
function reviewed() { return cards.filter(function (c) { return c.v; }).length; }

var app = document.getElementById('app');
var refs = {};

function seg(opts, cur, on, label) {
  return h('div', { class: 'seg', role: 'group', 'aria-label': label }, opts.map(function (o) {
    return h('button', { type: 'button', 'aria-pressed': String(cur === o[0]), onclick: function () { on(o[0]); } }, o[1]);
  }));
}
function applyUi() {
  var b = document.body;
  b.className = 's-' + UI.surface + ' sc-' + (UI.scale === '1' ? '1' : 'fit');
  if (UI.theme === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', UI.theme);
  refs.ctls.replaceWith(controls());
  scaleLabels();
}
function controls() {
  var el = h('div', { class: 'ctls' },
    h('div', { class: 'ctl' }, 'Surface', seg([['both', 'Both'], ['light', 'Light'], ['dark', 'Dark']], UI.surface, function (v) { UI.surface = v; applyUi(); }, 'Surface')),
    h('div', { class: 'ctl' }, 'Scale', seg([['fit', 'Fit'], ['1', '1:1']], UI.scale, function (v) { UI.scale = v; applyUi(); }, 'Scale')),
    h('div', { class: 'ctl' }, 'Theme', seg([['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], UI.theme, function (v) { UI.theme = v; applyUi(); }, 'Page theme')));
  refs.ctls = el;
  return el;
}

function img(src, cls, w, alt) {
  return h('img', { src: './' + src, alt: alt || '', class: cls || null, width: w || null, loading: 'lazy' });
}
function pane(c, side) {
  var light = side === 'lt';
  var body;
  var label = '';
  var file = light ? (c.light || c.img) : c.img;
  if (c.missing) body = h('div', { class: 'sub' }, 'Not rendered yet. Run brand-kit render.');
  else if (c.kind === 'favicon') {
    var f = c.frames || {};
    var s16 = f['16'] ? f['16'] : './favicon.ico', s32 = f['32'] ? f['32'] : './favicon.ico';
    label = 'real size';
    body = h('div', { class: 'row' },
      h('div', null, h('div', { class: 'tab' }, h('img', { src: s16, width: 16, height: 16, alt: '' }), 'brand-kit'), h('div', { class: 'sub' }, '16 in a tab')),
      h('div', null, h('img', { src: s32, width: 32, height: 32, alt: '' }), h('div', { class: 'sub' }, '32')),
      h('div', null, h('img', { src: s16, width: 128, height: 128, class: 'px', alt: '' }), h('div', { class: 'sub' }, '16 zoomed x8')));
  } else if (c.kind === 'app') {
    label = 'real size';
    body = h('div', { class: 'row' },
      h('div', null, h('img', { src: './' + file, width: 180, height: 180, style: 'border-radius:40px', alt: '' }), h('div', { class: 'sub' }, '180 home screen')),
      h('div', null, h('img', { src: './' + file, width: 64, height: 64, style: 'border-radius:14px', alt: '' }), h('div', { class: 'sub' }, '64')),
      h('div', null, h('img', { src: './' + file, width: 32, height: 32, style: 'border-radius:7px', alt: '' }), h('div', { class: 'sub' }, '32')));
  } else if (c.kind === 'avatar') {
    label = 'real size';
    body = h('div', { class: 'row' },
      h('div', null, h('img', { src: './' + file, width: 160, height: 160, alt: '' }), h('div', { class: 'sub' }, 'square')),
      h('div', null, h('img', { src: './' + file, width: 160, height: 160, style: 'border-radius:50%', alt: '' }), h('div', { class: 'sub' }, 'circle crop')),
      h('div', null, h('img', { src: './' + file, width: 40, height: 40, style: 'border-radius:50%', alt: '' }), h('div', { class: 'sub' }, '40 feed')));
  } else {
    var im = img(file, 'big', null, c.name + ' on ' + (light ? 'light' : 'dark'));
    im.addEventListener('load', scaleLabels);
    if (c.kind === 'youtube' && c.safe && c.actual) {
      var pc = function (n, d) { return (n / d * 100) + '%'; };
      body = h('div', { class: 'yt' }, im, h('div', { class: 'safe', title: 'Safe area on every device', style: 'left:' + pc(c.safe[0], c.actual[0]) + ';top:' + pc(c.safe[1], c.actual[1]) + ';width:' + pc(c.safe[2], c.actual[0]) + ';height:' + pc(c.safe[3], c.actual[1]) }));
    } else body = im;
  }
  return h('div', { class: 'pane ' + side },
    h('div', { class: 'pl' }, h('span', null, light ? 'on light' : 'on dark'), h('span', { class: 'sl', 'data-fixed': label || null }, label)),
    body);
}
function scaleLabels() {
  document.querySelectorAll('.pane').forEach(function (p) {
    var sl = p.querySelector('.sl'), im = p.querySelector('img.big');
    if (!sl || !im || !im.naturalWidth) return;
    sl.textContent = 'drawn at ' + Math.round(im.getBoundingClientRect().width / im.naturalWidth * 100) + '%';
  });
}
window.addEventListener('resize', scaleLabels);

function sizeChip(c) {
  if (c.missing) return h('span', { class: 'chip warn' }, 'missing');
  if (!c.actual) return null;
  var a = c.actual[0] + '\u00d7' + c.actual[1];
  var bad = c.expected[0] && (c.actual[0] !== c.expected[0] || c.actual[1] !== c.expected[1]);
  return h('span', { class: 'chip' + (bad ? ' warn' : ''), title: bad ? 'Expected ' + c.expected[0] + '\u00d7' + c.expected[1] : null },
    bad ? a + ' (expected ' + c.expected[0] + '\u00d7' + c.expected[1] + ')' : a);
}
function reviewBox(c) {
  var box = h('div', { class: 'rv' });
  function draw() {
    box.textContent = '';
    box.appendChild(h('div', { class: 'vd', role: 'group', 'aria-label': 'Verdict for ' + c.name }, [['good', 'Looks good'], ['change', 'Change'], ['skip', 'Skip']].map(function (o) {
      return h('button', { type: 'button', class: o[0], 'aria-pressed': String(c.v === o[0]), onclick: function () { setV(c, c.v === o[0] ? '' : o[0]); } }, o[1]);
    })));
    if (c.v === 'change') {
      var auto = autoNotes(c);
      var ta = h('textarea', { 'aria-label': 'What should change in ' + c.name, placeholder: 'What should change?', oninput: function () { c.note = ta.value; persist(c); refresh(false); } });
      ta.value = c.note;
      box.appendChild(h('div', { class: 'note' }, ta,
        h('div', { class: 'sug' }, (SUG[c.hint] || []).map(function (t) {
          var on = c.note.indexOf(t) >= 0;
          return h('button', { type: 'button', 'aria-pressed': String(on), onclick: function () {
            c.note = on ? c.note.replace(t, '').replace(/^[;,\s]+|[;,\s]+$/g, '').replace(/\s*;\s*;\s*/g, '; ') : (c.note.trim() ? c.note.trim() + '; ' : '') + t;
            persist(c); draw(); refresh(false);
          } }, t);
        })),
        auto.length ? h('div', { class: 'hint' }, 'Added automatically: ' + auto.join('; ')) : null));
    }
  }
  c.redraw = draw;
  draw();
  return box;
}
function persist(c) { store(c.id + '@' + c.rev, { v: c.v, note: c.note }); }
function setV(c, v) {
  c.v = v; persist(c);
  c.redraw();
  var el = document.getElementById(dom(c.id));
  el.className = 'card ' + v;
  refresh(false);
}
function card(c) {
  var chips = c.files.map(function (f) { return h('span', { class: 'chip' }, f); });
  return h('article', { class: 'card ' + c.v, id: dom(c.id) },
    h('div', { class: 'ch' }, h('h3', null, c.name), chips, sizeChip(c),
      c.missing ? null : h('span', { class: 'chip ' + (c.stale ? 'warn' : 'ok') }, c.stale ? 'stale' : 'ok')),
    h('div', { class: 'use' }, h('span', null, c.use),
      c.img ? h('a', { href: './' + c.img, target: '_blank', rel: 'noopener' }, 'Open \u2197') : null,
      h('a', { href: './' + c.sources[0], target: '_blank', rel: 'noopener' }, 'Source \u2197')),
    h('div', { class: 'panes' }, pane(c, 'lt'), pane(c, 'dk')),
    reviewBox(c));
}

var MARK = { good: '\u2713', change: '\u270e', skip: '\u2013', '': '\u25cb' };
function nav() {
  var el = h('nav', { class: 'nav', 'aria-label': 'Groups' });
  D.groups.forEach(function (g) {
    el.appendChild(h('a', { class: 'grp-link', href: '#g-' + g.title.replace(/\W/g, ''), 'data-g': g.title }, g.title, h('span', { class: 'cnt' }, String(g.cards.length))));
    var wrap = h('div', { class: 'cards' });
    g.cards.forEach(function (c) {
      wrap.appendChild(h('a', { href: '#' + dom(c.id), 'data-c': c.id }, h('span', { class: 'mk ' + c.v }, MARK[c.v]), c.name));
    });
    el.appendChild(wrap);
  });
  el.appendChild(h('div', { class: 'status', 'aria-live': 'polite' }));
  return el;
}
function refreshNav() {
  document.querySelectorAll('.nav a[data-c]').forEach(function (a) {
    var c = cards.filter(function (x) { return x.id === a.getAttribute('data-c'); })[0];
    var mk = a.querySelector('.mk');
    mk.className = 'mk ' + c.v; mk.textContent = MARK[c.v];
  });
  var st = document.querySelector('.status');
  st.textContent = '';
  st.appendChild(h('b', null, reviewed() + ' of ' + cards.length + ' cards reviewed'));
  st.appendChild(h('span', null, D.stale ? D.stale + ' stale' : 'none stale'));
}

function rail() {
  var el = h('aside', { class: 'rail', id: 'rail', 'aria-label': 'Review summary' });
  return el;
}
function drawRail() {
  var el = document.getElementById('rail');
  var focus = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-k');
  var pos = document.activeElement && document.activeElement.selectionStart;
  el.textContent = '';
  var accIn = h('input', { type: 'color', 'aria-label': 'Accent colour', 'data-k': 'accent', oninput: function () { SET.accent = accIn.value; SET.accentMode = 'pick'; store('set', SET); drawRail(); } });
  accIn.value = /^#[0-9a-f]{6}$/i.test(SET.accent) ? SET.accent.toLowerCase() : '#a3e635';
  var tagIn = h('input', { type: 'text', 'aria-label': 'New tagline', 'data-k': 'tagline', oninput: function () { SET.tagline = tagIn.value; SET.taglineMode = 'new'; store('set', SET); drawRail(); } });
  tagIn.value = SET.tagline;
  function chk(key, label, on) {
    var cb = h('input', { type: 'checkbox', disabled: on ? true : null, onchange: function () { SET[key] = cb.checked; store('set', SET); drawRail(); } });
    cb.checked = on || SET[key];
    return h('label', null, cb, label + (on ? ' (already on)' : ''));
  }
  el.appendChild(h('section', null, h('h4', null, 'Whole set'),
    h('div', { class: 'fld' }, h('span', null, 'Accent'), seg([['keep', 'Keep'], ['pick', 'Pick']], SET.accentMode, function (v) { SET.accentMode = v; store('set', SET); drawRail(); }, 'Accent'), SET.accentMode === 'pick' ? accIn : h('span', { class: 'hint mono' }, D.set.accent)),
    h('div', { class: 'fld' }, h('span', null, 'Tagline'), seg([['keep', 'Keep'], ['new', 'New']], SET.taglineMode, function (v) { SET.taglineMode = v; store('set', SET); drawRail(); }, 'Tagline'), SET.taglineMode === 'new' ? tagIn : h('span', { class: 'hint' }, D.set.tagline)),
    h('div', { class: 'fld' }, chk('light', 'Light banners (--light)', D.set.light)),
    h('div', { class: 'fld' }, chk('social', 'Social images (--social)', D.set.social))));
  el.appendChild(h('section', null, h('h4', null, 'Tally'),
    h('div', { class: 'tally' }, h('span', null, h('b', null, String(count('good'))), ' good'), h('span', null, h('b', null, String(count('change'))), ' change'), h('span', null, h('b', null, String(count('skip'))), ' skip'), h('span', null, h('b', null, String(cards.length - reviewed())), ' to review'))));
  var changed = cards.filter(function (c) { return c.v === 'change'; });
  var fl = flags();
  el.appendChild(h('section', null, h('h4', null, 'Changes'),
    changed.length + fl.length === 0 ? h('div', { class: 'hint' }, 'Nothing to change yet.') : null,
    fl.map(function (f) { return h('div', { class: 'chg' }, h('span', { class: 'mono' }, f)); }),
    changed.map(function (c) {
      return h('div', { class: 'chg' }, h('span', null, c.name, ' ', h('em', null, c.note || '(no note)')),
        h('button', { type: 'button', 'aria-label': 'Remove ' + c.name + ' from changes', onclick: function () { setV(c, ''); } }, '\u00d7'));
    })));
  var text = instruction();
  var copy = h('button', { type: 'button', class: 'btn', disabled: text ? null : true, onclick: function () { doCopy(copy); } }, 'Copy the instruction');
  el.appendChild(h('section', null, h('h4', null, 'Instruction for your agent'),
    h('pre', { class: 'ins' }, text || 'Pick a verdict on a card to build the instruction.'),
    h('div', { style: 'margin-top:8px;display:flex;gap:10px;align-items:center' }, copy, h('span', { class: 'hint' }, 'or press ', h('kbd', null, 'C')))));
  if (focus) { var back = el.querySelector('[data-k="' + focus + '"]'); if (back) { back.focus(); try { if (pos != null) back.setSelectionRange(pos, pos); } catch (e) {} } }
  var bar = document.querySelector('.bar .n');
  if (bar) bar.textContent = (changed.length + fl.length) + ' changes \u00b7 ' + reviewed() + '/' + cards.length + ' reviewed';
}
function doCopy(btn) {
  var text = instruction();
  if (!text) return;
  var done = function () {
    var was = 'Copy the instruction';
    if (btn) btn.textContent = 'Copied';
    var bb = document.querySelector('.bar .btn'); if (bb) bb.textContent = 'Copied';
    setTimeout(function () { if (btn) btn.textContent = was; if (bb) bb.textContent = 'Copy'; }, 1600);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
  else { fallback(text); done(); }
}
function fallback(text) {
  var t = h('textarea', { style: 'position:fixed;opacity:0' });
  t.value = text; document.body.appendChild(t); t.select();
  try { document.execCommand('copy'); } catch (e) {}
  t.remove();
}
function refresh() { refreshNav(); drawRail(); }

document.addEventListener('keydown', function (e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  var tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'c' || e.key === 'C') { e.preventDefault(); doCopy(document.querySelector('.rail .btn')); }
});

function build() {
  app.textContent = '';
  var mark = '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="7" fill="currentColor"/><path d="M8 7v12M8 13l6-6M8 13l6 6" stroke="#0a0e16" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  var m = h('span', { style: 'color:var(--acc);display:inline-flex' });
  m.innerHTML = mark;
  var when = new Date(D.generated);
  var top = h('header', { class: 'top' },
    h('div', { class: 'brand' }, m, h('div', null, 'brand-kit / review', h('small', null, 'brand/ \u00b7 ' + D.count + ' images \u00b7 ' + (isNaN(when) ? '' : when.toLocaleString())))),
    controls());
  var main = h('main');
  D.groups.forEach(function (g) {
    var sec = h('section', { class: 'grp', id: 'g-' + g.title.replace(/\W/g, '') }, h('h2', null, g.title));
    if (g.empty) sec.appendChild(h('div', { class: 'dash' }, g.empty));
    g.cards.forEach(function (c) { sec.appendChild(card(c)); });
    main.appendChild(sec);
  });
  var sheet = h('button', { type: 'button', class: 'sheet', onclick: function () { document.getElementById('rail').classList.toggle('open'); } }, 'Summary');
  var bar = h('div', { class: 'bar' }, h('span', { class: 'n' }), sheet, h('button', { type: 'button', class: 'btn', onclick: function () { doCopy(null); } }, 'Copy'));
  app.appendChild(top);
  app.appendChild(h('div', { class: 'shell' }, nav(), main, rail()));
  app.appendChild(bar);
  applyUi();
  refresh();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var g = e.target.getAttribute('data-grp');
        document.querySelectorAll('.nav a.grp-link').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#g-' + g); });
      });
    }, { rootMargin: '-80px 0px -60% 0px' });
    document.querySelectorAll('.grp').forEach(function (s) { s.setAttribute('data-grp', s.id.slice(2)); io.observe(s); });
  }
}
build();
})();
`
