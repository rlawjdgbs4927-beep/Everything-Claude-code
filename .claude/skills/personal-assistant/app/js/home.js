/* home: greeting, day arc, briefing, at-a-glance stats, merged timeline, urgent tasks, memo, review */
{
const A = window.A, $ = A.$, esc = A.esc;
const DAY0 = 300, DAY1 = 1320;
const svg = $('arc');

const greet = () => { const h = new Date().getHours(); return h < 5 ? '늦은 밤이에요' : h < 11 ? '좋은 아침이에요' : h < 17 ? '좋은 오후예요' : '좋은 저녁이에요'; };

const drawArc = () => {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
  const by = H - 26, rx = Math.min(W / 2 - 26, 320), ry = Math.min(by - 18, rx), cx = W / 2;
  const pt = f => [cx - rx * Math.cos(Math.PI * f), by - ry * Math.sin(Math.PI * f)];
  const fn = Math.max(0, Math.min(1, (A.nowMin() - DAY0) / (DAY1 - DAY0)));
  const [sx, sy] = pt(fn), D = A.day();
  let h = `<defs><radialGradient id="g"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#ff8a3d"/></radialGradient></defs>`;
  h += `<path d="M${cx - rx},${by} A${rx},${ry} 0 0 1 ${cx + rx},${by}" fill="none" stroke="var(--line)" stroke-width="6" stroke-linecap="round"/>`;
  if (fn > 0) h += `<path d="M${cx - rx},${by} A${rx},${ry} 0 0 1 ${sx},${sy}" fill="none" stroke="var(--dawn)" stroke-width="6" stroke-linecap="round"/>`;
  h += `<line x1="${cx - rx - 14}" x2="${cx + rx + 14}" y1="${by}" y2="${by}" stroke="var(--mute)" stroke-opacity=".35"/>`;
  for (const r of A.routineFor(A.dayKey)) {
    const [x, y] = pt((A.mins(r.t) - DAY0) / (DAY1 - DAY0)), c = r.work ? 'var(--sky)' : 'var(--dawn)';
    h += `<circle cx="${x}" cy="${y}" r="6" fill="${D.checks[r.id] ? c : 'var(--dawnbg)'}" stroke="${c}" stroke-width="2"/>`;
  }
  for (const e of (A.evOn ? A.evOn(A.dayKey) : [])) {
    if (e.allDay || A.dkey(e.s) !== A.dayKey) continue;
    const f = (e.s.getHours() * 60 + e.s.getMinutes() - DAY0) / (DAY1 - DAY0); if (f < 0 || f > 1) continue;
    const [x, y] = pt(f); h += `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" transform="rotate(45 ${x} ${y})" fill="var(--sky)"/>`;
  }
  h += `<g class="sunp" transform="translate(${sx},${sy})"><circle r="20" fill="#ffb23f" opacity=".22"/><circle r="12" fill="url(#g)"/></g>`;
  const fs = Math.max(34, Math.min(58, W / 7.5));
  h += `<text x="${cx}" y="${by - 8}" text-anchor="middle" font-family="Gowun Batang,serif" font-weight="700" font-size="${fs}" fill="var(--ink)">${A.ddayText()}</text>`;
  h += `<text x="${cx}" y="${by - fs - 10}" text-anchor="middle" font-size="13" fill="var(--mute)">입대까지</text>`;
  h += `<text x="${cx - rx}" y="${by + 20}" text-anchor="middle" font-size="13" fill="var(--mute)">05시</text><text x="${cx + rx}" y="${by + 20}" text-anchor="middle" font-size="13" fill="var(--mute)">22시</text>`;
  svg.innerHTML = h;
};
const ro = new ResizeObserver(drawArc); ro.observe(svg);

/* timeline = today's routine + today's calendar events, in time order */
A.timelineFor = k => {
  const rows = A.routineFor(k).map(r => ({m:A.mins(r.t), r}));
  for (const e of (A.evOn ? A.evOn(k) : [])) rows.push({m:e.allDay ? -1 : (A.dkey(e.s) === k ? e.s.getHours() * 60 + e.s.getMinutes() : 0), e});
  return rows.sort((a, b) => a.m - b.m);
};
const curRow = () => { let c = null; for (const x of A.timelineFor(A.dayKey)) if (x.m <= A.nowMin()) c = x; return c; };
const label = x => x.r ? x.r.n : x.e.t;

A.renderHead = () => {
  const n = new Date();
  $('hello').textContent = greet();
  $('date').textContent = `${n.getMonth() + 1}월 ${n.getDate()}일 ${A.WD[n.getDay()]}요일 · ${A.ddayText()}`;
  const T = A.timelineFor(A.dayKey), c = curRow(), nx = T.find(x => x.m > A.nowMin());
  $('nowtxt').innerHTML = c ? `지금 <b>${esc(label(c))}</b>${nx ? ` · 다음 ${A.pad(Math.floor(nx.m / 60))}:${A.pad(nx.m % 60)} ${esc(label(nx))}` : ''}` : `곧 <b>05:00 기상</b> · 푹 주무세요`;
  drawArc();
};

const renderStats = () => {
  const open = A.openTasks ? A.openTasks() : [], late = open.filter(t => t.due && t.due < A.dayKey).length;
  const evs = A.evOn ? A.evOn(A.dayKey).length : 0, mail = A.mailInfo ? A.mailInfo() : null, spend = A.monthSpend ? A.monthSpend() : 0;
  const s = [
    {h:'#cal', l:'오늘 일정', v:evs + '건'},
    {h:'#work-tasks', l:late ? '기한 지난 할 일' : '남은 할 일', v:(late || open.length) + '개', w:late > 0},
    {h:'#work-mail', l:'최근 메일', v:mail ? mail.count + '통' : '—', w:mail && mail.act > 0},
    {h:'#life-money', l:'이번 달 지출', v:A.won(spend)}
  ];
  $('stats').innerHTML = s.map(x => `<a class="stat${x.w ? ' warn' : ''}" href="${x.h}"><span class="small">${esc(x.l)}</span><b>${esc(x.v)}</b></a>`).join('');
};

const renderTimeline = () => {
  const D = A.day(), cur = curRow(), T = A.timelineFor(A.dayKey), R = T.filter(x => x.r);
  $('timeline').innerHTML = T.map(x => {
    if (x.e) return `<li class="item noc ev"><span class="t">${esc(A.evTime(x.e))}</span><div><div class="n">${esc(x.e.t)}</div>${x.e.loc ? `<div class="d">${esc(x.e.loc)}</div>` : ''}</div></li>`;
    const r = x.r;
    return `<li class="item${D.checks[r.id] ? ' done' : ''}${x === cur ? ' cur' : ''}${r.work ? ' work' : ''}"><span class="t">${r.t}</span><button class="chk" data-c="${r.id}" aria-label="${esc(r.n)} 완료" aria-pressed="${!!D.checks[r.id]}"></button><div><div class="n">${esc(r.n)}</div>${r.d ? `<div class="d">${esc(r.d)}</div>` : ''}${r.clash ? '<div class="clash">알바 시간과 겹쳐요 · 비서에게 조정을 물어보세요</div>' : ''}</div>${r.f ? `<input class="focus" type="text" id="f-${r.id}" data-f="${r.id}" placeholder="이 시간에 할 것" value="${esc(D.focus[r.id])}">` : ''}</li>`;
  }).join('');
  const done = R.filter(x => D.checks[x.r.id]).length;
  $('prog').textContent = `루틴 ${R.length}개 중 ${done}개 완료`;
  $('progbar').style.width = (done / R.length * 100) + '%';
  for (const k of ['memo','good','bad','next']) A.kept(k, D[k]);
};

const renderHomeTasks = () => {
  const list = (A.openTasks ? A.openTasks() : []).slice(0, 5);
  $('hometasks').innerHTML = list.length ? list.map(t => A.taskRow(t)).join('') : '<li class="small" style="padding:8px 0">급한 할 일이 없어요.</li>';
};

A.onRender(() => { A.renderHead(); if (A.view !== 'home') return; renderStats(); if (!$('timeline').contains(document.activeElement)) renderTimeline(); renderHomeTasks(); });

$('timeline').addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  A.update('day-' + A.dayKey, D => ({...D, checks:{...D.checks, [b.dataset.c]:!D.checks[b.dataset.c]}}));
});
$('timeline').addEventListener('input', e => {
  const f = e.target.dataset.f; if (!f) return;
  const D = A.day(); A.S['day-' + A.dayKey] = {...D, focus:{...D.focus, [f]:e.target.value}}; A.save('day-' + A.dayKey);
});
for (const k of ['memo','good','bad','next']) $(k).addEventListener('input', e => {
  A.S['day-' + A.dayKey] = {...A.day(), [k]:e.target.value}; A.save('day-' + A.dayKey);
});
$('quicktask').addEventListener('submit', e => {
  e.preventDefault(); const t = $('qt').value.trim(); if (!t) return;
  A.addTask({t, due:A.dayKey, pri:2}); $('qt').value = '';
});
$('hometasks').addEventListener('click', e => A.taskClick && A.taskClick(e));

