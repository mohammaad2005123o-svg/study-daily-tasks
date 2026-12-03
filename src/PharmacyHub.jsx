import React, { useEffect, useRef, useState } from 'react';
import { loadMicrobiologyQuestions } from './microbiology-questions.js';
import { ArrowRight, BookOpen, FlaskConical, FileText, ClipboardList, Trophy, Sun, Moon, Settings, CheckCircle2, XCircle, ChevronLeft, Library, Download, ExternalLink } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileTransfer } from '@capacitor/file-transfer';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const SUBJECTS = ['الأحياء الدقيقة', 'العقاقير', 'الأدوية', 'تكنولوجيا الصيدلة', 'كيمياء الصيدلة', 'القسم العملي'];
// Configure VITE_MATERIALS_BASE_URL with the public HTTPS directory that hosts
// the original PDFs. Keeping the base URL external avoids bundling ~147 MB in the APK.
const MATERIAL_FILES = [];

// Persistent local storage for PDF annotations and prepared downloads.
const LOCAL_DB = 'study-byorabi-library-v2';
function openLocalDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LOCAL_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('annotations')) db.createObjectStore('annotations');
      if (!db.objectStoreNames.contains('downloads')) db.createObjectStore('downloads');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function localGet(store, key) {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const request = tx.objectStore(store).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}
