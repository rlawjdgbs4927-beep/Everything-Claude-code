/* boot: first paint from this device, then light up every capability the viewer allows */
{
const A = window.A, $ = A.$;
A.route();

setInterval(() => {
  const k = A.dkey(new Date());
  if (k !== A.dayKey) { A.dayKey = k; if (A.watchCal) A.watchCal(); A.render(); return; }
  A.renderHead(); A.tick();
}, 30000);

(async () => {
  const use = n => (window.claude && window.claude.use ? window.claude.use(n) : Promise.resolve(null)).catch(() => null);
  const [db, user, sample, mcp, dictation, tts, assets] = await Promise.all(['db','user','sample','mcp','dictation','tts','assets'].map(use));
  A.sample = sample; A.mcp = mcp; A.tts = tts; A.assets = assets;
  try { A.canSeeImages = !!(sample && (await sample.limits()).images); } catch (e) { A.canSeeImages = false; }
  const uid = user ? await user.id().catch(() => null) : null;
  if (db && uid) A.connect(db, uid); else A.setSync('이 기기에만 저장 중');
  if (mcp) { A.watchCal(); A.watchMail(); }
  else { $('calstat').textContent = '이 화면에서는 캘린더를 쓸 수 없어요. claude.ai에서 열어 주세요.'; $('mailstat').textContent = '이 화면에서는 Gmail을 쓸 수 없어요.'; }
  if (!sample) $('chatnote').textContent = '이 화면에서는 비서 대화를 쓸 수 없어요.';
  A.setupVoice(dictation);
  A.render();
})();
}
