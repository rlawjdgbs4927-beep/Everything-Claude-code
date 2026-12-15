// Home routine: bodyweight + one 5kg dumbbell + a doorway pull-up bar.
//
// Evidence used (see README in the app folder for links):
// - Hypertrophy is similar across loads when sets end near failure (Schoenfeld et al. 2017,
//   JSCR; network meta-analysis 2021) -> light loads/bodyweight work if taken to 0-3 RIR.
// - Going to absolute failure adds only a trivial extra effect (Refalo et al. 2023, Sports Med).
// - More weekly sets -> more growth, ~10 sets/muscle/week as a practical target
//   (Schoenfeld, Ogborn & Krieger 2016); twice a week beats once (Schoenfeld et al. 2016).
// - Push-ups match bench press for strength/hypertrophy at matched effort (Calatayud 2015;
//   Kikuchi & Nakazato 2017). Push-up load share of body mass: knees 0.49, hands on 60cm
//   box 0.41 / 30cm 0.55, floor 0.64, feet on 30cm box 0.70 / 60cm 0.74 (Wurm & Ebben).
// - Nordic hamstring curls lengthen biceps-femoris fascicles (eccentric training meta-analyses).
//
// type: 'bodyweight' -> kg = added load (the 5kg dumbbell), bw = share of body weight moved.
//       'dumbbell'   -> kg = dumbbell weight, capped at maxKg (only 5kg at home).
// bw values without a measured source are estimates and only feed the volume chart.
// reps = [min, max] double-progression range for that variant. perSide = reps counted per side.

export const HOME_MAX_KG = 5;

export const HOME_EXERCISES = Object.freeze({
  // Horizontal push (chest, triceps)
  'incline-push-up': { name: '손 의자 푸시업', type: 'bodyweight', bw: 0.45, reps: [8, 20], ladder: 'push', step: 5 },
  'push-up': { name: '푸시업', type: 'bodyweight', bw: 0.64, reps: [8, 20], ladder: 'push', step: 5 },
  'decline-push-up': { name: '발 의자 푸시업', type: 'bodyweight', bw: 0.72, reps: [8, 20], ladder: 'push', step: 5 },
  'archer-push-up': { name: '아처 푸시업', type: 'bodyweight', bw: 0.8, reps: [5, 12], ladder: 'push', step: 5, perSide: true },
  // Vertical push (shoulders)
  'pike-push-up': { name: '파이크 푸시업', type: 'bodyweight', bw: 0.6, reps: [6, 15], ladder: 'pike', step: 5 },
  'elevated-pike-push-up': { name: '발 의자 파이크 푸시업', type: 'bodyweight', bw: 0.7, reps: [6, 15], ladder: 'pike', step: 5 },
  'wall-hspu-negative': { name: '벽 물구나무 네거티브', type: 'bodyweight', bw: 0.9, reps: [3, 8], ladder: 'pike', step: 5 },
  // Vertical pull (back, biceps) on the doorway bar
  'negative-pull-up': { name: '턱걸이 네거티브 (5초 내리기)', type: 'bodyweight', bw: 1, reps: [3, 6], ladder: 'pull', step: 5 },
  'chin-up': { name: '친업 (손바닥 내 쪽)', type: 'bodyweight', bw: 1, reps: [4, 12], ladder: 'pull', step: 5 },
  'pull-up': { name: '턱걸이', type: 'bodyweight', bw: 1, reps: [4, 12], ladder: 'pull', step: 5 },
  // Triceps
  'close-push-up': { name: '좁은 푸시업', type: 'bodyweight', bw: 0.64, reps: [8, 20], ladder: 'tri', step: 5 },
  'diamond-push-up': { name: '다이아몬드 푸시업', type: 'bodyweight', bw: 0.64, reps: [6, 15], ladder: 'tri', step: 5 },
  // Squat pattern (quads, glutes), per leg
  'split-squat': { name: '스플릿 스쿼트', type: 'bodyweight', bw: 0.8, reps: [10, 20], ladder: 'squat', step: 5, perSide: true },
  'bulgarian-split-squat': { name: '불가리안 스플릿 스쿼트', type: 'bodyweight', bw: 0.85, reps: [8, 20], ladder: 'squat', step: 5, perSide: true },
  // Hamstrings
  'slider-leg-curl': { name: '수건 슬라이드 레그컬', type: 'bodyweight', bw: 0.3, reps: [8, 15], ladder: 'ham', step: 5 },
  'single-leg-slider-curl': { name: '한 발 슬라이드 레그컬', type: 'bodyweight', bw: 0.45, reps: [6, 12], ladder: 'ham', step: 5, perSide: true },
  'nordic-curl': { name: '노르딕 컬 (천천히 내려가기)', type: 'bodyweight', bw: 0.6, reps: [3, 8], ladder: 'ham', step: 5 },
  // Glutes
  'single-leg-hip-thrust': { name: '한 발 힙 쓰러스트', type: 'bodyweight', bw: 0.5, reps: [10, 20], step: 5, perSide: true },
  // Calves
  'single-leg-calf-raise': { name: '한 발 카프 레이즈 (계단)', type: 'bodyweight', bw: 1, reps: [10, 20], step: 5, perSide: true },
  // Core on the bar
  'hanging-knee-raise': { name: '매달려 무릎 올리기', type: 'bodyweight', bw: 0.2, reps: [8, 15], ladder: 'core', step: 5 },
  'hanging-leg-raise': { name: '매달려 다리 올리기', type: 'bodyweight', bw: 0.35, reps: [6, 15], ladder: 'core', step: 5 },
  // One 5kg dumbbell: high reps, slow lowering
  'db-row': { name: '한 팔 덤벨 로우', type: 'dumbbell', maxKg: HOME_MAX_KG, reps: [15, 30], step: 2.5, perSide: true },
  'db-lateral-raise': { name: '한 팔 사이드 레터럴 레이즈', type: 'dumbbell', maxKg: HOME_MAX_KG, reps: [12, 25], step: 1, perSide: true },
  'db-curl': { name: '덤벨 컬', type: 'dumbbell', maxKg: HOME_MAX_KG, reps: [15, 30], step: 1, perSide: true },
  'db-overhead-extension': { name: '덤벨 오버헤드 익스텐션', type: 'dumbbell', maxKg: HOME_MAX_KG, reps: [15, 30], step: 1 },
  'single-leg-rdl': { name: '한 발 루마니안 데드리프트', type: 'dumbbell', maxKg: HOME_MAX_KG, reps: [10, 20], step: 1, perSide: true },
});

