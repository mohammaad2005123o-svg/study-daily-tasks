import React, { useEffect, useRef, useState } from 'react';
import { loadMicrobiologyQuestions } from './microbiology-questions.js';
import { ArrowRight, BookOpen, FlaskConical, FileText, ClipboardList, Trophy, Sun, Moon, Settings, CheckCircle2, XCircle, ChevronLeft, Library, Download, ExternalLink } from 'lucide-react';

const SUBJECTS = ['الأحياء الدقيقة', 'العقاقير', 'الأدوية', 'تكنولوجيا الصيدلة', 'كيمياء الصيدلة'];
// Configure VITE_MATERIALS_BASE_URL with the public HTTPS directory that hosts
// the original PDFs. Keeping the base URL external avoids bundling ~147 MB in the APK.
const MATERIALS_BASE_URL = (import.meta.env.VITE_MATERIALS_BASE_URL || '').replace(/\/$/, '');
const MATERIAL_FILES = [
  { id: 'automation-pdf', name: 'أتمتة أحياء دقيقة.pdf', path: 'microbiology-automation.pdf', note: 'ملف أسئلة الدورات المؤتمتة' },
  { id: 'course-pdf', name: 'مقرر علم الأحياء الدقيقة.pdf', path: 'microbiology-course.pdf', note: 'المقرر الكامل' },
  { id: 'important-pdf', name: 'تحديد المهم من مقرر الأحياء الدقيقة.pdf', path: 'microbiology-important.pdf', note: 'تحديد المهم من المقرر' },
  { id: 'summary1-pdf', name: 'ملخص المهم أحياء دقيقة ج١.pdf', path: 'microbiology-summary-part-1.pdf', note: 'ملخص الجزء الأول' },
  { id: 'summary2-pdf', name: 'المهم أحياء دقيقة ج٢.pdf', path: 'microbiology-summary-part-2.pdf', note: 'ملخص الجزء الثاني' },
  { id: 'summary3-pdf', name: 'ملخص المهم ودورات أحياء دقيقة ج٣.pdf', path: 'microbiology-summary-part-3.pdf', note: 'ملخص ودورات الجزء الثالث' },
].map(item => ({ ...item, url: MATERIALS_BASE_URL ? `${MATERIALS_BASE_URL}/${item.path}` : '', available: Boolean(MATERIALS_BASE_URL) }));
function shuffle(items) { const a=[...items]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

export default function PharmacyHub({ darkMode=false, onHome, onToggleTheme, onOpenSettings }) {
  const [page,setPage]=useState('subjects');
  const [subject,setSubject]=useState('');
  const [questions,setQuestions]=useState([]);
  const [answers,setAnswers]=useState({});
  const [file,setFile]=useState(null);
  const [zoom,setZoom]=useState(1);
  const [loading,setLoading]=useState(false);
  const [loadError,setLoadError]=useState('');
  const [downloadState,setDownloadState]=useState({});
  const skipHistory=useRef(false);
  const firstPage=useRef(true);
  const isMicro=subject==='الأحياء الدقيقة';
  const answered=Object.keys(answers).length;
  const score=questions.reduce((sum,q,i)=>sum+(answers[i]===q.correct?1:0),0);
  const completed=questions.length===100&&answered===100;
  const surface=darkMode?'bg-slate-900 border-slate-800 text-slate-100':'bg-white border-slate-200 text-slate-900 shadow-sm';
  const muted=darkMode?'text-slate-400':'text-slate-500';
  const pageBg=darkMode?'bg-slate-950 text-slate-100':'bg-slate-50 text-slate-900';

  useEffect(()=>{
    if(firstPage.current){firstPage.current=false;return;}
    if(skipHistory.current){skipHistory.current=false;return;}
    window.history.pushState({pharmacyPage:page},'',`#pharmacy-${page}`);
  },[page]);

  useEffect(()=>{
    const handleBack=()=>{
      if(page==='subjects'){onHome?.();return;}
      skipHistory.current=true;
      setPage(current=>current==='viewer'?'files':current==='quiz'||current==='files'||current==='empty'?'subject-actions':'subjects');
      if(page==='viewer')setFile(null);
    };
    window.addEventListener('popstate',handleBack);
    return()=>window.removeEventListener('popstate',handleBack);
  },[page,onHome]);

  useEffect(()=>{
    if(page!=='quiz'||!isMicro||questions.length)return;
    let live=true;setLoading(true);
    loadMicrobiologyQuestions().then(items=>{if(!live)return;setQuestions(shuffle(items));setLoadError('');})
      .catch(error=>{console.error(error);if(live)setLoadError('تعذّر تحميل بنك الأسئلة من ملفات التطبيق.');})
      .finally(()=>{if(live)setLoading(false);});
    return()=>{live=false;};
  },[page,isMicro,questions.length]);

  const back=()=>{
    if(page==='subjects'){onHome?.();return;}
    if(window.history.state?.pharmacyPage)window.history.back();
    else setPage(page==='viewer'?'files':page==='quiz'||page==='files'||page==='empty'?'subject-actions':'subjects');
  };
  const chooseSubject=name=>{setSubject(name);setPage('subject-actions');};
  const chooseMode=mode=>{if(mode==='automation'){if(isMicro){setQuestions([]);setAnswers({});setPage('quiz');}else setPage('empty');}else setPage('files');};
  const restart=async()=>{setAnswers({});setQuestions([]);setLoadError('');setLoading(true);try{setQuestions(shuffle(await loadMicrobiologyQuestions()));}catch(error){setLoadError('تعذّر تحميل بنك الأسئلة.');}finally{setLoading(false);}};
  return <main dir="rtl" className={`min-h-screen transition-colors duration-300 ${pageBg}`}>
    <header className={`sticky top-0 z-40 flex items-center gap-3 border-b px-4 py-3 backdrop-blur-xl ${darkMode?'bg-slate-950/90 border-slate-800':'bg-white/90 border-slate-200'}`}>
      {page!=='subjects'&&<button onClick={back} aria-label="رجوع" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700':'bg-slate-50 border-slate-200'}`}><ArrowRight className="h-5 w-5"/></button>}
      <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{page==='subjects'?'المكتبة الصيدلانية':page==='viewer'?file?.name:subject}</div><div className={`text-[11px] ${muted}`}>study_ByOrabi • Pharmacy Library</div></div>
      <button onClick={onOpenSettings} aria-label="الإعدادات" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700 text-indigo-300':'bg-slate-50 border-slate-200 text-indigo-700'}`}><Settings className="h-5 w-5"/></button>
      <button onClick={onToggleTheme} aria-label="تبديل المظهر" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700 text-amber-300':'bg-slate-50 border-slate-200 text-slate-700'}`}>{darkMode?<Sun className="h-5 w-5"/>:<Moon className="h-5 w-5"/>}</button>

    </header>

    {page==='subjects'&&<section className="mx-auto max-w-xl space-y-3 px-4 py-6">
      <div className="mb-6"><div className="flex items-center gap-2 text-xs font-black tracking-widest text-emerald-500"><Library className="h-4 w-4"/> PHARMACY LIBRARY</div><h1 className="mt-3 text-2xl font-black">المواد الخاصة بطلاب الصيدلة</h1><p className={`mt-2 text-sm ${muted}`}>اختر المادة للوصول إلى الأتمتة وملفاتها.</p></div>
      {SUBJECTS.map((name,i)=><button key={name} onClick={()=>chooseSubject(name)} className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-right transition hover:border-emerald-400/60 ${surface}`}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500"><FlaskConical className="h-6 w-6"/></span><span className="flex-1"><span className="block text-xs font-bold text-emerald-500">المادة {String(i+1).padStart(2,'0')}</span><span className="mt-1 block font-extrabold">{name}</span></span><ChevronLeft className={`h-5 w-5 ${muted}`}/></button>)}
      <p className={`pt-8 text-center text-xs ${muted}`}>التطبيق مطوَّر بواسطة محمد اعرابي</p>
    </section>}

    {page==='subject-actions'&&<section className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div className="mb-5"><p className="text-xs font-bold tracking-widest text-emerald-500">SUBJECT WORKSPACE</p><h1 className="mt-2 text-2xl font-black">{subject}</h1><p className={`mt-2 text-sm ${muted}`}>اختر ما تريد فتحه داخل هذه المادة.</p></div>
      <button onClick={()=>chooseMode('automation')} className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-right transition hover:border-violet-400/60 ${surface}`}><span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/10 text-violet-500"><ClipboardList className="h-7 w-7"/></span><span className="flex-1"><b className="block text-lg font-extrabold">أتمتة المادة</b><span className={`mt-1 block text-xs ${muted}`}>اختبارات اختيار من متعدد وتقييم فوري</span></span><ChevronLeft className={muted}/></button>
      <button onClick={()=>chooseMode('files')} className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-right transition hover:border-cyan-400/60 ${surface}`}><span className="grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-500"><FileText className="h-7 w-7"/></span><span className="flex-1"><b className="block text-lg font-extrabold">ملفّات المادة</b><span className={`mt-1 block text-xs ${muted}`}>المراجع والملفات الدراسية</span></span><ChevronLeft className={muted}/></button>
    </section>}

    {page==='empty'&&<section className="grid min-h-[70vh] place-items-center px-6"><div className={`w-full max-w-sm rounded-3xl border p-8 text-center ${surface}`}><FileText className={`mx-auto mb-4 h-10 w-10 ${muted}`}/><h2 className="text-xl font-extrabold">قائمة فارغة</h2><p className={`mt-2 text-xs ${muted}`}>ستظهر المحتويات هنا عند إضافتها.</p></div></section>}

    {page==='quiz'&&<section className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      {completed&&<div className="rounded-2xl border border-amber-400/40 bg-gradient-to-l from-amber-400/15 via-violet-500/15 to-fuchsia-500/15 p-5 shadow-lg"><div className="flex items-center gap-2 text-xs font-black tracking-widest text-amber-500"><Trophy className="h-4 w-4"/> نتيجتك النهائية</div><div className="mt-2 flex items-end gap-2"><strong className="text-4xl text-amber-500">{score}</strong><span className="text-lg">/ 100</span></div><p className={`mt-2 text-sm ${muted}`}>أكملت جميع الأسئلة. إجابات هذه المحاولة مقفلة.</p><button onClick={restart} className="mt-4 rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950">بدء اختبار جديد بترتيب عشوائي</button></div>}
      {!completed&&questions.length>0&&<div className={`rounded-2xl border p-4 ${surface}`}><div className={`mb-2 flex justify-between text-xs ${muted}`}><span>التقدم</span><span>{answered} / 100</span></div><div className={`h-2 overflow-hidden rounded-full ${darkMode?'bg-slate-800':'bg-slate-100'}`}><div className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-cyan-400" style={{width:answered+'%'}}/></div><div className="mt-3 text-xs">الإجابات الصحيحة: <b className="text-emerald-500">{score}</b></div></div>}
      {loading&&<div className={`rounded-2xl border p-8 text-center ${surface}`}>جارٍ تجهيز الأسئلة...</div>}
      {!loading&&loadError&&<div className={`rounded-2xl border p-8 text-center ${surface}`}><b>{loadError}</b><p className={`mt-2 text-xs ${muted}`}>لن نعرض أسئلة أو إجابات مخمّنة بدلاً من محتوى المصدر.</p></div>}
      {questions.map((q,i)=><article key={i} className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${surface}`}><div className="flex items-center justify-between gap-3"><span className="text-xs font-bold text-emerald-500">السؤال {i+1} من 100</span>{answers[i]!==undefined&&<span className={`text-[11px] ${muted}`}>تم تثبيت الإجابة</span>}</div><h2 className="text-[15px] font-extrabold leading-8">{q.question}</h2><div className="space-y-2">{['A','B','C','D'].map(k=>{const chosen=answers[i]===k,locked=answers[i]!==undefined,correct=q.correct===k;const cls=locked&&correct?'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200':locked&&chosen&&!correct?'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-200':darkMode?'border-slate-700 bg-slate-800/70 hover:border-indigo-400':'border-slate-200 bg-slate-50 hover:border-indigo-400';return <button key={k} disabled={locked} onClick={()=>setAnswers(prev=>({...prev,[i]:k}))} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-right transition ${cls}`}><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-500/10 text-xs font-black">{k}</span><span className="flex-1 text-sm leading-6">{q.options[k]}</span>{locked&&correct&&<CheckCircle2 className="mr-auto h-5 w-5 text-emerald-500"/>}{locked&&chosen&&!correct&&<XCircle className="mr-auto h-5 w-5 text-rose-500"/>}</button>})}</div>{answers[i]!==undefined&&<p className={`text-xs ${muted}`}>تم قفل الإجابة نهائياً، والإجابة الصحيحة مميزة بالأخضر.</p>}</article>)}
    </section>}

    {page==='files'&&<section className="mx-auto max-w-xl space-y-3 px-4 py-6"><div className="mb-4"><h1 className="text-xl font-black">ملفّات {subject}</h1><p className={`mt-1 text-xs ${muted}`}>ستُحمّل الملفات الأصلية من الإنترنت عند فتحها أو تنزيلها.</p></div>{!isMicro?<div className={`rounded-2xl border p-8 text-center ${surface}`}>قائمة فارغة</div>:MATERIAL_FILES.map(item=><article key={item.id} className={`rounded-2xl border p-4 ${surface}`}><div className="flex items-center gap-3"><FileText className="h-8 w-8 shrink-0 text-indigo-500"/><span className="flex-1"><b className="block text-sm">{item.name}</b><small className={muted}>{item.note}</small></span></div><div className="mt-3 flex gap-2"><button disabled={!item.available} onClick={()=>{setFile(item);setPage('viewer');}} className="min-h-11 flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:bg-slate-500">عرض الملف</button><a aria-disabled={!item.available} href={item.available?item.url:undefined} download className={`flex min-h-11 items-center gap-2 rounded-lg px-4 py-3 text-xs font-bold ${item.available?'bg-emerald-600 text-white':'pointer-events-none bg-slate-500/15 text-slate-500'}`}><Download className="h-4 w-4"/>تحميل PDF</a></div>{!item.available&&<p className="mt-2 text-[10px] text-amber-500">يلزم ضبط VITE_MATERIALS_BASE_URL بعد رفع الملفات إلى استضافة HTTPS.</p>}</article>)}</section>}

    {page==='viewer'&&file&&<section className="mx-auto flex min-h-[calc(100dvh-64px)] max-w-5xl flex-col gap-3 p-3 sm:p-4">
      <div className={`sticky top-[64px] z-30 flex flex-wrap items-center gap-2 rounded-2xl border p-3 shadow-sm backdrop-blur-xl ${darkMode?'border-slate-700 bg-slate-900/95':'border-slate-200 bg-white/95'}`}>
        <div className="min-w-0 flex-1"><b className="block truncate text-sm">{file.name}</b><span className={`text-[11px] ${muted}`}>عارض PDF • تكبير وتصغير وتمرير</span></div>
        <button type="button" aria-label="تصغير" onClick={()=>setZoom(z=>Math.max(.6,Number((z-.15).toFixed(2))))} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-500/10 text-lg font-black">−</button>
        <span className="min-w-12 text-center text-xs font-bold tabular-nums">{Math.round(zoom*100)}%</span>
        <button type="button" aria-label="تكبير" onClick={()=>setZoom(z=>Math.min(2.5,Number((z+.15).toFixed(2))))} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-500/10 text-lg font-black">＋</button>
        <button type="button" onClick={()=>setZoom(1)} className="rounded-xl bg-slate-500/10 px-3 py-2.5 text-xs font-bold">ملاءمة</button>
        <a href={file.url} target="_blank" rel="noreferrer" className="rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white">فتح مستقل</a>
        <a href={file.url?file.url+(file.url.includes('?')?'&':'?')+'download=1':undefined} className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white"><Download className="h-4 w-4"/>تنزيل</a>
      </div>
      <div className={`min-h-[72dvh] flex-1 overflow-auto overscroll-contain rounded-2xl border p-1 sm:p-2 ${darkMode?'border-slate-800 bg-slate-950':'border-slate-200 bg-slate-200'}`} style={{WebkitOverflowScrolling:'touch',touchAction:'pan-x pan-y pinch-zoom'}}>
        <iframe key={file.id} title={file.name} src={file.url+'#toolbar=1&navpanes=0&view=FitH'} loading="lazy" allow="fullscreen" className="min-h-[72dvh] w-full border-0 bg-white" style={{transform:'scale('+zoom+')',transformOrigin:'top center',width:(100/zoom)+'%',height:(72/zoom)+'dvh'}}/>
      </div>
    </section>}
  </main>;
}