async function localSet(store, key, value) {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => { db.close(); resolve(true); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
const documentKey = file => String(file?.id || file?.url || file?.name || 'pdf');

function PDFPage({ pdf, pageNumber, zoom, file, annotationTool, inkColor, inkSize }) {
  const wrapperRef = useRef(null), canvasRef = useRef(null), inkCanvasRef = useRef(null);
  const [visible, setVisible] = useState(false), [ratio, setRatio] = useState('0.707 / 1');
  const [strokes, setStrokes] = useState([]), [annotationsLoaded, setAnnotationsLoaded] = useState(false);
  const activeStroke = useRef(null), storageKey = documentKey(file) + ':' + pageNumber;
  useEffect(() => { let live=true; localGet('annotations',storageKey).then(value=>{if(live&&Array.isArray(value))setStrokes(value);}).catch(error=>console.warn('Annotation restore failed',error)).finally(()=>{if(live)setAnnotationsLoaded(true);}); return()=>{live=false;}; },[storageKey]);
  useEffect(() => { if(annotationsLoaded)localSet('annotations',storageKey,strokes).catch(error=>console.error('Annotation save failed',error)); },[strokes,storageKey,annotationsLoaded]);
  useEffect(() => {
    const node=wrapperRef.current; if(!node)return;
    if(!('IntersectionObserver' in window)){setVisible(true);return;}
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:'700px 0px'});
    observer.observe(node); return()=>observer.disconnect();
  },[]);
  useEffect(() => {
    if(!pdf||!visible||!canvasRef.current)return;
    let cancelled=false, task;
    (async()=>{try{
      const page=await pdf.getPage(pageNumber); if(cancelled)return;
      const base=page.getViewport({scale:1}); setRatio(base.width+' / '+base.height);
      const availableWidth=Math.max(280,Math.min(window.innerWidth-12,1100));
      const scale=(availableWidth/base.width)*zoom, viewport=page.getViewport({scale});
      const dpr=Math.min(window.devicePixelRatio||1,2), canvas=canvasRef.current;
      const context=canvas.getContext('2d',{alpha:false});
      canvas.width=Math.floor(viewport.width*dpr); canvas.height=Math.floor(viewport.height*dpr);
      canvas.style.width=viewport.width+'px'; canvas.style.height=viewport.height+'px';
      task=page.render({canvasContext:context,viewport:page.getViewport({scale:scale*dpr})}); await task.promise;
    }catch(error){if(!cancelled&&error?.name!=='RenderingCancelledException')console.error('PDF page render failed',pageNumber,error);}})();
    return()=>{cancelled=true;try{task?.cancel();}catch{}};
  },[pdf,pageNumber,zoom,visible]);
  const pointFromEvent=event=>{const rect=event.currentTarget.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))};};
  const drawSegment=(from,to,stroke)=>{const ctx=inkCanvasRef.current?.getContext('2d');if(!ctx)return;ctx.strokeStyle=stroke.color;ctx.lineWidth=stroke.size*2.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(from.x*1000,from.y*1414);ctx.lineTo(to.x*1000,to.y*1414);ctx.stroke();};
  const onPointerDown=event=>{
    if(event.pointerType==='touch'){if(annotationTool)event.preventDefault();return;}
    if(!annotationTool||!annotationsLoaded||(event.pointerType==='mouse'&&event.button!==0))return;
    event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
    const point=pointFromEvent(event);
    if(annotationTool==='eraser'){const radius=inkSize==='small' ? 0.012 : inkSize==='medium' ? 0.025 : 0.045;setStrokes(current=>current.filter(stroke=>!stroke.points.some(p=>Math.hypot(p.x-point.x,p.y-point.y)<radius)));return;}
    const stroke={id:Date.now()+Math.random(),color:inkColor,size:inkSize==='small'?2.5:inkSize==='medium'?5:9,points:[point]};
    activeStroke.current=stroke;drawSegment(point,point,stroke);
  };
  const onPointerMove=event=>{const stroke=activeStroke.current;if(!stroke)return;const point=pointFromEvent(event),previous=stroke.points[stroke.points.length-1];stroke.points.push(point);drawSegment(previous,point,stroke);};
  const finishStroke=()=>{const stroke=activeStroke.current;if(!stroke)return;activeStroke.current=null;setStrokes(current=>[...current,stroke]);const ctx=inkCanvasRef.current?.getContext('2d');if(ctx)ctx.clearRect(0,0,1000,1414);};
  return <div ref={wrapperRef} className="relative mx-auto mb-4 overflow-hidden rounded-lg bg-white shadow-xl" style={{width:'max-content',minWidth:'100%',aspectRatio:ratio}}>
    <canvas ref={canvasRef} className="block max-w-none" aria-label={'صفحة '+pageNumber}/>
    {!visible&&<div className="absolute inset-0 min-h-96 w-full animate-pulse bg-slate-100"/>}
    <svg viewBox="0 0 1000 1414" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{overflow:'visible'}}>
      {strokes.map(stroke=><polyline key={stroke.id} points={stroke.points.map(p=>(p.x*1000)+','+(p.y*1414)).join(' ')} fill="none" stroke={stroke.color} strokeWidth={stroke.size*2.4} strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>
    <canvas ref={inkCanvasRef} width="1000" height="1414" className="absolute inset-0 h-full w-full" style={{pointerEvents:annotationTool?'auto':'none',touchAction:annotationTool?'none':'pan-x pan-y',cursor:annotationTool==='eraser'?'cell':annotationTool==='pen'?'crosshair':'inherit'}} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={finishStroke} onPointerCancel={finishStroke} onPointerLeave={finishStroke} onLostPointerCapture={finishStroke}/>
  </div>;
}
function PDFReader({ file, zoom, annotationTool, inkColor, inkSize }) {
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let active = true;
    let loadingTask;
    setPdf(null); setError(''); setProgress(0);
    try {
      const parsedUrl = new URL(file.url);
      if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'orhopdlwjosqup05.public.blob.vercel-storage.com' || file.contentType !== 'application/pdf') throw new Error('مصدر PDF غير موثوق أو نوع الملف غير صحيح');
      loadingTask = pdfjsLib.getDocument({ url: parsedUrl.href, rangeChunkSize: 262144, disableAutoFetch: false, disableStream: false, isEvalSupported: false, useSystemFonts: true });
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
    {Array.from({ length: pdf.numPages }, (_, index) => <PDFPage key={index + 1} pdf={pdf} pageNumber={index + 1} zoom={zoom} file={file} annotationTool={annotationTool} inkColor={inkColor} inkSize={inkSize} />)}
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
  const viewerGestureRef=useRef({distance:0,zoom:1,lastUpdate:0});
  const [annotationTool,setAnnotationTool]=useState('');
  const [inkColor,setInkColor]=useState('#e53935');
  const [inkSize,setInkSize]=useState('medium');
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
      .then(async data=>{if(!live)return;const files=Array.isArray(data.files)?data.files:[];const normalized=files.filter(item=>{const name=String(item.pathname||item.name||'');let url;try{url=new URL(item.url);}catch{return false;}return /أحياء دقيقة|الأحياء الدقيقة|الاحياء الدقيقة|احياء دقيقة|الأحياء الدقيقه/.test(name)&&item.contentType==='application/pdf'&&url.protocol==='https:'&&url.hostname==='orhopdlwjosqup05.public.blob.vercel-storage.com';}).map((item,index)=>({...item,id:item.pathname||item.url||String(index),name:item.pathname?.split('/').pop()||item.name||'ملف PDF'}));setMaterials(normalized);const saved=await Promise.all(normalized.map(async item=>{try{return [item.id,!!(await localGet('downloads',item.id))];}catch{return [item.id,false];}}));if(live)setDownloadState(previous=>({...previous,...Object.fromEntries(saved.filter(([,ready])=>ready).map(([id])=>[id,{ready:true,downloaded:false,progress:100,loading:false,error:''}]))}));})
      .catch(error=>{console.error(error);if(live)setMaterialsError('تعذّر الاتصال بمخزن الملفات. تحقق من اتصال الإنترنت ثم أعد المحاولة.');})
      .finally(()=>{if(live)setMaterialsLoading(false);});
    return()=>{live=false;};
  },[page,isMicro,materials.length,materialsError]);

  const downloadMaterial=async item=>{
    const current=downloadState[item.id]||{};
    if(current.loading||current.downloaded)return;
    const safeName=String(item.name||'study-material.pdf').split(/[\\/]/).pop().replace(/[\\:*?"<>|]/g,'_');
    setDownloadState(prev=>({...prev,[item.id]:{loading:true,progress:0,error:''}}));
    let progressHandle;
    try{
      const parsedUrl=new URL(item.url);
      if(parsedUrl.protocol!=='https:'||parsedUrl.hostname!=='orhopdlwjosqup05.public.blob.vercel-storage.com'||item.contentType!=='application/pdf')throw new Error('مصدر الملف غير صالح');
      if(Capacitor.isNativePlatform()){
        const directoryPath='Study_ByOrabi';
        try{await Filesystem.mkdir({path:directoryPath,directory:Directory.Documents,recursive:true});}catch(error){if(!String(error?.message||'').toLowerCase().includes('exist'))throw error;}
        const target=await Filesystem.getUri({path:`${directoryPath}/${safeName}`,directory:Directory.Documents});
        progressHandle=await FileTransfer.addListener('progress',event=>{
          const total=Number(event.contentLength)||Number(item.size)||0;
          const progress=total?Math.min(99,Math.round(Number(event.bytes||0)/total*100)):0;
          setDownloadState(prev=>({...prev,[item.id]:{loading:true,progress,error:''}}));
        });
        await FileTransfer.downloadFile({url:parsedUrl.href,path:target.uri,progress:true});
        setDownloadState(prev=>({...prev,[item.id]:{loading:false,downloaded:true,progress:100,error:'',savedPath:`Documents/${directoryPath}/${safeName}`}}));
      }else{
        const response=await fetch(parsedUrl.href);
        if(!response.ok)throw new Error('فشل تنزيل الملف');
        const blob=await response.blob();
        if(blob.type&&blob.type!=='application/pdf')throw new Error('الملف المستلم ليس PDF');
        const verifiedBlob=new Blob([blob],{type:'application/pdf'});
        const objectUrl=URL.createObjectURL(verifiedBlob);
        const anchor=document.createElement('a');anchor.href=objectUrl;anchor.download=safeName;
        document.body.appendChild(anchor);anchor.click();anchor.remove();
        window.setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
        setDownloadState(prev=>({...prev,[item.id]:{loading:false,downloaded:true,progress:100,error:''}}));
      }
    }catch(error){
      console.error('PDF download failed',error);
      setDownloadState(prev=>({...prev,[item.id]:{loading:false,downloaded:false,progress:0,error:'تعذّر حفظ الملف على الهاتف. تحقق من الاتصال والمساحة المتاحة ثم أعد المحاولة.'}}));
    }finally{try{await progressHandle?.remove();}catch{}}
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
  const practicalSections=['مذاكرات','امتحانات','ملفّات وملخصات','دليل طريقة العمل والمخططات'];
  const onViewerTouchStart=event=>{if(annotationTool)return;if(event.touches.length===2){const [a,b]=event.touches;viewerGestureRef.current={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom,lastUpdate:0};}};
  const onViewerTouchMove=event=>{if(annotationTool)return;if(event.touches.length!==2||!viewerGestureRef.current.distance)return;event.preventDefault();const [a,b]=event.touches;const distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);const now=Date.now();if(now-viewerGestureRef.current.lastUpdate<28)return;const next=Math.max(.65,Math.min(3.2,viewerGestureRef.current.zoom*(distance/viewerGestureRef.current.distance)));setZoom(Number(next.toFixed(2)));viewerGestureRef.current.lastUpdate=now;};
  const onViewerTouchEnd=event=>{if(annotationTool)return;if(event.touches.length<2)viewerGestureRef.current.distance=0;};
  const chooseMode=mode=>{if(mode==='automation'){if(isMicro){setQuestions([]);setAnswers({});setPage('quiz');}else setPage('empty');}else setPage('files');};
  const restart=async()=>{setAnswers({});setQuestions([]);setLoadError('');setLoading(true);try{setQuestions(shuffle(await loadMicrobiologyQuestions()));}catch(error){setLoadError('تعذّر تحميل بنك الأسئلة.');}finally{setLoading(false);}};
  return <main dir="rtl" className={`min-h-screen transition-colors duration-300 ${pageBg}`}>
    <header className={`sticky top-0 z-40 flex items-center gap-3 border-b px-4 py-3 backdrop-blur-xl ${darkMode?'bg-slate-950/90 border-slate-800':'bg-white/90 border-slate-200'}`}>
      {page!=='subjects'&&<button onClick={back} aria-label="رجوع" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700':'bg-slate-50 border-slate-200'}`}><ArrowRight className="h-5 w-5"/></button>}
      <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{page==='subjects'?'المكتبة الصيدلانية':page==='viewer'?file?.name:subject}</div><div className={`text-[11px] ${muted}`}>study_ByOrabi • Pharmacy Library</div></div>
      <button onClick={onOpenSettings} aria-label="الإعدادات" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700 text-indigo-300':'bg-slate-50 border-slate-200 text-indigo-700'}`}><Settings className="h-5 w-5"/></button>
      <button onClick={onToggleTheme} aria-label="تبديل المظهر" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700 text-amber-300':'bg-slate-50 border-slate-200 text-slate-700'}`}>{darkMode?<Sun className="h-5 w-5"/>:<Moon className="h-5 w-5"/>}</button>

    </header>

    {page==='subjects'&&<section className="mx-auto max-w-2xl space-y-3 px-4 py-6">
      <div className="mb-5"><div className="flex items-center gap-2 text-xs font-black tracking-widest text-emerald-500"><Library className="h-4 w-4"/> PHARMACY LIBRARY</div><h1 className="mt-3 text-2xl font-black">المواد الخاصة بطلاب الصيدلة</h1><p className={`mt-2 text-sm ${muted}`}>اختر المادة من القائمة.</p></div>
      <div className="flex flex-col gap-3">
      {SUBJECTS.map((name,i)=><button key={name} onClick={()=>chooseSubject(name)} className={`flex min-h-[76px] w-full items-center gap-4 rounded-2xl border p-4 text-right transition hover:border-emerald-400/60 ${surface} ${name==='القسم العملي'?'border-amber-400/60':''}`}><span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border ${name==='القسم العملي'?'border-amber-400/30 bg-gradient-to-br from-amber-300/25 to-yellow-500/10 text-amber-500':'border-emerald-500/20 bg-emerald-500/10 text-emerald-500'}`}><FlaskConical className="h-6 w-6"/></span><span className="min-w-0 flex-1"><span className={`block text-[11px] font-bold ${name==='القسم العملي'?'text-amber-500':'text-emerald-500'}`}>{name==='القسم العملي'?'القسم السادس':'المادة '+String(i+1).padStart(2,'0')}</span><span className="mt-1 block text-base font-extrabold">{name}</span></span><ChevronLeft className={`h-5 w-5 shrink-0 ${muted}`}/></button>)}
      </div>
      <p className={`pt-8 text-center text-xs ${muted}`}>التطبيق مطوَّر بواسطة محمد اعرابي</p>
    </section>}

    {page==='subject-actions'&&<section className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div className="mb-5"><p className="text-xs font-bold tracking-widest text-emerald-500">SUBJECT WORKSPACE</p><h1 className="mt-2 text-2xl font-black">{subject}</h1><p className={`mt-2 text-sm ${muted}`}>{subject==='القسم العملي'?'اختر القسم العملي الذي تريد استعراضه.':'اختر ما تريد فتحه داخل هذه المادة.'}</p></div>
      {subject==='القسم العملي'?<div className="space-y-3">{practicalSections.map(name=><button key={name} onClick={()=>setPage('empty')} className={`flex min-h-20 w-full items-center gap-4 rounded-2xl border border-violet-400/30 bg-gradient-to-l from-violet-500/10 to-white/5 p-4 text-right transition hover:border-violet-400 ${surface}`}><span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white"><BookOpen className="h-6 w-6"/></span><span className="flex-1 font-extrabold">{name}</span><ChevronLeft className={muted}/></button>)}</div>:<>
      <button onClick={()=>chooseMode('automation')} className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-right transition hover:border-violet-400/60 ${surface}`}><span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/10 text-violet-500"><ClipboardList className="h-7 w-7"/></span><span className="flex-1"><b className="block text-lg font-extrabold">أتمتة المادة</b><span className={`mt-1 block text-xs ${muted}`}>اختبارات اختيار من متعدد وتقييم فوري</span></span><ChevronLeft className={muted}/></button>
      <button onClick={()=>chooseMode('files')} className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-right transition hover:border-cyan-400/60 ${surface}`}><span className="grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-500"><FileText className="h-7 w-7"/></span><span className="flex-1"><b className="block text-lg font-extrabold">ملفّات المادة</b><span className={`mt-1 block text-xs ${muted}`}>المراجع والملفات الدراسية</span></span><ChevronLeft className={muted}/></button>
      </>}
    </section>}

    {page==='empty'&&<section className="grid min-h-[70vh] place-items-center px-6"><div className={`w-full max-w-sm rounded-3xl border p-8 text-center ${surface}`}><FileText className={`mx-auto mb-4 h-10 w-10 ${muted}`}/><h2 className="text-xl font-extrabold">القائمة فارغة حالياً</h2><p className={`mt-2 text-xs ${muted}`}>ستظهر المحتويات هنا عند إضافتها.</p></div></section>}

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
      {!materialsLoading&&!materialsError&&(!isMicro||materials.length===0)&&<div className={`rounded-2xl border p-8 text-center text-sm ${surface}`}>{isMicro?'لا توجد ملفات PDF في مساحة تخزين الأحياء الدقيقة حالياً.':'قائمة فارغة — لا توجد ملفات مضافة لهذه المادة بعد.'}</div>}
      {isMicro && materials.map(item=>{const state=downloadState[item.id]||{};return <article key={item.id} className={`overflow-hidden rounded-2xl border ${surface}`}>
        <button type="button" onClick={()=>{setFile(item);setZoom(1);setPage('viewer');}} className="flex w-full items-center gap-3 p-4 text-right transition hover:bg-slate-500/5"><FileText className="h-9 w-9 shrink-0 text-rose-500"/><span className="min-w-0 flex-1"><b className="block break-words text-sm leading-6">{item.name}</b><small className={muted}>{item.size?(`${(item.size/1048576).toFixed(1)} MB • PDF`):'ملف PDF • اضغط للعرض'}</small></span><ExternalLink className={`h-4 w-4 shrink-0 ${muted}`}/></button>
        <div className="px-4 pb-3"><button type="button" disabled={state.loading} onClick={()=>downloadMaterial(item)} className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold transition-colors disabled:opacity-70 ${state.downloaded?'bg-gradient-to-l from-amber-300 via-yellow-400 to-amber-500 text-amber-950 shadow-md shadow-amber-500/20':'bg-emerald-600 text-white'}`}><Download className="h-4 w-4"/>{state.loading?'جارٍ حفظ الملف على الهاتف...':state.downloaded?'تم حفظ الملف على الهاتف':'تحميل الملف إلى الهاتف'}</button>
          {(state.loading||state.progress===100)&&<div className={`mt-2 h-2 overflow-hidden rounded-full ${darkMode?'bg-slate-700':'bg-emerald-100'}`} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={state.progress||0}><div className="h-full rounded-full bg-emerald-500 transition-all duration-200" style={{width:(state.progress||0)+'%'}}/></div>}
          {state.loading&&<p className={`mt-1 text-center text-[11px] ${muted}`}>{state.progress?state.progress+'%':'جارٍ بدء التنزيل'}</p>}
          {state.downloaded&&!state.loading&&<p className="mt-1 text-center text-[11px] text-emerald-500">تم حفظ الملف بنجاح {state.savedPath?`في ${state.savedPath}`:''}</p>}
          {state.error&&<p className="mt-2 text-center text-xs text-rose-500">{state.error}</p>}
        </div>
      </article>})}
    </section>}

    {page==='viewer'&&file&&<section className="mx-auto flex min-h-[calc(100dvh-64px)] max-w-5xl flex-col p-0">
      <div className={`min-h-[calc(100dvh-142px)] flex-1 overflow-auto overscroll-contain px-1 pb-28 pt-2 ${darkMode?'bg-slate-950':'bg-slate-200'}`} style={{WebkitOverflowScrolling:'touch',touchAction:'pan-x pan-y'}} onTouchStart={onViewerTouchStart} onTouchMove={onViewerTouchMove} onTouchEnd={onViewerTouchEnd} onTouchCancel={onViewerTouchEnd}>
        <PDFReader file={file} zoom={zoom} annotationTool={annotationTool} inkColor={inkColor} inkSize={inkSize} />
      </div>
      <div className={`fixed bottom-0 left-0 right-0 z-50 border-t px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 shadow-[0_-8px_30px_rgba(0,0,0,.12)] backdrop-blur-2xl ${darkMode?'border-slate-700 bg-slate-950/95':'border-slate-200 bg-white/95'}`}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="قلم" onClick={()=>setAnnotationTool(v=>v==='pen'?'':'pen')} className={`grid h-11 w-11 place-items-center rounded-xl border transition ${annotationTool==='pen'?'border-indigo-500 bg-indigo-500/15 text-indigo-500':'border-transparent bg-slate-500/10'}`}><span className="text-xl">✎</span></button>
            {['#e53935','#16a34a','#2563eb'].map(color=><button key={color} type="button" aria-label={`لون ${color}`} onClick={()=>{setInkColor(color);setAnnotationTool('pen');}} className={`h-7 w-7 rounded-full border-2 transition-transform ${inkColor===color&&annotationTool==='pen'?'scale-125 border-slate-500':'border-white/70'}`} style={{backgroundColor:color}} />)}
          </div>
          <div className="flex items-center gap-1">
            {['small','medium','large'].map((size,index)=><button key={size} type="button" onClick={()=>setInkSize(size)} className={`rounded-lg px-2 py-2 text-[10px] font-bold ${inkSize===size?'bg-indigo-600 text-white':'bg-slate-500/10'}`}>{['صغير','متوسط','كبير'][index]}</button>)}
          </div>
          <button type="button" onClick={()=>setAnnotationTool(v=>v==='eraser'?'':'eraser')} className={`flex h-11 items-center gap-1 rounded-xl px-3 text-xs font-bold transition ${annotationTool==='eraser'?'bg-rose-500 text-white':'bg-slate-500/10'}`}><span className="text-lg">▱</span> ممحاة</button>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="تصغير" onClick={()=>setZoom(z=>Math.max(.65,Number((z-.15).toFixed(2))))} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-500/10 text-lg font-black">−</button>
            <button type="button" aria-label="تكبير" onClick={()=>setZoom(z=>Math.min(3.2,Number((z+.15).toFixed(2))))} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-500/10 text-lg font-black">＋</button>
          </div>
        </div>
        <div className="mx-auto mt-1 max-w-3xl text-center text-[9px] opacity-55">تُحفظ ملاحظاتك تلقائياً • السحب بالإصبع للتمرير، والقلم اللمسي للكتابة</div>
      </div>
    </section>}
  </main>;
}
