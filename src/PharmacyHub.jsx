import React, { useEffect, useMemo, useState } from 'react';
import { loadMicrobiologyQuestions } from './microbiology-questions.js';

const SUBJECTS = ['الأحياء الدقيقة', 'العقاقير', 'الأدوية', 'تكنولوجيا الصيدلة', 'كيمياء الصيدلة'];
const MATERIAL_FILES = [
  { id: 'automation-pdf', name: 'أتمتة أحياء دقيقة.pdf', url: '/materials/automated-microbiology.pdf', note: 'دورات وأسئلة محلولة • جارٍ تجهيز نسخة العرض داخل التطبيق' },
  { id: 'important-pdf', name: 'تحديد المهم على مقرر الأحياء الدقيقة.pdf', url: '/materials/microbiology-important.pdf', note: 'ملف تحديد المهم للمقرر • جارٍ تجهيز نسخة العرض داخل التطبيق' },
];

function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function PharmacyHub({ onHome }) {
  const [page, setPage] = useState('subjects');
  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState('');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [file, setFile] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const isMicro = subject === 'الأحياء الدقيقة';
  const answered = Object.keys(answers).length;
  const score = questions.reduce((sum, q, i) => sum + (answers[i] === q.correct ? 1 : 0), 0);
  const completed = questions.length > 0 && answered === questions.length;

  useEffect(() => {
    if (page !== 'quiz' || !isMicro || questions.length) return;
    let live = true;
    setLoading(true);
    loadMicrobiologyQuestions().then((items) => {
      if (!live) return;
      setQuestions(shuffle(items).slice(0, 100));
      setLoadError('');
      setLoading(false);
    }).catch((error) => {
      console.error('Question bank load failed:', error);
      setLoadError('بنك الأسئلة لم يُنشر بعد.');
      setLoading(false);
    });
    return () => { live = false; };
  }, [page, isMicro, questions.length]);

  const goBack = () => {
    if (page === 'subjects') onHome();
    else if (page === 'subject-actions') setPage('subjects');
    else if (page === 'quiz' || page === 'files') setPage('subject-actions');
    else if (page === 'viewer') { setPage('files'); setFile(null); setZoom(1); }
  };

  const chooseSubject = (name) => { setSubject(name); setPage('subject-actions'); setMode(''); };
  const chooseMode = (next) => {
    setMode(next);
    if (next === 'automation') {
      if (isMicro) { setQuestions([]); setAnswers({}); setPage('quiz'); }
      else setPage('empty');
    } else setPage('files');
  };

  const restartQuiz = async () => {
    setAnswers({});
    setLoadError('');
    setQuestions([]);
    setLoading(true);
    try {
      const items = await loadMicrobiologyQuestions();
      setQuestions(shuffle(items).slice(0, 100));
    } catch (error) { setLoadError('تعذّر تحميل بنك الأسئلة.'); }
    finally { setLoading(false); }
  };

  const shell = 'min-h-screen bg-slate-950 text-slate-100';
  const panel = 'rounded-2xl border border-slate-700/80 bg-slate-900/90 shadow-xl';
  const title = page === 'subjects' ? 'مواد الصيدلة' : subject;
  return (
    <main dir="rtl" className={shell}>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/95 backdrop-blur px-4 py-3 flex items-center gap-3">
        <button onClick={goBack} className="rounded-xl bg-white/10 px-3 py-2 text-sm font-bold">← رجوع</button>
        <div className="min-w-0 flex-1">
          <div className="font-extrabold truncate">{title}</div>
          <div className="text-[11px] text-slate-400">المكتبة الأكاديمية • study_ByOrabi</div>
        </div>
        <button onClick={onHome} className="rounded-xl bg-white/10 px-3 py-2 text-sm">الرئيسية</button>
      </header>

      {page === 'subjects' && (
        <section className="mx-auto max-w-xl px-4 py-6 space-y-3">
          <div className="mb-5">
            <div className="text-emerald-300 text-xs font-bold tracking-widest">PHARMACY LIBRARY</div>
            <h1 className="text-2xl font-black mt-2">المواد الخاصة بطلاب الصيدلة</h1>
            <p className="text-sm text-slate-400 mt-2">اختر المادة للوصول إلى الأتمتة وملفاتها.</p>
          </div>
          {SUBJECTS.map((name, i) => (
            <button key={name} onClick={() => chooseSubject(name)} className={panel + ' w-full p-4 flex items-center gap-4 text-right hover:border-emerald-400/60 transition'}>
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/10 border border-emerald-400/20 grid place-items-center text-lg font-black text-emerald-300">{['01','02','03','04','05'][i]}</span>
              <span className="flex-1 font-bold text-base">{name}</span>
              <span className="text-slate-400 text-xl">‹</span>
            </button>
          ))}
          <p className="text-center text-xs text-slate-500 pt-8">التطبيق مطوَّر بواسطة محمد اعرابي</p>
        </section>
      )}

      {page === 'subject-actions' && (
        <section className="mx-auto max-w-xl px-4 py-6 space-y-4">
          <h1 className="text-2xl font-black mb-6">{subject}</h1>
          <button onClick={() => chooseMode('automation')} className={panel + ' w-full p-5 text-right hover:border-violet-400/60 transition'}>
            <div className="text-2xl mb-3">✦</div><div className="font-extrabold text-lg">أتمتة المادة</div>
            <p className="text-xs text-slate-400 mt-2">اختبارات اختيار من متعدد وتقييم فوري</p>
          </button>
          <button onClick={() => chooseMode('files')} className={panel + ' w-full p-5 text-right hover:border-cyan-400/60 transition'}>
            <div className="text-2xl mb-3">▤</div><div className="font-extrabold text-lg">ملفّات المادة</div>
            <p className="text-xs text-slate-400 mt-2">المراجع والملفات الدراسية</p>
          </button>
        </section>
      )}

      {page === 'empty' && (
        <section className="min-h-[70vh] grid place-items-center px-6">
          <div className={panel + ' p-8 text-center w-full max-w-sm'}>
            <div className="text-4xl mb-4 opacity-70">▤</div>
            <h2 className="text-xl font-extrabold">قائمة فارغة</h2>
            <p className="text-sm text-slate-400 mt-2">سيُضاف المحتوى إلى هذه المادة لاحقاً.</p>
          </div>
        </section>
      )}

      {page === 'quiz' && (
        <section className="mx-auto max-w-2xl px-4 py-5 space-y-4">
          {completed && (
            <div className="rounded-2xl p-5 border border-amber-300/40 bg-gradient-to-l from-amber-300/20 via-violet-500/20 to-fuchsia-500/20 shadow-lg shadow-violet-900/20">
              <div className="text-xs font-black tracking-widest text-amber-200">نتيجتك النهائية</div>
              <div className="flex items-end gap-2 mt-1"><strong className="text-4xl text-amber-200">{score}</strong><span className="text-lg text-slate-200">/ 100</span></div>
              <p className="text-sm mt-2 text-violet-100">أكملت جميع الأسئلة. لا يمكن تعديل إجابات هذه المحاولة.</p>
              <button onClick={restartQuiz} className="mt-4 rounded-xl bg-amber-300 text-slate-950 px-4 py-2.5 font-extrabold text-sm">بدء اختبار جديد بترتيب عشوائي</button>
            </div>
          )}
          {!completed && (
            <div className={panel + ' p-4'}>
              <div className="flex justify-between text-xs text-slate-400 mb-2"><span>التقدم</span><span>{answered} / 100</span></div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-gradient-to-l from-emerald-400 to-cyan-400 transition-all" style={{width: (answered)+'%'}} /></div>
              <div className="mt-3 text-xs text-slate-400">الإجابات الصحيحة حتى الآن: <b className="text-emerald-300">{score}</b></div>
            </div>
          )}
          {loading && <div className={panel + ' p-8 text-center'}>جارٍ تجهيز الأسئلة...</div>}
          {!loading && loadError && <div className={panel + ' p-8 text-center'}><div className='text-2xl mb-3'>⚠️</div><b>{loadError}</b><p className='text-xs text-slate-400 mt-2'>لم أضع أسئلة تجريبية أو إجابات مخمّنة مكان أسئلة الملف الأصلي.</p></div>}
          {!loading && questions.map((q, i) => (
            <article key={q.id + '-' + i} className={panel + ' p-4 sm:p-5 space-y-4'}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-emerald-300">السؤال {i+1} من 100</span>
                {answers[i] && <span className="text-[11px] text-slate-400">تم تثبيت الإجابة</span>}
              </div>
              <h2 className="font-extrabold leading-8 text-[15px]">{q.question}</h2>
              <div className="space-y-2">
                {['A','B','C','D'].map((key) => {
                  const chosen = answers[i] === key;
                  const locked = answers[i] !== undefined;
                  const correct = q.correct === key;
                  const cls = locked && correct
                    ? 'border-amber-300 bg-emerald-500/20 text-emerald-100 shadow-[0_0_18px_rgba(52,211,153,.22)]'
                    : locked && chosen && !correct
                    ? 'border-rose-400 bg-rose-500/20 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,.2)]'
                    : 'border-slate-700 bg-slate-800/70 hover:border-indigo-400 hover:bg-indigo-500/10';
                  return <button key={key} disabled={locked} onClick={() => setAnswers(prev => ({...prev,[i]:key}))} className={'w-full text-right rounded-xl border p-3.5 flex items-start gap-3 transition '+cls}>
                    <span className="w-7 h-7 shrink-0 rounded-lg bg-slate-950/60 grid place-items-center text-xs font-black">{key}</span>
                    <span className="text-sm leading-6">{q.options[key]}</span>
                    {locked && correct && <span className="mr-auto text-amber-300 font-black">✓</span>}
                    {locked && chosen && !correct && <span className="mr-auto text-rose-300 font-black">✕</span>}
                  </button>;
                })}
              </div>
              {answers[i] !== undefined && <p className="text-xs text-slate-400">تم قفل السؤال؛ الإجابة الصحيحة مميزة باللون الأخضر الذهبي.</p>}
            </article>
          ))}
        </section>
      )}

      {page === 'files' && (
        <section className="mx-auto max-w-xl px-4 py-6 space-y-3">
          <h1 className="text-xl font-black mb-4">ملفّات {subject}</h1>
          {!isMicro ? <div className={panel+' p-8 text-center text-slate-400'}>قائمة فارغة</div> : MATERIAL_FILES.map((item) => (
            <article key={item.id} className={panel+' p-4'}>
              <div className="w-full text-right">
                <div className="flex items-center gap-3"><span className="text-2xl">📄</span><span className="flex-1"><b className="block text-sm">{item.name}</b><small className="text-slate-400">{item.note}</small></span><span className="text-xs text-amber-300">قيد التجهيز</span></div>
              </div>
              <button disabled className="mt-3 inline-flex rounded-lg bg-slate-700 px-4 py-2 text-xs font-bold text-slate-400 cursor-not-allowed">سيُتاح العرض والتحميل بعد إرفاق الملف</button>
            </article>
          ))}
        </section>
      )}

      {page === 'viewer' && file && (
        <section className="p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <b className="text-sm truncate">{file.name}</b>
            <div className="flex gap-2">
              <button onClick={() => setZoom(z => Math.max(.6,z-.2))} className="rounded-lg bg-white/10 px-3 py-2">−</button>
              <button onClick={() => setZoom(z => Math.min(2.2,z+.2))} className="rounded-lg bg-white/10 px-3 py-2">＋</button>
              <a href={file.url} download className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold">تحميل</a>
            </div>
          </div>
          <div className="h-[78vh] overflow-auto rounded-xl bg-slate-800 touch-pan-y">
            <iframe title={file.name} src={file.url} className="w-full h-full border-0" style={{transform:'scale('+zoom+')',transformOrigin:'top center',width:(100/zoom)+'%',height:(100/zoom)+'%'}} />
          </div>
        </section>
      )}
    </main>
  );
}
