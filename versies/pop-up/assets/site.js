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

/* ---------- taal */
function setLang(l, keep) {
  lang = l; root.lang = l; root.dataset.lang = l;
  $$('.langs button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.set === l) });
  document.title = T('Gijs & Shiela, 12 juni 2027', 'Gijs & Shiela, 12 June 2027');
  $('#boat').setAttribute('aria-label', T('Trek de boot over het water', 'Pull the boat across the water'));
  if (keep) try { localStorage.setItem('lang', l) } catch (e) {}
  onLang.forEach(function (f) { f() });
  document.dispatchEvent(new Event('taal'));
}
$$('.langs button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.set, true) }) });

/* ---------- aftellen in Nederlandse kalenderdagen */
onLang.push(function () {
  var today; try { today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date()) } catch (e) { today = new Date().toISOString().slice(0, 10) }
  var n = Math.round((Date.UTC(2027, 5, 12) - Date.parse(today + 'T00:00:00Z')) / 864e5);
  $('#count').textContent = n > 1 ? T('Nog ' + n + ' dagen', n + ' days to go') : n === 1 ? T('Morgen is het zover', 'Tomorrow is the day') : n === 0 ? T('Vandaag is het zover', 'Today is the day') : T('We zijn getrouwd', 'We’re married');
});

/* ---------- aanwijzing verdwijnt zodra er gescrold is */
addEventListener('scroll', function () { $('.hint').classList.toggle('weg', window.pageYOffset > 60) }, { passive: true });

/* ---------- antwoordkaart */
var MAX = 8, form = $('#form'), list = $('#guests'), uid = 0, live = !!RSVP_ENDPOINT, errs = {};
var MSG = {
  att: ['Kies of je komt.', 'Let us know if you’re coming.'], part: ['Kies de hele dag of het feest.', 'Choose the whole day or the party.'],
  name: ['Vul een naam in.', 'Enter a name.'], 'do': ['Vertel kort wat je wilt doen, of haal het vinkje weg.', 'Tell us briefly what you’d like to do, or untick the box.'],
  send: ['Je antwoord is niet verstuurd. Controleer je verbinding en probeer het nog een keer.', 'Your reply wasn’t sent. Check your connection and try again.']
};
function msg(k) { return MSG[k][lang === 'nl' ? 0 : 1] }
function showErr(el, key, field) { el.hidden = !key; el.textContent = key ? msg(key) : ''; if (key) errs[el.id] = key; else delete errs[el.id]; if (field) { if (key) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid') } }
function att() { var r = $('input[name=att]:checked', form); return r && r.value }
function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML }

function addGuest(focus) {
  if (list.children.length >= MAX) return;
  var id = ++uid, li = document.createElement('li'); li.className = 'guest' + (focus ? ' new' : ''); li.dataset.id = id;
  li.innerHTML = '<div class="tent"><div><label for="n' + id + '" data-l="name"></label><input class="nm" id="n' + id + '" type="text" autocomplete="' + (list.children.length ? 'off' : 'name') + '" maxlength="80" aria-describedby="en' + id + '"><p class="err" id="en' + id + '" hidden></p></div>' +
    '<div class="food yes-only"><label for="f' + id + '" data-l="food"></label><input id="f' + id + '" type="text" autocomplete="off" maxlength="200"></div><button type="button" class="lnk rm" data-l="rm"></button></div>';
  $('input', li).addEventListener('input', function () { showErr($('.err', li), null, this) });
  $('.rm', li).addEventListener('click', function () { var next = li.previousElementSibling || li.nextElementSibling; delete errs['en' + id]; li.remove(); guests(); $('input', next).focus() });
  list.appendChild(li); guests(); if (focus) $('input', li).focus();
}
function guests() {
  var all = $$('.guest', list);
  all.forEach(function (li, i) {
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
  $('#table').innerHTML = d.guests.map(function (g, i) { return '<li style="--i:' + i + '">' + esc(g.name) + '</li>' }).join('');
  $('#sum').innerHTML = rows(d).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>' }).join('');
  $('#copy').textContent = T('Kopieer als tekst', 'Copy as text');
}
$('#copy').addEventListener('click', function () {
  var s = 'Gijs & Shiela, 12-06-2027\n' + rows(read()).map(function (r) { return r[0] + ': ' + r[1] }).join('\n'), say = function (ok) { $('#copied').textContent = ok ? T('Gekopieerd.', 'Copied.') : T('Kopiëren lukt niet in deze browser. Selecteer de tekst hierboven.', 'Copying doesn’t work in this browser. Select the text above instead.') };
  function old() { var x = document.createElement('textarea'), ok = false; x.value = s; x.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(x); x.select(); try { ok = document.execCommand('copy') } catch (e) {} x.remove(); say(ok) }
  if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(s).then(function () { say(true) }, old); else old();
});
$('#edit').addEventListener('click', function () { $('#done').hidden = true; form.hidden = false; labels(); var h = $('#rsvp h2'); h.focus({ preventScroll: true }); $('#rsvp').scrollIntoView() });

/* ---------- zonder 3D: de balk neemt de kleur aan van de bladzijde eronder */
function tint() {
  if (!root.classList.contains('plat')) return;
  $$('.zone,.rsvp,.end').forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top <= 30 && r.bottom > 30) { root.dataset.tone = e.dataset.spread || 0; root.classList.toggle('kaart', e.id === 'rsvp') } });
}
addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint);

onLang.push(labels); addGuest(false); setLang(lang, false); tint();
})();
