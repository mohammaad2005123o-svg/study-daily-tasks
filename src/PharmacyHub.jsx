import React, { useEffect, useRef, useState } from 'react';
import { loadMicrobiologyQuestions } from './microbiology-questions.js';
import { ArrowRight, BookOpen, FlaskConical, FileText, ClipboardList, Trophy, Sun, Moon, Settings, CheckCircle2, XCircle, ChevronLeft, Library, Download, ExternalLink } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const SUBJECTS = ['الأحياء الدقيقة', 'العقاقير', 'الأدوية', 'تكنولوجيا الصيدلة', 'كيمياء الصيدلة'];
// Configure VITE_MATERIALS_BASE_URL with the public HTTPS directory that hosts
// the original PDFs. Keeping the base URL external avoids bundling ~147 MB in the APK.
const MATERIAL_FILES = [];

function PDFPage({ pdf, pageNumber, zoom }) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [ratio, setRatio] = useState('0.707 / 1');
  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '700px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!pdf || !visible || !canvasRef.current) return;
    let cancelled = false;
    let task;
    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        setRatio(base.width + ' / ' + base.height);
        const availableWidth = Math.max(280, Math.min(window.innerWidth - 40, 1100));
        const scale = (availableWidth / base.width) * zoom;
        const viewport = page.getViewport({ scale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', { alpha: false });
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        task = page.render({ canvasContext: context, viewport: page.getViewport({ scale: scale * dpr }) });
        await task.promise;
      } catch (error) {
        if (!cancelled && error?.name !== 'RenderingCancelledException') console.error('PDF page render failed', pageNumber, error);
      }
    })();
    return () => { cancelled = true; try { task?.cancel(); } catch {} };
  }, [pdf, pageNumber, zoom, visible]);
  return <div ref={wrapperRef} className="mx-auto mb-3 w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow" style={{ aspectRatio: ratio }}>
    <canvas ref={canvasRef} className="block h-auto w-full" aria-label={'صفحة ' + pageNumber} />
    {!visible && <div className="h-full w-full animate-pulse bg-slate-100" />}
  </div>;
}

