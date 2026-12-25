import { useState, useRef } from 'react';
import { Play, LocateFixed, Smartphone, ShieldCheck, LayoutDashboard, Network, PhoneCall, Users } from 'lucide-react';
import { useT, useLang, dms } from './lib.js';

const Seg = ({ value, set, opts }) => { const t = useT(); return <div className="seg">{opts.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => set(v)}>{t(l)}</button>)}</div>; };

const NODES = {
  LEMA: [250, 14, 'Leads the whole response. Sets priorities and objectives. || تقود الاستجابة كلها وتحدد الأولويات والأهداف.', 'ucc/lema'],
  OSOCC: [250, 94, 'Coordinates all international help, set up by UNDAC. The UCC and RDC are parts of it. || ينسق كل المساعدات الدولية وينشئه UNDAC، وUCC وRDC جزء منه.', 'system/undac'],
  RDC: [60, 180, 'Receives teams at the airport or border, registers and briefs them, sends them on. || يستقبل الفرق في المطار أو الحدود ويسجلها ويقدم الإحاطة ثم يوجهها.', 'rdc/what'],
  UCC: [250, 180, 'One contact point between LEMA and all USAR teams. Plans, assigns and follows up. || نقطة اتصال واحدة بين LEMA وكل فرق USAR. تخطط وتكلّف وتتابع.', 'ucc/what'],
  SCC: [250, 262, 'Used when there are many teams. Coordinates one sector and reports to the UCC. || يُستخدم عند كثرة الفرق. ينسق قطاعاً واحداً ويرفع التقارير إلى UCC.', 'scc/run'],
  TEAMS: [250, 344, 'Do the work, send forms through ICMS, report to the SCC or the UCC. || تنفّذ العمل وترسل النماذج عبر ICMS وترفع التقارير إلى SCC أو UCC.', 'team/withucc'],
};
function MapD() {
  const t = useT(); const [k, set] = useState('UCC');
  const line = (x1, y1, x2, y2, dash) => <line {...{ x1, y1, x2, y2 }} stroke="var(--line2)" strokeWidth="2.5" strokeDasharray={dash ? '6 6' : null} />;
  return <figure className="fig"><svg viewBox="0 0 500 400" className="svg" role="group" aria-label="Coordination structure">
    {line(250, 50, 250, 344)}{line(105, 200, 250, 200)}{line(90, 200, 90, 364)}{line(90, 364, 250, 364)}
    <path d="M320 34 H430 V200 H320" fill="none" stroke="var(--line2)" strokeWidth="2.5" strokeDasharray="6 6" />
    {Object.entries(NODES).map(([n, [x, y]]) => <g key={n} className={'node' + (k === n ? ' on' : '')} tabIndex="0" role="button" aria-pressed={k === n} onClick={() => set(n)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), set(n))}>
      <rect x={x - (n === 'RDC' ? 45 : 70)} y={y} width={n === 'RDC' ? 90 : 140} height="42" rx="5" /><text x={x} y={y + 27} textAnchor="middle">{n}</text></g>)}
  </svg><div className="callout"><b dir="ltr">{k}</b><p>{t(NODES[k][2])}</p><a href={'#/learn/' + NODES[k][3]}>{t('Read the lesson || اقرأ الدرس')}</a></div></figure>;
}
function Flow() {
  const t = useT(); const S = [[Smartphone, 'Team fills in a form || الفريق يملأ النموذج'], [ShieldCheck, 'Team management checks it (QA) || إدارة الفريق تراجعه (QA)'], [LayoutDashboard, 'Dashboard shows it || يظهر على اللوحة'], [Network, 'UCC prioritises and assigns || UCC ترتب الأولويات وتكلّف'], [PhoneCall, 'UCC calls the team || UCC تتصل بالفريق'], [Users, 'Team works and reports || الفريق يعمل ويرسل التقارير']];
  return <ol className="flow">{S.map(([I, s], i) => <li key={i}><I size={22} /><span>{t(s)}</span></li>)}</ol>;
}
const TABS = [
  ['Summary', 'What is happening right now? || ماذا يحدث الآن؟', 'Totals for teams, worksites and victims. Change nothing here, just read. || أعداد الفرق والمواقع والضحايا. للقراءة فقط.'],
  ['RDC/Team', 'Who is here and who is coming? || من وصل ومن سيصل؟', 'Update team status and Fact Sheet, see capabilities, BoO and demobilisation details. || تحديث حالة الفرق وبياناتها ومعرفة القدرات وBoO وتفاصيل إنهاء المهمة.'],
  ['Triage', 'Which site is next? || ما الموقع التالي؟', 'New worksites sorted by confirmed live victims and category. Click a site, then Assign Worksite. || مواقع جديدة مرتبة حسب الأحياء المؤكدين والفئة. اختر الموقع ثم Assign Worksite.'],
  ['Operations', 'How is the work going? || كيف يسير العمل؟', 'Assigned, in progress and completed sites, victims found, expected finish times and forms waiting for QA. || المواقع المكلّفة والجارية والمكتملة والضحايا وأوقات الانتهاء المتوقعة والنماذج المنتظرة.'],
  ['Logistics', 'What do teams need? || ماذا تحتاج الفرق؟', 'New, processing and completed requests. Add notes and delivery times. || الطلبات الجديدة والجارية والمكتملة مع الملاحظات وأوقات التسليم.'],
  ['Photo Gallery', 'What does the site look like? || كيف يبدو الموقع؟', 'Photos from forms. Search by worksite ID. Best on a second screen. || صور من النماذج. ابحث برمز الموقع، والأفضل عرضها على شاشة ثانية.'],
];
function Dash() { const t = useT(); const [i, set] = useState(2); return <figure className="fig dash"><div className="dtabs" dir="ltr">{TABS.map((x, k) => <button key={k} aria-pressed={i === k} onClick={() => set(k)}>{x[0]}</button>)}</div><div className="callout"><b>{t(TABS[i][1])}</b><p>{t(TABS[i][2])}</p></div></figure>; }
function Rdc() {
  const t = useT(); const B = ({ x, y, w, h, l, c }) => <g><rect x={x} y={y} width={w} height={h} rx="4" className={'room ' + (c || '')} /><text x={x + w / 2} y={y + h / 2 + 5} textAnchor="middle">{t(l)}</text></g>;
  return <figure className="fig"><svg viewBox="0 0 640 250" className="svg plan" role="img" aria-label={t('RDC layout || مخطط RDC')}>
    <B x={6} y={70} w={110} h={100} l="Immigration || الهجرة" c="out" /><B x={130} y={70} w={100} h={100} l="Customs || الجمارك" c="out" />
    <path d="M232 120 h26 m-9 -7 l9 7 l-9 7" className="arr" /><rect x="264" y="8" width="370" height="234" rx="6" className="room shell" />
    <B x={278} y={22} w={170} h={90} l="Teams: registration || الفرق: التسجيل" c="blue" /><B x={278} y={122} w={170} h={106} l="Public: notices || للعامة: الإعلانات" />
    <B x={458} y={22} w={162} h={90} l="Teams: briefing || الفرق: الإحاطة" c="blue" /><B x={458} y={122} w={162} h={106} l="Staff only || للموظفين فقط" c="dark" /></svg>
    <figcaption>{t('A simple example. The official layouts are in the UC Handbook. || مثال مبسط. المخططات الرسمية موجودة في دليل UC.')}</figcaption></figure>;
}
function Cycle() {
  const t = useT(); const L = [['LEMA', 'Priorities and objectives || الأولويات والأهداف'], ['OSOCC', 'Overall coordination || التنسيق العام'], ['UCC', 'Plan and assignments || الخطة والتكليفات'], ['SCC', 'Sector plan || خطة القطاع'], ['Team || الفريق', 'Tasks for squads || مهام المجموعات'], ['Rescuers || المنقذون', 'Work on site || العمل في الموقع']];
  return <figure className="fig cyc"><div className="side up">{t('Reports go up || التقارير تصعد')}</div><ol>{L.map(([a, b]) => <li key={a}><b>{t(a)}</b><span>{t(b)}</span></li>)}</ol><div className="side down">{t('Decisions come down || القرارات تنزل')}</div></figure>;
}
function Span() {
  const t = useT(); const [n, set] = useState(6); const sec = n > 8 ? Math.ceil(n / 6) : 0; const ids = 'ABCDEFGHJK'; const groups = sec ? Array.from({ length: sec }, (_, i) => Math.floor(n / sec) + (i < n % sec ? 1 : 0)) : [n];
  return <figure className="fig"><label className="range">{t('International teams || الفرق الدولية')}: <b>{n}</b><input type="range" min="1" max="30" value={n} onChange={(e) => set(+e.target.value)} /></label>
    <div className="span"><div className="box">UCC</div><div className="cols">{groups.map((g, i) => <div key={i}>{sec > 0 && <div className="box sm">SCC {ids[i]}</div>}<div className="dots">{Array.from({ length: g }, (_, k) => <i key={k} />)}</div></div>)}</div></div>
    <figcaption>{sec ? t('Too many for one cell. Split into sectors, each with its own coordinator. || عدد كبير على خلية واحدة. قسّم إلى قطاعات لكل منها منسق.') : n >= 5 ? t('Within the 5-8 range, but get ready to create sectors. || ضمن نطاق 5-8، لكن استعد لإنشاء قطاعات.') : t('The UCC can coordinate these teams directly. || تستطيع UCC تنسيق هذه الفرق مباشرة.')}</figcaption></figure>;
}
const ASR = [['Wide area assessment || تقييم المنطقة الواسعة', 'A fast look at the whole area. Find damage, hazards, sectors and BoO sites. No rescue. || نظرة سريعة على المنطقة كلها لتحديد الأضرار والمخاطر والقطاعات ومواقع BoO. دون إنقاذ.', 'Often LEMA, UNDAC or teams || غالباً LEMA أو UNDAC أو الفرق'], ['Worksite triage || فرز المواقع', 'Search the sector for sites with live victims and give each a category. || البحث في القطاع عن مواقع فيها أحياء وإعطاء كل موقع فئة.', 'USAR teams || فرق USAR'], ['Rapid search and rescue || البحث والإنقاذ السريع', 'A few hours per site. Good when there are many sites and few teams. || بضع ساعات لكل موقع. مناسب عند كثرة المواقع وقلة الفرق.', 'All teams || كل الفرق'], ['Full search and rescue || البحث والإنقاذ الكامل', 'Deep work for heavily trapped people. More than one period. || عمل عميق لإخراج العالقين بشدة، يستمر أكثر من فترة.', 'Medium and Heavy teams || الفرق المتوسطة والثقيلة'], ['Total coverage and recovery || التغطية الكاملة والانتشال', 'Search every part, usually to recover the deceased. || البحث في كل جزء، عادة لانتشال المتوفين.', 'Usually LEMA || عادة LEMA']];
function Asr() { const t = useT(); return <ol className="asr">{ASR.map(([a, b, c], i) => <li key={i}><b className="n">{i + 1}</b><div><h4>{t(a)}</h4><p>{t(b)}</p><small>{t(c)}</small></div></li>)}</ol>; }
export function Triage() {
  const t = useT(); const [a, sa] = useState(''); const [b, sb] = useState(''); const c = a === 'live' ? (b === 's' ? 'A' : b === 'l' ? 'B' : '') : a === 'maybe' ? 'C' : a === 'dead' ? 'D' : '';
  const M = { A: 'First priority. Send a team now. || الأولوية الأولى. أرسل فريقاً الآن.', B: 'Second. Needs a strong team for longer. || ثانياً. يحتاج فريقاً قوياً لمدة أطول.', C: 'After all sites with confirmed live victims. || بعد كل المواقع ذات الأحياء المؤكدين.', D: 'Not a rescue site. May be assigned later as ASR5. || ليس موقع إنقاذ، وقد يُكلَّف لاحقاً ضمن ASR5.' };
  return <figure className="fig tri"><div><p className="q">{t('What do you know about victims? || ماذا تعرف عن الضحايا؟')}</p><Seg value={a} set={(v) => { sa(v); sb(''); }} opts={[['live', 'Confirmed live || أحياء مؤكدون'], ['maybe', 'Possibly live || احتمال وجود أحياء'], ['dead', 'Deceased only || متوفون فقط']]} />
    {a === 'live' && <><p className="q">{t('How long will the rescue take? || كم سيستغرق الإنقاذ؟')}</p><Seg value={b} set={sb} opts={[['s', 'Less than 12 hours || أقل من 12 ساعة'], ['l', 'More than 12 hours || أكثر من 12 ساعة']]} /></>}</div>
    <div className={'cat c' + c} aria-live="polite"><b>{c || '?'}</b><span>{c ? t(M[c]) : t('Choose an answer || اختر إجابة')}</span></div></figure>;
}
export function Marking() {
  const t = useT(); const [f, set] = useState({ id: 'USA02-0056', haz: 'GAS', cat: 'B', done: false, asr3: true }); const u = (k) => (e) => set({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const rows = [['USA02', 'ASR2', '05 OCT'], ...(f.asr3 ? [['TUR01', 'ASR3', '06 OCT']] : [])];
  return <figure className="fig mark"><svg viewBox="0 0 420 330" className="svg" role="img" aria-label={t('Worksite marking || علامة الموقع')} direction="ltr">
    <g className="paint"><text x="210" y="32" textAnchor="middle" fontSize="24">{f.haz.toUpperCase()}</text><rect x="50" y="46" width="320" height="226" fill="none" strokeWidth="8" /><text x="210" y="104" textAnchor="middle" fontSize="44" textLength={f.id.length > 9 ? 280 : undefined} lengthAdjust="spacingAndGlyphs">{f.id.toUpperCase()}</text>
      {rows.map((r, i) => <g key={i} fontSize="22">{r.map((c, k) => <text key={k} x={68 + k * 100} y={178 + i * 38}>{c}</text>)}</g>)}
      {f.done && <line x1="16" x2="404" y1="132" y2="132" strokeWidth="8" />}<text x="210" y="318" textAnchor="middle" fontSize="36">{f.cat}</text></g></svg>
    <div className="ctl"><label>{t('Worksite ID || رمز الموقع')}<input dir="ltr" maxLength="12" value={f.id} onChange={u('id')} /></label><label>{t('Hazard || الخطر')}<input dir="ltr" maxLength="18" value={f.haz} onChange={u('haz')} /></label>
      <label>{t('Triage category || فئة الفرز')}<select value={f.cat} onChange={u('cat')}>{[...'ABCD'].map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="ck"><input type="checkbox" checked={f.asr3} onChange={u('asr3')} />{t('A second team finished ASR3 || أنهى فريق ثانٍ ASR3')}</label><label className="ck"><input type="checkbox" checked={f.done} onChange={u('done')} />{t('No more work needed || لا حاجة إلى عمل إضافي')}</label></div></figure>;
}
function Victims() {
  const t = useT(); const V = ({ rows, l }) => <div><svg viewBox="0 0 150 170" className="svg" direction="ltr" aria-hidden="true"><g className="paint"><path d="M28 14 L75 98 L122 14" fill="none" strokeWidth="9" />{rows.map(([s, x], i) => <g key={i}><text x="75" y={130 + i * 32} textAnchor="middle" fontSize="30">{s}</text>{x && <line x1="40" x2="110" y1={120 + i * 32} y2={120 + i * 32} strokeWidth="4" />}</g>)}</g></svg><small>{t(l)}</small></div>;
  const D = ({ c, l }) => <div><svg viewBox="0 0 150 170" className="svg" direction="ltr" aria-hidden="true"><g className="paint"><path d="M75 6 L132 62 L75 118 L18 62Z" fill="none" strokeWidth="8" /><text x="75" y="78" textAnchor="middle" fontSize="46">{c}</text><text x="75" y="142" textAnchor="middle" fontSize="19">AUS01</text><text x="75" y="164" textAnchor="middle" fontSize="19">19/OCT</text></g></svg><small>{t(l)}</small></div>;
  return <figure className="fig vics"><V rows={[['L-2']]} l="Two live victims || ضحيتان على قيد الحياة" /><V rows={[['L-2', 1], ['L-1']]} l="One rescued, one left || أُنقذ واحد وبقي واحد" /><V rows={[['D-3']]} l="Three deceased || ثلاثة متوفين" /><D c="C" l="Clear || خالٍ" /><D c="D" l="Deceased only || متوفون فقط" /></figure>;
}
const SIG = [['Evacuate || إخلاء', '3 short, 1 second each, repeated until clear || 3 قصيرة، ثانية لكل منها، وتتكرر حتى الإخلاء', [1, 1, 1]], ['Stop work, be quiet || أوقف العمل والتزم الهدوء', '1 long, 3 seconds || واحدة طويلة، 3 ثوانٍ', [3]], ['Resume work || استئناف العمل', '1 long + 1 short || واحدة طويلة ثم قصيرة', [3, 1]]];
export function Signals() {
  const t = useT(); const ctx = useRef(); const [on, set] = useState(-1); const tm = useRef();
  const play = (i) => { clearTimeout(tm.current); ctx.current?.close(); const c = ctx.current = new (window.AudioContext || window.webkitAudioContext)(); let at = c.currentTime + 0.05;
    SIG[i][2].forEach((d) => { const g = c.createGain(); g.connect(c.destination); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.12, at + 0.03); g.gain.setValueAtTime(0.12, at + d - 0.05); g.gain.linearRampToValueAtTime(0, at + d); [310, 392].forEach((f) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(g); o.start(at); o.stop(at + d); }); at += d + 0.5; });
    set(i); tm.current = setTimeout(() => set(-1), (at - c.currentTime) * 1000); };
  return <ul className="sigs">{SIG.map(([a, b, p], i) => <li key={i} className={on === i ? 'on' : ''}><button className="play" onClick={() => play(i)} aria-label={t('Play || تشغيل') + ': ' + t(a)}><Play size={18} /></button><div><b>{t(a)}</b><small>{t(b)}</small></div><div className="bars" dir="ltr" aria-hidden="true">{p.map((d, k) => <i key={k} style={{ width: d * 26 }} />)}</div></li>)}</ul>;
}
function Structure() {
  const t = useT(); return <figure className="fig"><svg viewBox="0 0 420 330" className="svg struct" role="img" aria-label={t('Structure sides and quadrants || جوانب المبنى وأرباعه')} direction="ltr"><rect x="90" y="50" width="240" height="190" className="room" /><path d="M210 50V240M90 145H330" stroke="var(--line2)" strokeWidth="2" />
    <circle cx="210" cy="145" r="30" className="room blue" />{[['A', 150, 200], ['B', 150, 105], ['C', 270, 105], ['D', 270, 200], ['E', 210, 152]].map(([l, x, y]) => <text key={l} x={x} y={y} textAnchor="middle" className="big">{l}</text>)}
    {[['1', 210, 272], ['2', 62, 152], ['3', 210, 36], ['4', 358, 152]].map(([l, x, y]) => <text key={l} x={x} y={y} textAnchor="middle" className="num">{l}</text>)}<path d="M20 288H400" stroke="var(--line2)" strokeWidth="10" /><text x="210" y="318" textAnchor="middle">{t('Street side = 1 (front) || جهة الشارع = 1 (الواجهة)')}</text></svg>
    <figcaption>{t('Sides are numbered clockwise from the street. Rooms are A to D from the corner of sides 1 and 2. E is the centre, for lifts and stairs. || تُرقَّم الجوانب مع عقارب الساعة من جهة الشارع. الأرباع من A إلى D بدءاً من زاوية الجانبين 1 و2. وE هو الوسط حيث المصاعد والسلالم.')}</figcaption></figure>;
}
export function Gps() {
  const t = useT(); const [a, sa] = useState('33°59\'51.0"S'); const [b, sb] = useState('150°51\'27.8"E'); const [msg, sm] = useState(''); const A = dms(a), B = dms(b);
  const ok = A && B && Math.abs(A.v) <= 90 && Math.abs(B.v) <= 180 && !/[EW]/.test(A.h || '') && !/[NS]/.test(B.h || ''); const out = ok ? `${A.v.toFixed(4)}, ${B.v.toFixed(4)}` : '';
  const here = () => { if (!navigator.geolocation) return sm('Location is not available on this device. || الموقع غير متاح على هذا الجهاز.'); sm('Finding your position… || جارٍ تحديد موقعك…'); navigator.geolocation.getCurrentPosition((p) => { sa(p.coords.latitude.toFixed(5)); sb(p.coords.longitude.toFixed(5)); sm(`Accuracy about ${Math.round(p.coords.accuracy)} m || الدقة نحو ${Math.round(p.coords.accuracy)} م`); }, () => sm('Position not found. Allow location access, or type it in. || تعذر تحديد الموقع. اسمح بالوصول إلى الموقع أو اكتبه يدوياً.'), { enableHighAccuracy: true, timeout: 15000 }); };
  return <figure className="fig gps"><div className="two"><label>{t('Latitude (N / S) || خط العرض (N / S)')}<input dir="ltr" value={a} onChange={(e) => sa(e.target.value)} /></label><label>{t('Longitude (E / W) || خط الطول (E / W)')}<input dir="ltr" value={b} onChange={(e) => sb(e.target.value)} /></label></div>
    <output className={ok ? '' : 'bad'} dir={ok ? 'ltr' : undefined}>{ok ? out : t('Check the numbers. Latitude is up to 90, longitude up to 180. || تحقق من الأرقام. خط العرض حتى 90 وخط الطول حتى 180.')}</output>
    <div className="row"><button className="btn ghost" onClick={here}><LocateFixed size={18} />{t('Use my position || استخدم موقعي')}</button>{ok && <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(out).then(() => sm('Copied || تم النسخ'), () => sm('Could not copy || تعذر النسخ'))}>{t('Copy || نسخ')}</button>}</div><p className="muted" aria-live="polite">{t(msg)}</p>
    <figcaption>{t('Decimal = degrees + minutes ÷ 60 + seconds ÷ 3600 || العشري = الدرجات + الدقائق ÷ 60 + الثواني ÷ 3600')}</figcaption></figure>;
}
function Levels() { const t = useT(); return <ol className="levels">{['Minimal || أدنى', 'Low || منخفض', 'Moderate || متوسط', 'Substantial || كبير', 'High || عالٍ', 'Extreme || شديد'].map((l, i) => <li key={i} style={{ '--h': i }}><b>{i + 1}</b>{t(l)}</li>)}</ol>; }
export const D = { map: MapD, flow: Flow, dash: Dash, rdc: Rdc, cycle: Cycle, span: Span, asr: Asr, triage: Triage, marking: Marking, victims: Victims, signals: Signals, structure: Structure, gps: Gps, levels: Levels };
