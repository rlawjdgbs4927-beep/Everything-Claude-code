/* calendar: live Google Calendar (2 weeks back to 6 weeks ahead), week/month views, add event, phone reminders */
{
const A = window.A, $ = A.$, esc = A.esc;
const CAL = A.CAL = 'Google Calendar';
A.events = null;
let mode = 'week', sel = A.dayKey, unwatch = null, pending = null, calCode = null;

const pd = v => { if (!v || typeof v !== 'string') return null; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return A.dayStart(v); const d = new Date(v); return isNaN(d) ? null : d; };
const norm = p => {
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return []; } }
  const arr = Array.isArray(p) ? p : (p && (p.events || p.items)) || [];
  return arr.map(e => {
    const s = e.start && typeof e.start === 'object' ? (e.start.dateTime || e.start.date) : (e.startTime || e.start);
    const en = e.end && typeof e.end === 'object' ? (e.end.dateTime || e.end.date) : (e.endTime || e.end);
    const link = typeof e.htmlLink === 'string' && e.htmlLink.startsWith('https://') ? e.htmlLink : '';
    return {id:String(e.id || ''), t:String(e.summary || e.title || '(제목 없음)'), s:pd(s), e:pd(en), allDay:!!(e.allDay || (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s))), loc:String(e.location || ''), link};
  }).filter(x => x.s);
};
A.evOn = k => {
  if (!A.events) return [];
  const a = A.dayStart(k), b = A.addDays(a, 1);
  return A.events.filter(e => { const en = e.e || e.s; return e.s < b && (en > a || +e.s === +a); }).sort((x, y) => (y.allDay - x.allDay) || (x.s - y.s));
};
A.evTime = e => e.allDay ? '하루 종일' : A.hm(e.s) + (e.e ? '–' + A.hm(e.e) : '');
const evHtml = e => `<div class="ev"><span class="t">${esc(A.evTime(e))}</span><div><div class="n">${esc(e.t)}</div>${e.loc ? `<div class="d">${esc(e.loc)}</div>` : ''}${e.link ? `<a class="d" href="${esc(e.link)}" target="_blank" rel="noopener">Google 캘린더에서 열기</a>` : ''}</div></div>`;

A.CALMSG = {needs_reauth:'연결이 만료됐어요. claude.ai 설정 → 커넥터에서 다시 연결해 주세요.', server_not_connected:'연결되어 있지 않아요. claude.ai 설정 → 커넥터에서 추가해 주세요.', selection_required:'같은 커넥터가 여러 개예요. 화면에 뜨는 창에서 하나를 골라 주세요.', blocked_by_policy:'조직 정책으로 이 페이지에서 쓸 수 없어요.', not_in_manifest:'이 페이지에서 사용이 허용되지 않았어요.', approval_required:'허용이 필요해요.'};
A.DENY = ['needs_reauth','server_not_connected','selection_required','blocked_by_policy','not_in_manifest','approval_required','not_granted','capability_disabled','capability_removed'];

const listInput = () => { const a = A.addDays(A.dayStart(A.dayKey), -14); return {startTime:A.dkey(a) + 'T00:00:00', endTime:A.dkey(A.addDays(a, 56)) + 'T00:00:00', orderBy:'startTime', pageSize:250, timeZone:A.TZ}; };
const onData = res => {
  A.events = norm(res && res.payload).filter(e => !e.t.startsWith('[비서]')); calCode = null; $('calerr').innerHTML = '';
  const at = res && res.cache ? new Date(res.cache.storedAt) : new Date();
  $('calstat').textContent = `${A.hm(at)}에 불러옴 · 5분마다 새로 확인`; A.render();
};
const onErr = e => {
  const c = e && e.code; calCode = c;
  if (A.DENY.includes(c)) A.events = null;
  $('calerr').innerHTML = `<div class="note">Google 캘린더: ${esc(A.CALMSG[c] || '잠시 연결이 안 돼요. 새로고침을 눌러 주세요.')}${c === 'approval_required' || c === 'not_in_manifest' ? ' <button class="btn ghost sm" id="calallow">허용하기</button>' : ''}</div>`;
  $('calstat').textContent = A.events ? '마지막으로 불러온 일정을 보여 드려요' : ''; A.render();
};
A.watchCal = () => {
  if (!A.mcp) return; if (unwatch) unwatch();
  unwatch = A.mcp.watchTool(CAL, 'list_events', listInput(), ev => ev.type === 'data' ? onData(ev.result) : onErr(ev.error), {refetchInterval:300000});
};
A.refreshCal = () => { if (!A.mcp) return; A.mcp.invalidate(CAL, 'list_events').catch(() => {}); };

