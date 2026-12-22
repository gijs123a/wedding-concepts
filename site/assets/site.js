/* ------------------------------------------------------------------
   Aanmeldingen. Leeg betekent: nog niet aangesloten. Het formulier zegt
   dat dan ook tegen de gast en verstuurt niets.
   Vul hier het adres in dat een POST met JSON aanneemt en 2xx teruggeeft
   zodra het antwoord echt is opgeslagen.
------------------------------------------------------------------- */
var RSVP_ENDPOINT = window.RSVP_ENDPOINT || '';

(function () {
'use strict';
var root = document.documentElement, $ = function (s, c) { return (c || document).querySelector(s) }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)) };
var still = matchMedia('(prefers-reduced-motion: reduce)');
var lang = root.dataset.lang;
var onLang = [];
function T(nl, en) { return lang === 'nl' ? nl : en }

/* ---------- language */
function setLang(l, keep) {
  lang = l; root.lang = l; root.dataset.lang = l;
  $$('.langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.set === l) });
  document.title = T('Gijs & Shiela, 12 juni 2027', 'Gijs & Shiela, 12 June 2027');
  if (keep) try { localStorage.setItem('lang', l) } catch (e) {}
  onLang.forEach(function (f) { f() });
}
$$('.langs button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.set, true) }) });

/* ---------- days to go, counted in Dutch calendar days */
onLang.push(function () {
  var today; try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date()) } catch (e) { today = new Date().toISOString().slice(0, 10) }
  var n = Math.round((Date.UTC(2027, 5, 12) - Date.parse(today + 'T00:00:00Z')) / 864e5);
  $('#count').textContent = n > 1 ? T('Nog ' + n + ' dagen', n + ' days to go') : n === 1 ? T('Morgen is het zover', 'Tomorrow is the day') : n === 0 ? T('Vandaag is het zover', 'Today is the day') : T('We zijn getrouwd', 'We’re married');
});

