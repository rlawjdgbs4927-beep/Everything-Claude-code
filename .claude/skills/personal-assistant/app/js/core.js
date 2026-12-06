/* core: shared helpers, profile data, per-user store with live sync, routing, toasts */
{
const A = window.A = {};
A.$ = id => document.getElementById(id);
A.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
A.pad = n => String(n).padStart(2, '0');
A.dkey = d => d.getFullYear() + '-' + A.pad(d.getMonth() + 1) + '-' + A.pad(d.getDate());
A.mins = t => { const [a, b] = t.split(':'); return +a * 60 + +b; };
A.dayStart = k => { const [a, b, c] = k.split('-'); return new Date(+a, b - 1, +c); };
A.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
A.hm = d => A.pad(d.getHours()) + ':' + A.pad(d.getMinutes());
A.nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
A.WD = '일월화수목금토';
A.won = n => Math.round(n).toLocaleString('ko-KR') + '원';
A.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
A.clone = o => JSON.parse(JSON.stringify(o));
A.TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch (e) { return 'Asia/Seoul'; } })();
A.ENLIST = new Date(2027, 0, 26);
A.dday = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((A.ENLIST - t) / 864e5); };
A.ddayText = () => { const d = A.dday(); return d > 0 ? 'D-' + d : d === 0 ? 'D-DAY' : 'D+' + (-d); };
A.fmtDay = k => { const d = A.dayStart(k); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${A.WD[d.getDay()]}요일`; };

/* ---------- routine (profile.md) ---------- */
A.ROUTINE = [
  {id:'wake', t:'05:00', n:'기상 · 공복 유산소', m:45},
  {id:'shower', t:'05:45', n:'샤워'},
  {id:'ready', t:'06:20', n:'나갈 준비'},
  {id:'bf', t:'07:00', n:'아침', d:'그릭요거트 · 블루베리 · 바나나 · 단백질 쉐이크'},
  {id:'am', t:'09:00', n:'공부 · 일 · 독서', f:1, m:240},
  {id:'lunch', t:'13:00', n:'점심', d:'닭가슴살 2개 · 밥 · 계란 또는 고기'},
  {id:'pm', t:'13:30', n:'공부 · 일 · 독서', f:1, m:270},
  {id:'gym', t:'18:00', n:'운동 (헬스)', d:'단백질 우유', m:90},
  {id:'dinner', t:'20:00', n:'저녁', d:'닭가슴살 2개 · 밥 · 계란 또는 고기'}
];
A.WORK = {5:['18:30','22:00'], 6:['17:00','22:00'], 0:['18:00','20:00']};
A.WORK_END = '2026-12-31';
A.GYM_ON_WORK = {5:'16:00', 6:'15:00', 0:'16:00'};
A.routineFor = k => {
  const dt = A.dayStart(k), w = k <= A.WORK_END && A.WORK[dt.getDay()];
  if (!w) return A.ROUTINE;
  const ws = A.mins(w[0]), we = A.mins(w[1]), g = A.GYM_ON_WORK[dt.getDay()];
  const moved = A.ROUTINE.map(r => r.id === 'gym' ? {...r, t:g, d:'단백질 우유 · 알바 날이라 앞당김'} : r.id === 'pm' ? {...r, m:A.mins(g) - A.mins(r.t)} : r);
  const base = moved.map(r => { const s = A.mins(r.t), e = s + (r.m || 30); return s < we && e > ws ? {...r, clash:1} : r; });
  return [...base, {id:'work', t:w[0], n:'알바', d:w[0] + '–' + w[1] + ' · 12월까지', work:1}].sort((x, y) => A.mins(x.t) - A.mins(y.t));
};

/* ---------- store: one private collection per person, live across devices ---------- */
const PREP = ['여행지와 날짜 정하기','교통 · 숙소 예약','입영 통지서 내용 확인','신분증 · 입영 준비물 챙기기','미국 주식 포지션 정리 (입대 중 보유 계획 세우기)','휴대폰 요금제 확인','가족 · 친구와 시간 보내기','군대에서 읽을 책 고르기','군대에서 딸 자격증 정하기'];
const BLANK = {
  chat:{items:[]}, books:{items:[], stage:'경제'}, trades:{items:[]}, foods:{items:[]}, alerts:{items:{}},
  prep:{items:PREP.map(t => ({t, done:false})), trip:{}},
  tasks:{items:[]}, notes:{items:[]}, people:{items:[]}, expenses:{items:[]}
};
A.dayKey = A.dkey(new Date());
A.S = {};
A.fresh = k => A.clone(k.startsWith('day-') ? {checks:{}, focus:{}, memo:'', good:'', bad:'', next:''} : (BLANK[k] || {}));
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('pa:' + k) || 'null'); localStorage.setItem('pa:' + k, JSON.stringify(v)); } catch (e) { return null; } };
A.get = k => { if (!A.S[k]) A.S[k] = {...A.fresh(k), ...(ls(k) || {})}; return A.S[k]; };
A.day = () => A.get('day-' + A.dayKey);
A.col = null;
const timers = {}, chains = {};
A.setSync = t => { A.$('sync').textContent = t; };
A.save = k => {
  ls(k, A.S[k]);
  if (!A.col) return;
  clearTimeout(timers[k]);
  timers[k] = setTimeout(() => {
    delete timers[k];
    const body = A.clone(A.S[k]);
    chains[k] = (chains[k] || Promise.resolve()).then(() => A.col.doc(k).set(body)).catch(e => {
      A.setSync(e && e.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요' : '저장 실패 · 이 기기에는 남아 있어요');
    });
  }, 500);
};
A.update = (k, fn) => { A.S[k] = fn(A.clone(A.get(k))); A.save(k); A.render(); };
A.connect = (db, uid) => {
  A.col = db.collection('data/users/' + uid);
  let first = true;
  const t = setTimeout(() => A.setSync('서버에 닿지 않아요 · 이 기기 기록을 보여 드려요'), 10000);
  A.col.onSnapshot(snap => {
    for (const d of snap.docs) {
      if (timers[d.id]) continue;
      A.S[d.id] = {...A.fresh(d.id), ...A.clone(d.data() || {})};
      ls(d.id, A.S[d.id]);
    }
    if (first && !snap.metadata.fromCache) {
      first = false; clearTimeout(t);
      const have = new Set(snap.docs.map(d => d.id));
      for (const k of Object.keys(A.S)) if (!have.has(k) && ls(k)) A.save(k);
    }
    if (!snap.metadata.fromCache) { clearTimeout(t); A.setSync('실시간 동기화 중'); }
    A.render();
  }, () => { clearTimeout(t); A.setSync('동기화가 끊겼어요 · 이 기기에 저장 중'); });
};

/* ---------- render bus ---------- */
A.renders = [];
A.onRender = fn => A.renders.push(fn);
A.render = () => { for (const f of A.renders) { try { f(); } catch (e) { console.error(e); } } };
A.kept = (id, v) => { const el = A.$(id); if (el && document.activeElement !== el) el.value = v ?? ''; };

/* ---------- toasts ---------- */
A.toast = (msg, action) => {
  const el = document.createElement('div');
  el.className = 'toast';
  const span = document.createElement('span'); span.textContent = msg; el.appendChild(span);
  const b = document.createElement('button');
  b.textContent = action ? action.label : '닫기';
  b.addEventListener('click', () => { if (action) action.run(); el.remove(); });
  el.appendChild(b);
  A.$('toasts').appendChild(el);
  setTimeout(() => el.remove(), action ? 9000 : 6000);
};

/* ---------- routing: #view or #view-sub ---------- */
A.VIEWS = ['home','chat','cal','work','life'];
A.subs = {work:'tasks', life:'money'};
A.route = () => {
  const [v0, s0] = location.hash.slice(1).split('-');
  const v = A.VIEWS.includes(v0) ? v0 : 'home';
  if (s0 && A.subs[v] !== undefined) A.subs[v] = s0;
  for (const x of A.VIEWS) A.$('v-' + x).hidden = x !== v;
  A.$('fig').hidden = v !== 'home';
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('on', a.dataset.v === v);
  for (const [view, sub] of Object.entries(A.subs)) {
    for (const el of A.$('v-' + view).querySelectorAll('.sub-v')) el.hidden = el.id !== 's-' + sub;
    for (const c of A.$('v-' + view).querySelectorAll('.chips.sub .chip')) c.classList.toggle('on', c.dataset.s === sub);
  }
  A.view = v;
  A.$('main').scrollTop = 0;
  A.render();
};
for (const id of ['worksub','lifesub']) A.$(id).addEventListener('click', e => {
  const c = e.target.closest('[data-s]'); if (!c) return;
  location.hash = (id === 'worksub' ? 'work-' : 'life-') + c.dataset.s;
});
addEventListener('hashchange', A.route);
}