/* create with the person's own confirmation; used by the form and by the assistant */
A.createEvent = async v => { const r = await A.mcp.callTool(CAL, 'create_event', v); A.refreshCal(); return r; };
A.evInputFrom = ({summary, date, start, end, allDay, location, reminder}) => {
  if (!summary) return '제목이 필요해요.'; if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return '날짜가 필요해요.';
  const extra = {...(location ? {location} : {}), ...(reminder === 'none' ? {useDefaultReminders:false} : reminder !== '' && reminder != null ? {overrideReminders:[{method:'popup', minutes:+reminder}]} : {})};
  if (allDay) return {summary, startTime:date + 'T00:00:00', endTime:A.dkey(A.addDays(A.dayStart(date), 1)) + 'T00:00:00', allDay:true, timeZone:A.TZ, ...extra};
  if (!start || !end) return '시작과 끝 시간이 필요해요.'; if (end <= start) return '끝 시간이 시작보다 늦어야 해요.';
  return {summary, startTime:date + 'T' + start + ':00', endTime:date + 'T' + end + ':00', timeZone:A.TZ, ...extra};
};
A.evSummary = v => { const d = A.dayStart(v.startTime.slice(0, 10)); return `${esc(v.summary)}<div class="small">${A.fmtDay(A.dkey(d))} · ${v.allDay ? '하루 종일' : esc(v.startTime.slice(11, 16) + '–' + v.endTime.slice(11, 16))}${v.location ? ' · ' + esc(v.location) : ''}</div>`; };

const gridWeek = () => {
  const base = A.dayStart(A.dayKey);
  return `<div class="days">${[0,1,2,3,4,5,6].map(i => { const d = A.addDays(base, i), k = A.dkey(d), n = A.evOn(k).length;
    return `<button class="dchip${k === sel ? ' on' : ''}" data-d="${k}"><small>${i === 0 ? '오늘' : A.WD[d.getDay()]}</small><b>${d.getDate()}</b><i class="dot${n ? '' : ' none'}"></i></button>`; }).join('')}</div>`;
};
const gridMonth = () => {
  const s = A.dayStart(sel), first = new Date(s.getFullYear(), s.getMonth(), 1), start = A.addDays(first, -first.getDay());
  let h = `<div class="row between"><button class="btn ghost sm" data-mv="-1">이전 달</button><b>${s.getFullYear()}년 ${s.getMonth() + 1}월</b><button class="btn ghost sm" data-mv="1">다음 달</button></div><div class="month">`;
  h += [...A.WD].map(w => `<span class="wd">${w}</span>`).join('');
  for (let i = 0; i < 42; i++) { const d = A.addDays(start, i), k = A.dkey(d), n = A.evOn(k).length;
    h += `<button data-d="${k}" class="${d.getMonth() !== s.getMonth() ? 'out ' : ''}${k === A.dayKey ? 'today ' : ''}${k === sel ? 'on' : ''}">${d.getDate()}<i class="dot${n ? '' : ' none'}"></i></button>`; }
  return h + '</div><p class="small">캘린더는 앞으로 6주, 지난 2주까지 불러와요.</p>';
};
const renderCal = () => {
  if (A.view !== 'cal') return;
  $('calgrid').innerHTML = mode === 'week' ? gridWeek() : gridMonth();
  const ev = A.evOn(sel), rows = ev.map(e => ({m:e.allDay ? -1 : (A.dkey(e.s) === sel ? e.s.getHours() * 60 + e.s.getMinutes() : 0), h:evHtml(e)}));
  if ($('showrt').checked) for (const r of A.routineFor(sel)) rows.push({m:A.mins(r.t) + .5, h:r.work ? `<div class="rt work"><span class="t">${esc(r.d.split(' ')[0])}</span><span>알바</span></div>` : `<div class="rt"><span class="t">${r.t}</span><span>${esc(r.n)}${r.clash ? ' · 알바와 겹침' : ''}</span></div>`});
  rows.sort((a, b) => a.m - b.m);
  $('dayview').innerHTML = `<h2>${A.fmtDay(sel)}</h2>` + (A.events === null && !calCode ? '<p class="small">불러오는 중…</p>' : '') + (A.events && !ev.length ? '<p class="small">캘린더 일정이 없어요.</p>' : '') + rows.map(r => r.h).join('');
  if (!$('evd').value) $('evd').value = sel;
  $('evs').disabled = $('eve').disabled = $('evall').checked;
};
A.onRender(renderCal);

