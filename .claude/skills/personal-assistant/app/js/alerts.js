/* phone reminders: recurring "[비서]" events with popup reminders in Google Calendar */
{
const A = window.A, $ = A.$, esc = A.esc;
const ALL = 'SU,MO,TU,WE,TH,FR,SA', BYI = {SU:0, MO:1, TU:2, WE:3, TH:4, FR:5, SA:6}, UNTIL = '2027-01-25';
const ALERTS = [
  {k:'wake', n:'기상 · 공복 유산소', d:'매일 05:00', def:0, parts:[{by:ALL, t:'05:00', m:45}]},
  {k:'bf', n:'아침', d:'매일 07:00', parts:[{by:ALL, t:'07:00', m:30}]},
  {k:'am', n:'오전 공부 · 일 · 독서', d:'매일 09:00', parts:[{by:ALL, t:'09:00', m:60}]},
  {k:'lunch', n:'점심', d:'매일 13:00', parts:[{by:ALL, t:'13:00', m:30}]},
  {k:'pm', n:'오후 공부 · 일 · 독서', d:'매일 13:30', parts:[{by:ALL, t:'13:30', m:60}]},
  {k:'gym', n:'헬스', d:'월–목 18:00 · 12월 알바 날 금 16:00, 토 15:00, 일 16:00 · 1월 금–일 18:00', parts:[{by:'MO,TU,WE,TH', t:'18:00', m:90}, {by:'FR', t:'16:00', m:90, until:'2026-12-25'}, {by:'SA', t:'15:00', m:90, until:'2026-12-26'}, {by:'SU', t:'16:00', m:90, until:'2026-12-27'}, {by:'FR,SA,SU', t:'18:00', m:90, from:'2027-01-01'}]},
  {k:'dinner', n:'저녁', d:'매일 20:00', parts:[{by:ALL, t:'20:00', m:30}]},
  {k:'work', n:'알바', d:'금 18:30 · 토 17:00 · 일 18:00 (12월 27일까지)', parts:[{by:'FR', t:'18:30', m:210, until:'2026-12-25'}, {by:'SA', t:'17:00', m:300, until:'2026-12-26'}, {by:'SU', t:'18:00', m:120, until:'2026-12-27'}]},
  {k:'enlist', n:'입대일', d:'2027년 1월 26일 · 1주 전과 하루 전 오전 9시', day:'2027-01-26'}
];
const MINS = [0, 5, 10, 15, 30, 60];
const DESC = '나의 비서 앱이 만든 루틴 알림이에요. 앱의 일정 탭 > 휴대폰 알림에서 끌 수 있어요.';
const untilZ = k => { const [a, b, c] = k.split('-'); return new Date(+a, b - 1, +c, 23, 59, 59).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); };
const firstOn = (from, by) => { const set = by.split(',').map(x => BYI[x]); let d = A.dayStart(from); for (let i = 0; i < 7; i++) { if (set.includes(d.getDay())) return d; d = A.addDays(d, 1); } return d; };
const plus = (t, m) => { const x = A.mins(t) + m; return A.pad(Math.floor(x / 60) % 24) + ':' + A.pad(x % 60); };
const inputs = (a, min) => {
  if (a.day) return [{summary:'[비서] 입대일', startTime:a.day + 'T00:00:00', endTime:A.dkey(A.addDays(A.dayStart(a.day), 1)) + 'T00:00:00', allDay:true, timeZone:A.TZ, description:DESC, availability:'AVAILABILITY_FREE', overrideReminders:[{method:'popup', minutes:9540}, {method:'popup', minutes:900}]}];
  const today = A.dkey(new Date());
  return a.parts.filter(p => (p.until || UNTIL) >= today).map(p => {
    const from = p.from && p.from > today ? p.from : today, d = A.dkey(firstOn(from, p.by)), u = p.until || UNTIL;
    if (d > u) return null;
    return {summary:'[비서] ' + a.n, startTime:d + 'T' + p.t + ':00', endTime:d + 'T' + plus(p.t, p.m) + ':00', timeZone:A.TZ, recurrenceData:[`RRULE:FREQ=${p.by === ALL ? 'DAILY' : 'WEEKLY;BYDAY=' + p.by};UNTIL=${untilZ(u)}`], overrideReminders:[{method:'popup', minutes:min}], availability:'AVAILABILITY_FREE', description:DESC};
  }).filter(Boolean);
};
A.idOf = p => { if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { const m = p.match(/"id"\s*:\s*"([^"]+)"/); return m ? m[1] : null; } } return p && (p.id || p.eventId || (p.event && p.event.id)) || null; };
let busy = false, dirty = false;
$('alerts').addEventListener('change', () => { dirty = true; });

const render = () => {
  if (A.view !== 'cal' || busy) return;
  const I = A.get('alerts').items || {};
  if (dirty) return;
  $('alerts').innerHTML = ALERTS.map(a => {
    const cur = I[a.k], min = cur ? cur.min : (a.def ?? 10);
    return `<li class="al"><input type="checkbox" id="al-${a.k}" ${cur ? 'checked' : ''}><div><label for="al-${a.k}" style="margin:0;color:var(--ink);font-size:16px;font-weight:500">${esc(a.n)}</label><div class="d">${esc(a.d)}</div>${cur ? '<div class="on-txt">켜짐</div>' : ''}</div>${a.day ? '<span class="small">1주 · 하루 전</span>' : `<select id="alm-${a.k}" aria-label="${esc(a.n)} 알림 시간">${MINS.map(m => `<option value="${m}" ${m === min ? 'selected' : ''}>${m ? m + '분 전' : '정시'}</option>`).join('')}</select>`}</li>`;
  }).join('');
  $('alapply').disabled = !A.mcp;
};
A.onRender(render);

const plan = () => {
  const I = A.get('alerts').items || {}, out = [];
  for (const a of ALERTS) {
    const on = $('al-' + a.k).checked, min = a.day ? 0 : +$('alm-' + a.k).value, cur = I[a.k];
    if (on && !cur) out.push({k:a.k, act:'add', min}); else if (!on && cur) out.push({k:a.k, act:'del'}); else if (on && cur && !a.day && cur.min !== min) out.push({k:a.k, act:'chg', min});
  }
  return out;
};
$('alapply').addEventListener('click', () => {
  if (!A.mcp || busy) return; const p = plan();
  if (!p.length) { $('almsg').innerHTML = '<div class="note">바뀐 게 없어요.</div>'; return; }
  const W = {add:'켜기', del:'끄기', chg:'시간 변경'}, nm = k => ALERTS.find(a => a.k === k).n;
  $('almsg').innerHTML = `<div class="note confirm"><b>Google 캘린더를 이렇게 바꿀까요?</b>${p.map(x => `<div>${esc(nm(x.k))} · ${W[x.act]}${x.act !== 'del' && x.k !== 'enlist' ? ` (${x.min ? x.min + '분 전' : '정시'})` : ''}</div>`).join('')}<div class="row"><button class="btn blue" id="alok">적용</button><button class="btn ghost" id="alno">취소</button></div></div>`;
  $('almsg').dataset.plan = JSON.stringify(p);
});
const delIds = async ids => { const left = []; for (const id of ids) { try { await A.mcp.callTool(A.CAL, 'delete_event', {eventId:id, notificationLevel:'NONE'}); } catch (e) { if (!(e && e.code === 'tool_error' && /not.?found|404|deleted/i.test(e.message || ''))) left.push(id); } } return left; };
const setItem = (k, v) => { const I = {...(A.get('alerts').items || {})}; if (v) I[k] = v; else delete I[k]; A.S.alerts = {items:I}; A.save('alerts'); };
const applyOne = async (x, errs) => {
  const a = ALERTS.find(y => y.k === x.k), cur = (A.get('alerts').items || {})[x.k];
  if (x.act !== 'add' && cur) { const left = await delIds(cur.ids || []); if (left.length) { setItem(x.k, {...cur, ids:left}); errs.push(a.n + ': 일부를 지우지 못했어요'); return; } setItem(x.k, null); }
  if (x.act === 'del') return;
  const ids = [];
  for (const inp of inputs(a, x.min)) { const r = await A.mcp.callTool(A.CAL, 'create_event', inp); const id = A.idOf(r && r.payload); if (id) ids.push(id); else errs.push(a.n + ': 만들었지만 앱에서 끌 수 없어요. 캘린더에서 "[비서]" 일정을 직접 지워 주세요'); }
  setItem(x.k, {ids, min:x.min});
};
$('almsg').addEventListener('click', async e => {
  if (e.target.id === 'alno') { $('almsg').innerHTML = ''; dirty = false; render(); return; }
  if (e.target.id !== 'alok' || busy) return;
  const p = JSON.parse($('almsg').dataset.plan || '[]'), errs = []; busy = true; $('alapply').disabled = true;
  $('almsg').innerHTML = '<div class="note">적용하는 중… 창을 닫지 말아 주세요.</div>';
  for (const x of p) {
    $('alstat').textContent = ALERTS.find(a => a.k === x.k).n + ' 처리 중';
    try { await applyOne(x, errs); }
    catch (err) { errs.push(ALERTS.find(a => a.k === x.k).n + ': ' + A.writeErr(err, '알림')); if (A.DENY.includes(err && err.code)) break; }
  }
  busy = false; dirty = false; $('alstat').textContent = ''; A.refreshCal();
  $('almsg').innerHTML = errs.length ? `<div class="note">${errs.map(esc).join('<br>')}</div>` : '<div class="note">적용했어요. 휴대폰 Google 캘린더 앱에서 알림이 울려요.</div>';
  render();
});
}