/** Easiest first. A slot in the plan names its entry variant; the app moves along the ladder. */
export const LADDERS = Object.freeze({
  push: ['incline-push-up', 'push-up', 'decline-push-up', 'archer-push-up'],
  pike: ['pike-push-up', 'elevated-pike-push-up', 'wall-hspu-negative'],
  pull: ['negative-pull-up', 'chin-up', 'pull-up'],
  tri: ['close-push-up', 'diamond-push-up'],
  squat: ['split-squat', 'bulgarian-split-squat'],
  ham: ['slider-leg-curl', 'single-leg-slider-curl', 'nordic-curl'],
  core: ['hanging-knee-raise', 'hanging-leg-raise'],
});

const slot = (exerciseId, sets) => Object.freeze({ exerciseId, sets });

/** Upper/lower x2: each muscle twice a week, ~10 hard sets per muscle per week. */
export const HOME_PROGRAM = Object.freeze({
  name: '홈트 (덤벨 5kg·턱걸이 봉)',
  defaultDays: [1, 2, 4, 5],
  days: [
    { id: 'home-upper-a', name: '상체 A', exercises: [slot('negative-pull-up', 4), slot('push-up', 4), slot('pike-push-up', 3), slot('db-row', 3), slot('db-lateral-raise', 3), slot('db-curl', 2)] },
    { id: 'home-lower-a', name: '하체 A', exercises: [slot('split-squat', 4), slot('single-leg-rdl', 3), slot('slider-leg-curl', 3), slot('single-leg-calf-raise', 4), slot('hanging-knee-raise', 3)] },
    { id: 'home-upper-b', name: '상체 B', exercises: [slot('negative-pull-up', 4), slot('push-up', 4), slot('pike-push-up', 3), slot('db-lateral-raise', 3), slot('close-push-up', 3), slot('db-overhead-extension', 2)] },
    { id: 'home-lower-b', name: '하체 B', exercises: [slot('split-squat', 4), slot('single-leg-hip-thrust', 3), slot('slider-leg-curl', 3), slot('single-leg-calf-raise', 3), slot('hanging-knee-raise', 3)] },
  ],
});

/** Shown on the workout screen for the home program (SPEC 7.3 coach tone). */
export const HOME_RULES = Object.freeze([
  '매 세트 2회 더 할 수 있을 때까지만 남기고 끝까지 가라 (실패 0~2회 전).',
  '내릴 때 2~3초. 반동 쓰면 그 회는 안 센다.',
  '범위 끝까지 전 세트 채우면 다음 단계로 바꾼다. 앱이 알려준다.',
  '세트 사이 1~2분 쉬어라.',
]);