$('calmode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; for (const x of $('calmode').children) x.classList.toggle('on', x === b); renderCal(); });
$('calgrid').addEventListener('click', e => {
  const b = e.target.closest('[data-d]'), mv = e.target.closest('[data-mv]');
  if (b) { sel = b.dataset.d; $('evd').value = sel; renderCal(); }
  if (mv) { const s = A.dayStart(sel); sel = A.dkey(new Date(s.getFullYear(), s.getMonth() + +mv.dataset.mv, 1)); renderCal(); }
});
$('showrt').addEventListener('change', renderCal);
$('evall').addEventListener('change', renderCal);
$('calref').addEventListener('click', () => { if (!A.mcp) return; $('calstat').textContent = '불러오는 중…'; A.mcp.callTool(CAL, 'list_events', listInput(), {cache:{refresh:true, staleTime:0, gcTime:300000}}).then(onData, onErr); });
$('calerr').addEventListener('click', e => { if (e.target.id === 'calallow' && A.mcp) A.mcp.callTool(CAL, 'list_events', listInput()).then(r => { onData(r); A.watchCal(); }, onErr); });

$('evf').addEventListener('submit', e => {
  e.preventDefault();
  const v = A.evInputFrom({summary:$('evt').value.trim(), date:$('evd').value, start:$('evs').value, end:$('eve').value, allDay:$('evall').checked, location:$('evl').value.trim(), reminder:$('evr').value});
  if (typeof v === 'string') { $('evmsg').innerHTML = `<div class="note">${esc(v)}</div>`; return; }
  if (!A.mcp) { $('evmsg').innerHTML = '<div class="note">이 화면에서는 캘린더를 쓸 수 없어요.</div>'; return; }
  pending = v;
  $('evmsg').innerHTML = `<div class="note confirm"><b>이렇게 추가할까요?</b><div>${A.evSummary(v)}</div><div class="row"><button class="btn blue" id="evok">추가</button><button class="btn ghost" id="evno">취소</button></div></div>`;
});
$('evmsg').addEventListener('click', async e => {
  if (e.target.id === 'evno') { pending = null; $('evmsg').innerHTML = ''; return; }
  if (e.target.id !== 'evok' || !pending) return;
  const v = pending; pending = null; e.target.disabled = true;
  try { await A.createEvent(v); $('evmsg').innerHTML = '<div class="note">캘린더에 추가했어요.</div>'; $('evt').value = ''; $('evl').value = ''; }
  catch (err) { $('evmsg').innerHTML = `<div class="note">${esc(A.writeErr(err, '일정'))}</div>`; }
});
A.writeErr = (err, what) => {
  const c = err && err.code;
  if (c === 'tool_error') return what + ' 처리를 거절당했어요: ' + (err.message || '');
  if (c === 'server_unavailable' || c === 'upstream_error' || c === 'cancelled') return what + '이(가) 처리됐는지 확실하지 않아요. 새로고침해서 확인한 뒤 다시 시도해 주세요.';
  if (c === 'approval_required') return '허용이 필요해요. 다시 눌러서 허용해 주세요.';
  return A.CALMSG[c] || '처리하지 못했어요.';
};
}