/* ---------- the light. t = hour of the day */
var KEYS = [
  {"t": 5, "top": "#3A1636", "low": "#E9866F", "fill": "#A65A78", "fg": 0.22, "tc": "#9A5080", "tg": 0.3, "sun": {}, "candle": 0, "win": 0.8, "wt": 0.2, "disc": 0, "p": 2},
  {"t": 8, "top": "#D98AA8", "low": "#FBD3BE", "fill": "#F3BFC0", "fg": 0.7, "tc": "#F2C0CC", "tg": 0.6, "sun": {"s1": ["#FFD9BE", 0.35]}, "candle": 0, "win": 0.1, "wt": 0.5, "disc": 0, "p": 1.6},
  {"t": 12, "top": "#F0B0C4", "low": "#FDEDE4", "fill": "#FFEAE3", "fg": 0.92, "tc": "#FFEAE6", "tg": 0.85, "sun": {"s1": ["#FFF3E4", 0.95]}, "candle": 0, "win": 0, "wt": 0.74, "disc": 0, "p": 1.5},
  {"t": 13.5, "top": "#F0AFC2", "low": "#FDEBDF", "fill": "#FFE8DF", "fg": 0.92, "tc": "#FFE8E2", "tg": 0.82, "sun": {"s1": ["#FFF2E0", 0.95]}, "candle": 0, "win": 0, "wt": 0.74, "disc": 0, "p": 1.5},
  {"t": 14, "top": "#F0ABBC", "low": "#FDE7D6", "fill": "#FFE4D8", "fg": 0.9, "tc": "#FFE4DC", "tg": 0.78, "sun": {"s1": ["#FFF0DC", 0.45], "s2": ["#FFEFD8", 0.6]}, "candle": 0, "win": 0, "wt": 0.74, "disc": 0, "p": 1.5},
  {"t": 14.75, "top": "#F2A7AC", "low": "#FDE3C8", "fill": "#FFDFCB", "fg": 0.86, "tc": "#FFDFD0", "tg": 0.72, "sun": {"s2": ["#FFE9CA", 1.1]}, "candle": 0, "win": 0, "wt": 0.74, "disc": 0, "p": 1.5},
  {"t": 17.5, "top": "#F28C38", "low": "#FCDCA6", "fill": "#FFCB98", "fg": 0.72, "tc": "#FFC59A", "tg": 0.6, "sun": {"s3": ["#FFCF8E", 1.4]}, "candle": 0.35, "win": 0.1, "wt": 0.5, "disc": 0, "p": 1.5},
  {"t": 20, "top": "#C0245C", "low": "#FBAE62", "fill": "#F8A07E", "fg": 0.55, "tc": "#F28EA0", "tg": 0.5, "sun": {"s4": ["#FFA05C", 1.4]}, "candle": 0.9, "win": 0.5, "wt": 0.45, "disc": 1, "p": 3.4},
  {"t": 22, "top": "#9A1D54", "low": "#F28C38", "fill": "#D96474", "fg": 0.38, "tc": "#C8557F", "tg": 0.42, "sun": {"s5": ["#FF8A4A", 0.42]}, "candle": 1.3, "win": 1.0, "wt": 0.35, "disc": 1, "p": 2.6},
  {"t": 24, "top": "#2B1022", "low": "#7A2350", "fill": "#8A3563", "fg": 0.17, "tc": "#9A5080", "tg": 0.52, "sun": {}, "candle": 1.9, "win": 1.05, "wt": 0.2, "disc": 0, "p": 1.7}
];
var HZ = { p: .58, l: .588 };
var TIMES = [12, 13.5, 14, 14.75, 17.5, 20, 22, 24];
var GROUPS = ['sky', 'top', 's1', 's2', 's3', 's4', 's5', 'candle', 'windows'];
function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255 }) }
function lin(c) { return c.map(function (v) { return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }) }
function mix(a, b, u) { return typeof a === 'number' ? a + (b - a) * u : a.map(function (v, i) { return v + (b[i] - v) * u }) }
function ss(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
KEYS.forEach(function (k) {
  k.top = hex(k.top); k.low = hex(k.low); k.fill = lin(hex(k.fill)).map(function (v) { return v * k.fg * 1.45 }); k.tc = lin(hex(k.tc)).map(function (v) { return v * k.tg * 1.2 });
  k.s = ['s1', 's2', 's3', 's4', 's5'].map(function (n) { return k.sun[n] ? lin(hex(k.sun[n][0])).map(function (v) { return v * k.sun[n][1] * .8 }) : [0, 0, 0] });
});
function light(t) {
  var i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  var a = KEYS[i], b = KEYS[i + 1], u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), o = {};
  ['top', 'low', 'fill', 'tc', 'candle', 'win', 'wt', 'disc', 'p'].forEach(function (k) { o[k] = mix(a[k], b[k], u) });
  o.s = a.s.map(function (v, j) { return mix(v, b.s[j], u) }); return o;
}

/* ---------- the stage */
var stage = $('.stage'), pin = $('.pin'), canvas = $('canvas'), hero = $('.hero'), day = $('.day'), hint = $('.hint'), steps = $$('.steps li'), digits = $$('.clock i');
var asp = null, rect = null, gl = null, U = null, ready = false, mode = 'boot', t = 5, target = 12, raf = 0, last = 0, intro = 0, flicker = 1, active = -1, visible = true;
var RATIO = { p: 1.25, l: 909 / 2000 }, TOP = { p: .37, l: .40 };   // TOP: first scenery under the text, as a share of the picture height