function PDFReader({ file, zoom }) {
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let active = true;
    let loadingTask;
    setPdf(null); setError(''); setProgress(0);
    try {
      loadingTask = pdfjsLib.getDocument({ url: file.url, rangeChunkSize: 65536, disableAutoFetch: false, disableStream: false });
      loadingTask.onProgress = ({ loaded, total }) => { if (active && total) setProgress(Math.min(99, Math.round(loaded / total * 100))); };
      loadingTask.promise.then(document => {
        if (active) { setPdf(document); setProgress(100); } else document.destroy();
      }).catch(reason => {
        if (active) setError('تعذّر فتح ملف PDF. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
        console.error('PDF load failed', reason);
      });
    } catch (reason) {
      setError('تعذّر بدء عارض PDF.');
      console.error(reason);
    }
    return () => { active = false; try { loadingTask?.destroy(); } catch {} };
  }, [file.url]);
  if (error) return <div className="rounded-2xl border border-rose-300 bg-white p-6 text-center text-sm text-rose-700">{error}<div className="mt-3"><a className="font-bold underline" href={file.url} target="_blank" rel="noreferrer">فتح الملف في المتصفح</a></div></div>;
  if (!pdf) return <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-700"><div className="mx-auto mb-3 h-2 max-w-xs overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-emerald-500 transition-all" style={{ width: progress + '%' }} /></div>{progress ? 'جارٍ تحميل بيانات PDF: ' + progress + '%' : 'جارٍ فتح ملف PDF...'}</div>;
  return <div className="mx-auto w-full max-w-4xl" dir="ltr">
    {Array.from({ length: pdf.numPages }, (_, index) => <PDFPage key={index + 1} pdf={pdf} pageNumber={index + 1} zoom={zoom} />)}
  </div>;
}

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
  const [materials,setMaterials]=useState([]);
  const [materialsLoading,setMaterialsLoading]=useState(false);
  const [materialsError,setMaterialsError]=useState('');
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
    if(page!=='files'||!isMicro||materials.length||materialsLoading||materialsError)return;
    let live=true;
    setMaterialsLoading(true);setMaterialsError('');
    fetch(`${(import.meta.env.VITE_MATERIALS_API_BASE_URL || 'https://study-daily-tasks.vercel.app').replace(/\/+$/, '')}/api/materials`,{headers:{Accept:'application/json'}})
      .then(async response=>{if(!response.ok)throw new Error('تعذّر جلب قائمة الملفات');return response.json();})
      .then(data=>{if(!live)return;const files=Array.isArray(data.files)?data.files:[];setMaterials(files.map((item,index)=>({...item,id:item.pathname||item.url||String(index),name:item.pathname?.split('/').pop()||item.name||'ملف PDF'})));})
      .catch(error=>{console.error(error);if(live)setMaterialsError('تعذّر الاتصال بمخزن الملفات. تحقق من اتصال الإنترنت ثم أعد المحاولة.');})
      .finally(()=>{if(live)setMaterialsLoading(false);});
    return()=>{live=false;};
  },[page,isMicro,materials.length,materialsError]);

  const downloadMaterial=async item=>{
    if(downloadState[item.id]?.loading)return;
    setDownloadState(prev=>({...prev,[item.id]:{loading:true,progress:0,error:''}}));
    try{
      const response=await fetch(item.url);
      if(!response.ok)throw new Error('فشل تنزيل الملف');
      const total=Number(response.headers.get('content-length'))||Number(item.size)||0;
      const reader=response.body?.getReader();
      let blob;
      if(reader){
        const chunks=[];let received=0;
        while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.length;setDownloadState(prev=>({...prev,[item.id]:{loading:true,progress:total?Math.min(99,Math.round(received/total*100)):0,error:''}}));}
        blob=new Blob(chunks,{type:'application/pdf'});
      }else blob=await response.blob();
      const objectUrl=URL.createObjectURL(blob);
      const anchor=document.createElement('a');anchor.href=objectUrl;anchor.download=item.name||'document.pdf';document.body.appendChild(anchor);anchor.click();anchor.remove();
      setDownloadState(prev=>({...prev,[item.id]:{loading:false,progress:100,error:''}}));
      setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
    }catch(error){console.error(error);setDownloadState(prev=>({...prev,[item.id]:{loading:false,progress:0,error:'تعذّر التنزيل، حاول مجدداً.'}}));}
  };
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

    {page==='files'&&<section className="mx-auto max-w-xl space-y-3 px-4 py-6"><div className="mb-4"><h1 className="text-xl font-black">ملفّات {subject}</h1><p className={`mt-1 text-xs ${muted}`}>ملفات PDF الأصلية محفوظة على الإنترنت. افتح أي ملف للقراءة أو نزّله إلى هاتفك.</p></div>
      {materialsLoading&&<div className={`rounded-2xl border p-6 text-center text-sm ${surface}`}>جارٍ تحميل قائمة الملفات من الإنترنت...</div>}
      {materialsError&&<div className={`rounded-2xl border border-rose-500/30 p-5 text-center text-sm ${surface}`}><p>{materialsError}</p><button onClick={()=>{setMaterials([]);setMaterialsError('');}} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-white">إعادة المحاولة</button></div>}
      {!materialsLoading&&!materialsError&&materials.length===0&&<div className={`rounded-2xl border p-8 text-center text-sm ${surface}`}>لا توجد ملفات PDF في مساحة التخزين حالياً.</div>}
      {materials.map(item=>{const state=downloadState[item.id]||{};return <article key={item.id} className={`overflow-hidden rounded-2xl border ${surface}`}>
        <button type="button" onClick={()=>{setFile(item);setZoom(1);setPage('viewer');}} className="flex w-full items-center gap-3 p-4 text-right transition hover:bg-slate-500/5"><FileText className="h-9 w-9 shrink-0 text-rose-500"/><span className="min-w-0 flex-1"><b className="block break-words text-sm leading-6">{item.name}</b><small className={muted}>{item.size?(`${(item.size/1048576).toFixed(1)} MB • PDF`):'ملف PDF • اضغط للعرض'}</small></span><ExternalLink className={`h-4 w-4 shrink-0 ${muted}`}/></button>
        <div className="px-4 pb-3"><button type="button" disabled={state.loading} onClick={()=>downloadMaterial(item)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-70"><Download className="h-4 w-4"/>{state.loading?'جارٍ تنزيل PDF...':'تحميل ملف PDF إلى الهاتف'}</button>
          {(state.loading||state.progress===100)&&<div className={`mt-2 h-2 overflow-hidden rounded-full ${darkMode?'bg-slate-700':'bg-emerald-100'}`} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={state.progress||0}><div className="h-full rounded-full bg-emerald-500 transition-all duration-200" style={{width:(state.progress||0)+'%'}}/></div>}
          {state.loading&&<p className={`mt-1 text-center text-[11px] ${muted}`}>{state.progress?state.progress+'%':'جارٍ بدء التنزيل'}</p>}
          {state.progress===100&&!state.loading&&<p className="mt-1 text-center text-[11px] text-emerald-500">اكتمل تجهيز الملف للتنزيل</p>}
          {state.error&&<p className="mt-2 text-center text-xs text-rose-500">{state.error}</p>}
        </div>
      </article>})}
    </section>}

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
         <PDFReader file={file} zoom={zoom} />
      </div>
    </section>}
  </main>;
}
