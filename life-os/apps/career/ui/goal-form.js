// Add or edit one goal: level, title, why, period, parent, key results (quarter), cert links.

import { confirmButton, guard, h, mount, showMessage } from '../../../shared/dom.js';
import { addGoal, removeGoal, snapshot, updateGoal } from '../data/repo.js';
import { certBadge } from '../logic/certs.js';
import { APP_ID, HORIZON_LABELS, HORIZON_YEARS, HORIZONS, KNOWLEDGE_CERTS_URL, LIMITS } from '../logic/constants.js';
import { nextQuarter, quarterLabel, quarterOf } from '../logic/dates.js';
import { parentCandidates } from '../logic/goals.js';
import { card, linkButton, numberField, selectField, textArea, textField } from './parts.js';

const QUARTERS_AHEAD = 4;

function periodField(horizon, value, today) {
  if (horizon === 'quarter') {
    const quarters = [quarterOf(today)];
    while (quarters.length < QUARTERS_AHEAD) quarters.push(nextQuarter(quarters.at(-1)));
    if (value && !quarters.includes(value)) quarters.unshift(value);
    return selectField({ label: '분기', name: 'period', value: value ?? quarters[0], options: quarters.map((q) => [q, quarterLabel(q)]) });
  }
  const year = Number(today.slice(0, 4));
  return numberField({ label: '목표 연도', name: 'period', value: value ?? year + HORIZON_YEARS[horizon], unit: '년', min: LIMITS.year[0], max: LIMITS.year[1] });
}

function krEditor(goal) {
  const rows = Array.from({ length: LIMITS.keyResults }, (_, i) => {
    const kr = goal?.keyResults[i];
    const title = textField({ label: `핵심 결과 ${i + 1}`, name: `kr-title-${i}`, value: kr?.title ?? '', maxlength: LIMITS.title, placeholder: i === 0 ? '예: 기출 5회독' : '' });
    const target = numberField({ label: '목표 수치', name: `kr-target-${i}`, value: kr?.target ?? '', step: 'any', min: LIMITS.krTarget[0] });
    const unit = textField({ label: '단위', name: `kr-unit-${i}`, value: kr?.unit ?? '', maxlength: LIMITS.unit, placeholder: '회' });
    return { id: kr?.id ?? null, element: h('div', { class: 'kr-row' }, title.wrap, h('div', { class: 'two-col' }, target.wrap, unit.wrap)), title, target, unit };
  });
  return {
    element: h('fieldset', { class: 'field' }, h('legend', { text: '핵심 결과 (숫자로 재는 것, 최대 3개)' }), ...rows.map((r) => r.element),
      h('p', { class: 'hint', text: '진척을 기록할 때 수치를 더하면 달성률과 페이스가 계산된다. 비우면 할 일 완료율로 잰다.' })),
    read: () => rows.map((r) => ({ id: r.id, title: r.title.input.value, target: r.target.input.value, unit: r.unit.input.value })),
  };
}

function certPicker(certs, selected, today) {
  if (certs.length === 0) {
    return h('p', { class: 'hint' }, '연결할 자격증이 없다. ', h('a', { href: KNOWLEDGE_CERTS_URL, text: '지식 앱에서 추가' }));
  }
  const boxes = certs.map((c) => h('input', { type: 'checkbox', value: c.id, checked: selected.includes(c.id), id: `cert-${c.id}` }));
  const element = h('fieldset', { class: 'field' }, h('legend', { text: '연결할 자격증' }),
    certs.map((c, i) => h('label', { class: 'check', for: `cert-${c.id}` }, boxes[i], h('span', { text: `${c.name} · ${certBadge(c, today)}` }))));
  element.read = () => boxes.filter((b) => b.checked).map((b) => b.value);
  return element;
}

function horizonSwitch(current, parentId) {
  return h('div', { class: 'toggle-row', role: 'group', 'aria-label': '목표 단계' }, HORIZONS.map((hz) => h('a', {
    href: `#/goals/new/${hz}${parentId ? `/${parentId}` : ''}`, class: 'toggle btn', 'aria-current': hz === current ? 'true' : null, text: HORIZON_LABELS[hz],
  })));
}

/**
 * @param {HTMLElement} main
 * @param {{today: string, refresh: () => void, go: (hash: string) => void}} ctx
 * @param {{mode: 'new'|'edit', horizon: string|null, parentId: string|null, id: string|null}} route
 */
export function renderGoalForm(main, ctx, route) {
  const data = snapshot();
  const goal = route.mode === 'edit' ? data.goals.find((g) => g.id === route.id) : null;
  if (route.mode === 'edit' && !goal) {
    mount(main, card('목표', h('p', { class: 'hint', text: '없는 목표다.' }), linkButton('#/goals', '목표로')));
    return;
  }
  const horizon = goal?.horizon ?? (HORIZONS.includes(route.horizon) ? route.horizon : 'quarter');
  const title = textField({ label: `${HORIZON_LABELS[horizon]} 목표`, name: 'goal-title', value: goal?.title, maxlength: LIMITS.title, required: true });
  const why = textArea({ label: '왜 (선택)', name: 'why', value: goal?.why, maxlength: LIMITS.why, placeholder: '흔들릴 때 다시 읽을 한 줄' });
  const period = periodField(horizon, goal?.period, ctx.today);
  const parents = parentCandidates(data.goals.filter((g) => g.id !== goal?.id), horizon);
  const parent = horizon === 'y5' ? null : selectField({
    label: '상위 목표', name: 'parent', value: goal?.parentId ?? route.parentId ?? parents[0]?.id ?? '',
    options: [['', '연결 없음'], ...parents.map((p) => [p.id, `[${HORIZON_LABELS[p.horizon]}] ${p.title}`])],
  });
  const krs = horizon === 'quarter' ? krEditor(goal) : null;
  const certs = certPicker(data.certs, goal?.certIds ?? [], ctx.today);

  const save = guard(APP_ID, () => {
    const input = {
      horizon, title: title.input.value, why: why.input.value, period: period.input.value,
      parentId: parent?.input.value || null, keyResults: krs ? krs.read() : [], certIds: certs.read ? certs.read() : goal?.certIds ?? [],
    };
    if (goal) updateGoal(goal.id, input, ctx.today);
    else addGoal(input, ctx.today);
    showMessage(goal ? '목표 수정' : `${HORIZON_LABELS[horizon]} 목표 추가`, 'success');
    ctx.go('#/goals');
  });

  mount(main,
    card(goal ? '목표 수정' : '목표 추가',
      goal ? null : horizonSwitch(horizon, route.parentId),
      title.wrap, why.wrap, period.wrap, parent?.wrap ?? null, krs?.element ?? null, certs,
      h('div', { class: 'button-row' },
        h('button', { type: 'button', class: 'primary', text: '저장', onclick: save }),
        linkButton('#/goals', '취소')),
      goal ? confirmButton('목표 삭제', '한 번 더 누르면 지운다', () => {
        removeGoal(goal.id);
        showMessage('목표를 지웠다', 'success');
        ctx.go('#/goals');
      }, { appId: APP_ID }) : null));
  title.input.focus();
}