function sky(k) {   // the shader's sky, as a css gradient
  var out = []; for (var i = 0; i <= 8; i++) out.push('rgb(' + mix(k.top, k.low, Math.pow(i / 8, k.p)).map(function (v) { return Math.round(v * 255) }) + ') calc(var(--hz)*' + i / 8 + ')'); return 'linear-gradient(' + out + ')';
}
function layout() {
  var w = pin.clientWidth, h = pin.clientHeight, a = w / h < .9 ? 'p' : 'l', sw, sh, sx = 0;
  if (a === 'p') { sw = w; sh = sw * RATIO.p }
  else { sh = Math.max(h * .9, w * RATIO.l); sw = sh / RATIO.l; sx = -(sw - w) * .64 }
  var sy = h - sh + (a === 'l' && h < 480 ? h * .06 : 0); rect = { x: sx, y: sy, w: sw, h: sh, vw: w, vh: canvas.clientHeight || h };
  pin.style.setProperty('--zone', Math.round(Math.max(sy + sh * TOP[a], 200)) + 'px');
  pin.style.setProperty('--sx', sx + 'px'); pin.style.setProperty('--sy', sy + 'px'); pin.style.setProperty('--sw', sw + 'px'); pin.style.setProperty('--sh', sh + 'px'); pin.style.setProperty('--hz', (sy + sh * HZ[a]) + 'px');
  if (a !== asp) { asp = a; pin.style.setProperty('--img', 'url("' + new URL('assets/scene/' + a + '-dawn.webp', document.baseURI) + '")'); load(a) }
  if (gl) { var d = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(rect.vw * d); canvas.height = Math.round(rect.vh * d); gl.viewport(0, 0, canvas.width, canvas.height) }
  scroll();
}

var VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
$('.poster').style.backgroundImage = sky(KEYS[0]);
var FS = ['#version 300 es', 'precision highp float;out vec4 O;',
'uniform sampler2D ' + GROUPS.map(function (g) { return 'T' + g }).join(',') + ',Tmask;',
'uniform vec4 R;uniform vec2 V;uniform float D,HZ,PW,WT,CA,WI,TM,DI,SR;uniform vec3 A,B,F,C,S[5];uniform float K[9];uniform vec2 SP;',
'vec3 q(sampler2D s,vec2 u,float k){vec3 c=texture(s,u).rgb;return c*c*k;}',
'vec3 L(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}',
'vec3 E(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}',
'vec3 N(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}',
'float H(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}',
'float M(vec2 u,float half_){return texture(Tmask,vec2(u.x,(clamp(u.y,.002,.998)+half_)/3.)).r;}',
'void main(){vec2 px=vec2(gl_FragCoord.x,V.y*D-gl_FragCoord.y)/D;vec2 u=(px-R.xy)/R.zw;float hy=R.y+HZ*R.w;',
'vec3 sky=mix(A,B,pow(clamp(px.y/hy,0.,1.),PW));',
'if(DI>0.){float d=distance(px,SP)/(SR*R.z);sky=mix(sky,vec3(1.,.80,.50),DI*(.42*exp(-d*d*.16)));sky=mix(sky,vec3(1.,.90,.68),DI*smoothstep(1.03,.97,d));}',
'vec3 o=sky;if(u.y>0.){u.y=min(u.y,.998);float a=M(u,0.);',
'if(a>.002){float w=M(u,1.);vec2 k=u;',
'if(TM>0.&&M(u,2.)>.9){vec2 e=vec2(sin(u.y*520.+TM*1.7+sin(u.x*60.+TM)*1.4)*.0007+sin(u.y*210.-TM*1.1)*.0006,0.);if(M(u+e*2.5,2.)>.9)k+=e;}',
'vec3 c=q(Tsky,k,K[0])*F+q(Ttop,k,K[1])*C+q(Ts1,k,K[2])*S[0]+q(Ts2,k,K[3])*S[1]+q(Ts3,k,K[4])*S[2]+q(Ts4,k,K[5])*S[3]+q(Ts5,k,K[6])*S[4]+q(Twindows,k,K[8])*WI*1.3;if(CA>0.){vec3 f=q(Tcandle,k,K[7]);float m=smoothstep(.95,1.3,f.r);c+=f*mix(vec3(CA),vec3(1.75,1.25,.66),m)*1.3;}',
'c=mix(c,L(B)*dot(c,vec3(.2126,.7152,.0722))*1.95,w*WT);c=E(N(c/max(a,.001)));o=mix(sky,c,a);}if(CA>0.&&a<.98){vec3 f=q(Tcandle,u,K[7]);o=1.-(1.-o)*(1.-E(f*vec3(1.75,1.25,.66)*1.3*(1.-a)));}}',
'O=vec4(o+(H(gl_FragCoord.xy)-.5)/255.,1.);}'].join('\n');