/* briefing: Claude writes it, the voice reads it on request */
let lastBrief = '';
$('briefbtn').addEventListener('click', async () => {
  if (!A.sample) { $('brieftxt').textContent = '이 화면에서는 브리핑을 만들 수 없어요. claude.ai에서 열어 주세요.'; return; }
  $('briefbtn').disabled = true; $('brieftxt').textContent = '정리하는 중…';
  try {
    const res = await A.sample(A.context() + '\n\n지금 시각 기준으로 오늘 브리핑을 해줘. 6줄 이내: 지금 할 일, 남은 일정(캘린더+루틴), 급한 할 일, 답해야 할 메일, 지출 한 줄, 응원 한 줄. 마지막 줄은 좋은하루되세요.', {cache:false, onText:({text}) => { $('brieftxt').textContent = text; }});
    lastBrief = res.text; $('brieftxt').textContent = res.text; $('speakbtn').hidden = !A.tts;
  } catch (err) { $('brieftxt').textContent = err && err.code === 'rate_limited' ? '잠시 뒤에 다시 눌러 주세요.' : '브리핑을 만들지 못했어요. 다시 눌러 주세요.'; }
  $('briefbtn').disabled = false;
});
$('speakbtn').addEventListener('click', () => { if (A.tts && lastBrief) A.tts.speak(lastBrief).catch(() => {}); });

/* live in-app heads-up: 10 minutes before anything on today's timeline */
const warned = new Set();
A.tick = () => {
  const nm = A.nowMin();
  for (const x of A.timelineFor(A.dayKey)) {
    if (x.m < 0) continue;
    const key = A.dayKey + (x.r ? x.r.id : x.e.t + x.m), diff = x.m - nm;
    if (diff > 0 && diff <= 10 && !warned.has(key)) { warned.add(key); A.toast(`${diff}분 뒤 ${label(x)}`); }
  }
};
}
