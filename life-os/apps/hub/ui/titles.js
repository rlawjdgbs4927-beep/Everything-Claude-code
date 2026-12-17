// Level, featured title, personal records and every title with its progress.

import { guard, h, mount, progressBar, showMessage } from '../../../shared/dom.js';
import { APP_ID } from '../logic/constants.js';
import { formatKoreanDate, formatShortDate } from '../logic/dates.js';
import { rankName } from '../logic/level.js';
import { personalBests } from '../logic/report.js';
import { saveSettings } from '../data/repo.js';
import { card, dayHref, stat } from './parts.js';

const GROUPS = [
  ['streak', '연속 기록'], ['feat', '위업'], ['total', '누적'], ['level', '레벨'], ['app', '앱 만점 연속'],
];
const RECENT_DAYS = 14;

function levelCard(model) {
  const { level } = model;
  const recent = model.finalDays.slice(-RECENT_DAYS);
  const pace = recent.length ? recent.reduce((sum, d) => sum + d.total, 0) / recent.length : 0;
  const eta = pace > 0 ? `지금 속도(하루 ${Math.round(pace)} XP)면 약 ${Math.ceil(level.toNext / pace)}일` : '기록을 쌓아라';
  return h('section', { class: 'hero', 'aria-label': '레벨' },
    h('p', { class: 'hero-kicker', text: rankName(level.level) }),
    h('div', { class: 'hero-score pass' },
      h('span', { class: 'unit', text: 'Lv' }), h('span', { class: 'big num', text: `${level.level}` })),
    progressBar(level.ratio, `레벨 ${level.level + 1}까지 ${level.toNext} XP`),
    h('p', { class: 'hero-sub', text: `누적 ${level.xp.toLocaleString('ko-KR')} XP · 다음 레벨까지 ${level.toNext.toLocaleString('ko-KR')} XP · ${eta}` }));
}

function featuredPicker(model, refresh) {
  const earned = model.titles.filter((t) => t.done);
  if (earned.length === 0) return null;
  const select = h('select', { id: 'featured', class: 'select' },
    h('option', { value: '', text: '없음' }),
    earned.map((t) => h('option', { value: t.id, text: t.name, selected: t.id === model.settings.featuredTitle })));
  select.addEventListener('change', guard(APP_ID, () => {
    saveSettings({ featuredTitle: select.value || null });
    showMessage(select.value ? '대표 칭호를 바꿨다.' : '대표 칭호를 뺐다.', 'success');
    refresh();
  }));
  return card('대표 칭호', h('label', { for: 'featured', text: '오늘 화면에 걸 칭호' }), select);
}

function bestsCard(model) {
  const b = personalBests(model.history);
  return card('기록실', h('dl', { class: 'bests' },
    stat('최장 연속', `${b.longestStreak}일`),
    stat('최고 점수', b.bestDay ? `${b.bestDay.total}점` : '–', b.bestDay ? formatShortDate(b.bestDay.date) : ''),
    stat('최고 주', b.bestWeek ? `${b.bestWeek.average}점` : '–', b.bestWeek ? `${formatShortDate(b.bestWeek.start)} 주` : ''),
    stat('통과율', `${b.passRate}%`, `${b.passDays}/${b.judgedDays}일`),
    stat('앱 만점', `${b.perfectAppDays}회`),
    stat('획득 칭호', `${model.titles.filter((t) => t.done).length}/${model.titles.length}`)),
    b.bestDay ? h('a', { class: 'text-link', href: dayHref(b.bestDay.date), text: `최고의 날 보기 (${formatKoreanDate(b.bestDay.date)})` }) : null);
}

function titleItem(title) {
  return h('li', { class: `title-item ${title.done ? 'earned' : ''}` },
    h('div', { class: 'title-head' },
      h('strong', { class: 'title-name', text: title.name }),
      h('span', { class: title.done ? 'tag pass' : 'tag', text: title.done ? `획득 ${formatShortDate(title.earnedOn)}` : '잠김' })),
    h('p', { class: 'title-desc', text: title.desc }),
    title.done ? null : [
      progressBar(title.ratio, `${title.name} 진행도`),
      h('p', { class: 'title-progress num', text: `${Math.min(title.value, title.target)} / ${title.target}` }),
    ]);
}

function groupCard([group, label], titles) {
  const list = titles.filter((t) => t.group === group);
  const done = list.filter((t) => t.done).length;
  const items = h('ul', { class: 'title-list' }, list.map(titleItem));
  if (group !== 'app') return card(`${label} ${done}/${list.length}`, items);
  return h('details', { class: 'card' }, h('summary', { class: 'card-title', text: `${label} ${done}/${list.length}` }), items);
}

/**
 * @param {HTMLElement} main
 * @param {any} model
 * @param {() => void} refresh
 */
export function renderTitles(main, model, refresh) {
  mount(main,
    levelCard(model),
    featuredPicker(model, refresh),
    bestsCard(model),
    GROUPS.map((group) => groupCard(group, model.titles)),
    h('p', { class: 'hint', text: '칭호는 마감 확정된 날로만 판정한다. 한 번 얻은 칭호는 사라지지 않는다.' }));
}