function boot(data) {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) < 10) throw new Error('no webgl2');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s }
  var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  U = {}; for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); U[nm] = gl.getUniformLocation(p, nm) }
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  GROUPS.concat('mask').forEach(function (g, i) {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, data.el[g]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U['T' + g], i);
  });
  gl.uniform1fv(U.K, GROUPS.map(function (g) { return data.scale[g] })); gl.uniform1f(U.HZ, HZ[asp]); gl.uniform1f(U.SR, asp === 'p' ? .062 : .026);
}
function load(a) {
  var name = 'SCENE_' + a.toUpperCase(); ready = false;
  function go() {
    var d = window[name]; if (!d) return fallback();
    var k = Object.keys(d.img); d.el = d.el || {};
    Promise.all(k.map(function (g) { if (d.el[g]) return 1; var im = new Image(); im.src = d.img[g]; return im.decode().then(function () { d.el[g] = im }) })).then(function () {
      if (a !== asp) return;
      try { boot(d) } catch (e) { return fallback(e) }
      var first = mode === 'boot'; ready = true; mode = 'gl'; layout();
      if (first && !still.matches && target <= 12.01 && !document.hidden) { t = 5; intro = performance.now() } else { t = target; intro = 0 }
      draw(performance.now()); stage.classList.add('lit'); tone(); tick();
    }).catch(fallback);
  }
  if (window[name]) return go();
  var s = document.createElement('script'); s.src = 'assets/scene/scene-' + a + '.js'; s.onload = go; s.onerror = fallback; document.head.appendChild(s);
}
/* no WebGL: the same eight moments as still pictures */
function fallback(e) {
  if (mode === 'stills') return; if (e && window.console) console.warn(e);
  mode = 'stills'; gl = null; canvas.remove();
  TIMES.forEach(function (h, i) { var s = document.createElement('div'); s.className = 'still'; s.dataset.i = i; var k = KEYS.filter(function (q) { return q.t === h })[0]; s.style.backgroundImage = sky(k); pin.insertBefore(s, hero) });
  t = target; active = -1; scroll();
}
if (canvas) canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fallback() });

function draw(now) {
  var o = light(t), r = rect, d = canvas.width / r.vw, anim = !still.matches;
  gl.uniform4f(U.R, r.x, r.y, r.w, r.h); gl.uniform2f(U.V, r.vw, canvas.height / d); gl.uniform1f(U.D, d);
  gl.uniform3fv(U.A, o.top); gl.uniform3fv(U.B, o.low); gl.uniform3fv(U.F, o.fill); gl.uniform3fv(U.C, o.tc); gl.uniform3fv(U.S, [].concat.apply([], o.s));
  var s = now / 1000; flicker = anim ? 1 + .035 * Math.sin(s * 7.3) * Math.sin(s * 3.1) + .025 * Math.sin(s * 12.7 + 1) : 1;
  gl.uniform1f(U.CA, o.candle * flicker); gl.uniform1f(U.WI, o.win); gl.uniform1f(U.WT, o.wt); gl.uniform1f(U.TM, anim ? s % 3600 : 0);
  // the sun comes down from above the screen, stands over the water at ten, then sets behind the far bank
  var p = asp === 'p', go = Math.min(1, ss(19.8, 22.2, t) / ss(19.8, 22.2, 22)), end = r.y + (p ? .446 : .455) * r.h, top = -.15 * r.w;
  var sx = r.x + ((p ? .82 : .35) + (p ? .3 : .17) * Math.sqrt(1 - go)) * r.w, sy = t < 22 ? top + (end - top) * go : end + (t - 22) * .34 * r.h;
  gl.uniform2f(U.SP, sx, sy); gl.uniform1f(U.DI, t < 20.4 || t > 23.4 ? 0 : 1); gl.uniform1f(U.PW, o.p);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function scroll() {
  var r = stage.getBoundingClientRect(), seg = pin.clientHeight * .82, f = Math.min(TIMES.length - 1, Math.max(0, -r.top / seg)), i = Math.min(TIMES.length - 2, Math.floor(f)), u = f - i, n = i + (u > (i ? .74 : .45) ? 1 : 0);
  visible = r.bottom > 0;
  target = still.matches || mode === 'stills' ? TIMES[n] : mix(TIMES[i], TIMES[i + 1], ss(.16, .84, u));
  if (n !== active) {
    active = n; hero.classList.toggle('on', n === 0); day.classList.toggle('on', n > 0); hint.classList.toggle('gone', n > 0);
    steps.forEach(function (s, j) { s.classList.toggle('on', j === n - 1) });
    $$('.still').forEach(function (s) { if (Math.abs(s.dataset.i - n) < 2) s.style.setProperty('--img', 'url("' + new URL('assets/scene/' + asp + '-' + s.dataset.i + '.webp', document.baseURI) + '")'); s.classList.toggle('on', +s.dataset.i === n) });
  }
  if (mode !== 'gl') { t = target; clock(); tone() } else tick();
  bar();
}
function clock() {
  var m = Math.round(Math.max(t, 13.5) * 60 / 5) * 5; if (Math.abs(t - target) < .01) m = Math.round(Math.max(target, 13.5) * 60 / 5) * 5;
  var s = ('0' + Math.floor(m / 60) % 24).slice(-2) + ('0' + m % 60).slice(-2);
  digits.forEach(function (d, i) { if (d.textContent !== s[i]) d.textContent = s[i] });
}
function tone() {
  var boot = mode === 'boot', cream = boot || t < 8 || t > 18.7;
  pin.classList.toggle('boot', boot); pin.classList.toggle('night', cream); stage.dataset.tone = cream ? 'light' : 'dark'; hint.style.color = boot || t < 7 || t > 20.6 ? '#fff' : 'var(--ink)';
}
function tick() { if (!raf && mode === 'gl') raf = requestAnimationFrame(frame) }
function frame(now) {
  raf = 0; if (!ready || !visible || document.hidden) return;
  var dt = Math.min(.1, (now - last) / 1000);
  if (intro) { var u = (now - intro) / 3600; t = 5 + (target - 5) * (u >= 1 ? 1 : u * u * (3 - 2 * u)); if (u >= 1) intro = 0 }
  else if (still.matches) t = target;
  else { t += (target - t) * (1 - Math.exp(-dt * 9)); if (Math.abs(target - t) < .002) t = target }
  var moving = intro || t !== target;
  if (moving || now - last > 40) { last = now; draw(now); clock(); tone(); bar() }
  if (moving || !still.matches) raf = requestAnimationFrame(frame);
}

/* ---------- top bar follows whatever is behind it */
var barEl = $('.bar'), zones = $$('[data-tone]').filter(function (e) { return e !== barEl });
function bar() {
  var y = 32, tn = null; if (zones.indexOf(stage) < 0) zones.unshift(stage);
  for (var i = 0; i < zones.length; i++) { var r = zones[i].getBoundingClientRect(); if (r.top <= y && r.bottom > y) { tn = zones[i].dataset.tone; break } }
  if (tn && barEl.dataset.tone !== tn) barEl.dataset.tone = tn;
  var past = stage.getBoundingClientRect().bottom < y; barEl.classList.toggle('solid', past); barEl.classList.toggle('off', past && down && !barEl.contains(document.activeElement));
}
var ly = 0, down = false;
addEventListener('scroll', function () { var y = scrollY; if (Math.abs(y - ly) > 6) { down = y > ly; ly = y } scroll() }, { passive: true });
var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layout, 60) });
document.addEventListener('visibilitychange', function () { if (!document.hidden) tick() });
if (still.addEventListener) still.addEventListener('change', scroll);

/* ---------- rsvp */
var VASES = ['v2', 'v1', 'v3', 'v4', 'v5', 'v6'], MAX = 8, form = $('#form'), list = $('#guests'), uid = 0, live = !!RSVP_ENDPOINT, errs = {};
var MSG = {
  att: ['Kies of je komt.', 'Let us know if you’re coming.'], part: ['Kies waarvoor je bent uitgenodigd. Het staat op je uitnodiging.', 'Choose which part you’re invited to. It’s on your invitation.'],
  name: ['Vul een naam in.', 'Enter a name.'], 'do': ['Vertel kort wat je wilt doen, of haal het vinkje weg.', 'Tell us briefly what you’d like to do, or untick the box.'],
  send: ['Je antwoord is niet verstuurd. Controleer je verbinding en probeer het nog een keer.', 'Your reply wasn’t sent. Check your connection and try again.']
};
MSG.part = ['Kies de hele dag of het feest.', 'Choose the whole day or the party.'];
function msg(k) { return MSG[k][lang === 'nl' ? 0 : 1] }
function showErr(el, key, field) { el.hidden = !key; el.textContent = key ? msg(key) : ''; if (key) errs[el.id] = key; else delete errs[el.id]; if (field) { if (key) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid') } }
function att() { var r = $('input[name=att]:checked', form); return r && r.value }
function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML }

function addGuest(focus) {
  if (list.children.length >= MAX) return;
  var id = ++uid, li = document.createElement('li'); li.className = 'guest' + (focus ? ' new' : ''); li.dataset.id = id;
  li.innerHTML = '<figure><img alt="" width="320" height="550"></figure><div class="fields"><div><label for="n' + id + '" data-l="name"></label><input id="n' + id + '" type="text" autocomplete="' + (list.children.length ? 'off' : 'name') + '" maxlength="80" aria-describedby="en' + id + '"><p class="err" id="en' + id + '" hidden></p></div>' +
    '<div class="food yes-only"><label for="f' + id + '" data-l="food"></label><input id="f' + id + '" type="text" autocomplete="off" maxlength="200"></div><button type="button" class="lnk rm" data-l="rm"></button></div>';
  $('input', li).addEventListener('input', function () { showErr($('.err', li), null, this) });
  $('.rm', li).addEventListener('click', function () { var next = li.previousElementSibling || li.nextElementSibling; delete errs['en' + id]; li.remove(); guests(); $('input', next).focus() });
  list.appendChild(li); guests(); if (focus) $('input', li).focus();
}
function guests() {
  var no = att() === 'no', all = $$('.guest', list);
  all.forEach(function (li, i) {
    var im = $('img', li), src = 'assets/' + (no ? 'v0' : VASES[i % VASES.length]) + '.webp'; if (im.getAttribute('src') !== src) im.src = src;
    $('[data-l=name]', li).textContent = T('Naam', 'Name'); $('[data-l=food]', li).innerHTML = T('Eetwensen of allergieën <small>(mag leeg)</small>', 'Food wishes or allergies <small>(optional)</small>');
    $('.rm', li).textContent = T('Weghalen', 'Remove'); $('.rm', li).setAttribute('aria-label', T('Haal persoon ' + (i + 1) + ' weg', 'Remove person ' + (i + 1))); $('.rm', li).hidden = all.length < 2;
  });
  $('#add').hidden = all.length >= MAX;
}
function labels() {
  $('#send').textContent = live ? T('Verstuur je antwoord', 'Send your reply') : T('Bekijk je antwoord', 'Review your reply');
  $('#notice').hidden = live; guests();
  Object.keys(errs).forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = msg(errs[id]) });
  if (!$('#done').hidden) summary();
}
form.addEventListener('change', function (e) {
  if (e.target.name === 'att') { showErr($('#e-att'), null); $('#rest').hidden = false; form.classList.toggle('is-no', att() === 'no'); guests() }
  if (e.target.name === 'part') showErr($('#e-part'), null);
  if (e.target.id === 'do') { $('#do-box').hidden = !e.target.checked; e.target.setAttribute('aria-expanded', e.target.checked); showErr($('#e-do'), null, $('#do-text')); if (e.target.checked) $('#do-text').focus() }
});
$('#do-text').addEventListener('input', function () { showErr($('#e-do'), null, this) });
$('#add').addEventListener('click', function () { addGuest(true) });

function read() {
  var yes = att() === 'yes', p = $('input[name=part]:checked', form);
  return { attending: yes, part: yes && p ? p.value : null, language: lang,
    guests: $$('.guest', list).map(function (li) { var f = $$('input', li); return { name: f[0].value.trim(), food: yes ? f[1].value.trim() : '' } }),
    contribution: yes && $('#do').checked ? $('#do-text').value.trim() : '' };
}
function check() {
  var bad = null, yes = att() === 'yes'; function no(el) { bad = bad || el }
  if (!att()) { showErr($('#e-att'), 'att'); no($('input[name=att]')) }
  if (yes && !$('input[name=part]:checked')) { showErr($('#e-part'), 'part'); no($('input[name=part]')) }
  if (att()) $$('.guest', list).forEach(function (li) { var i = $('input', li); if (!i.value.trim()) { showErr($('.err', li), 'name', i); no(i) } });
  if (yes && $('#do').checked && !$('#do-text').value.trim()) { showErr($('#e-do'), 'do', $('#do-text')); no($('#do-text')) }
  if (bad) { bad.focus({ preventScroll: true }); bad.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }) }
  return !bad;
}
form.addEventListener('submit', function (e) {
  e.preventDefault(); showErr($('#e-send'), null); if (!check()) return;
  if (!live) return finish();
  var b = $('#send'); b.disabled = true; b.textContent = T('Versturen…', 'Sending…');
  var c = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (c) c.abort() }, 15000);
  fetch(RSVP_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(read()), signal: c ? c.signal : undefined })
    .then(function (r) { if (!r.ok) throw new Error(r.status); finish() }).catch(function () { showErr($('#e-send'), 'send') })
    .then(function () { clearTimeout(to); b.disabled = false; labels() });
});
function finish() { form.hidden = true; $('#done').hidden = false; $('#copied').textContent = ''; summary(); var h = $('#done-h'); h.focus({ preventScroll: true }); $('#rsvp').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }) }
function rows(d) {
  var r = [[T('Aanwezig', 'Attending'), d.attending ? (d.part === 'day' ? T('Ja, de hele dag', 'Yes, the whole day') : T('Ja, op het feest', 'Yes, at the party')) : T('Nee, helaas', 'No, sorry')], [d.guests.length > 1 ? T('Namen', 'Names') : T('Naam', 'Name'), d.guests.map(function (g) { return g.name }).join(', ')]];
  var f = d.guests.filter(function (g) { return g.food }); if (f.length) r.push([T('Eetwensen', 'Food wishes'), f.map(function (g) { return g.name + ': ' + g.food }).join('\n')]);
  if (d.contribution) r.push([T('Wil iets doen', 'Would like to do something'), d.contribution]); return r;
}
function summary() {
  var d = read();
  $('#done-h').textContent = live ? (d.attending ? T('Tot 12 juni', 'See you on 12 June') : T('We gaan je missen', 'We’ll miss you')) : T('Dit is je antwoord', 'This is your reply');
  $('#done-p').textContent = live ? T('Je antwoord is binnen. Dank je wel.', 'We’ve got your reply. Thank you.') : T('Het is nog niet verstuurd en ook niet bewaard, want dit formulier is nog niet aangesloten.', 'It hasn’t been sent or saved, because this form isn’t connected yet.');
  $('#table').classList.toggle('gone', !d.attending);
  $('#table').innerHTML = d.guests.map(function (g, i) { return '<li><img src="assets/' + (d.attending ? VASES[i % VASES.length] : 'v0') + '.webp" width="320" height="550" alt=""><span>' + esc(g.name) + '</span></li>' }).join('');
  $('#sum').innerHTML = rows(d).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>' }).join('');
  $('#copy').textContent = T('Kopieer als tekst', 'Copy as text');
}
$('#copy').addEventListener('click', function () {
  var s = 'Gijs & Shiela, 12-06-2027\n' + rows(read()).map(function (r) { return r[0] + ': ' + r[1] }).join('\n'), say = function (ok) { $('#copied').textContent = ok ? T('Gekopieerd.', 'Copied.') : T('Kopiëren lukt niet in deze browser. Selecteer de tekst hierboven.', 'Copying doesn’t work in this browser. Select the text above instead.') };
  function old() { var x = document.createElement('textarea'), ok = false; x.value = s; x.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(x); x.select(); try { ok = document.execCommand('copy') } catch (e) {} x.remove(); say(ok) }
  if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(s).then(function () { say(true) }, old); else old();
});
$('#edit').addEventListener('click', function () { $('#done').hidden = true; form.hidden = false; labels(); var h = $('#rsvp h2'); h.focus({ preventScroll: true }); $('#rsvp').scrollIntoView() });

onLang.push(labels); addGuest(false); setLang(lang, false); layout();
})();
