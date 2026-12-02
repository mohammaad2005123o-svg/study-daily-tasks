import React, { useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { loadMicrobiologyQuestions } from './microbiology-questions.js';
import { ArrowRight, BookOpen, FlaskConical, FileText, ClipboardList, Trophy, Sun, Moon, Settings, CheckCircle2, XCircle, ChevronLeft, Library, Download, ExternalLink } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const NativeDownloads = registerPlugin('NativeDownloads');
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const SUBJECTS = ['الأحياء الدقيقة', 'العقاقير', 'الأدوية', 'تكنولوجيا الصيدلة', 'كيمياء الصيدلة'];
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

  useEffect(() => {
    let live = true;
    localGet('annotations', storageKey)
      .then(value => { if (live && Array.isArray(value)) setStrokes(value); })
      .catch(error => console.warn('Annotation restore failed', error))
      .finally(() => { if (live) setAnnotationsLoaded(true); });
    return () => { live = false; };
  }, [storageKey]);

  useEffect(() => {
    if (annotationsLoaded) localSet('annotations', storageKey, strokes).catch(error => console.error('Annotation save failed', error));
  }, [strokes, storageKey, annotationsLoaded]);

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      setVisible(Boolean(entries[0]?.isIntersecting));
    }, { rootMargin: '900px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdf || !canvas) return;
    if (!visible) {
      canvas.width = 0;
      canvas.height = 0;
      return;
    }
    let cancelled = false;
    let renderTask;
    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        setRatio(base.width + ' / ' + base.height);
        const availableWidth = Math.max(280, Math.min(window.innerWidth - 16, 1100));
        const scale = (availableWidth / base.width) * zoom;
        const viewport = page.getViewport({ scale });
        const pixelBudgetScale = Math.sqrt(16000000 / Math.max(1, viewport.width * viewport.height));
        const outputScale = Math.max(1, Math.min(window.devicePixelRatio || 1, 2.5, pixelBudgetScale));
        canvas.width = Math.ceil(viewport.width * outputScale);
        canvas.height = Math.ceil(viewport.height * outputScale);
        canvas.style.width = viewport.width + 'px';
        canvas.style.height = viewport.height + 'px';
        const context = canvas.getContext('2d', { alpha: false });
        renderTask = page.render({
          canvasContext: context,
          viewport,
          transform: [outputScale, 0, 0, outputScale, 0, 0],
          background: 'rgb(255,255,255)',
          intent: 'display'
        });
        await renderTask.promise;
      } catch (error) {
        if (!cancelled && error?.name !== 'RenderingCancelledException') console.error('PDF page render failed', pageNumber, error);
      }
    })();
    return () => {
      cancelled = true;
      try { renderTask?.cancel(); } catch {}
    };
  }, [pdf, pageNumber, zoom, visible]);

  const pointFromEvent = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / Math.max(1, rect.height)))
    };
  };

  const drawSegment = (from, to, stroke) => {
    const context = inkCanvasRef.current?.getContext('2d');
    if (!context) return;
    context.setTransform(1000, 0, 0, 1414, 0, 0);
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.size * 2.4 / 1000;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.stroke();
  };

  const eraseAt = point => {
    const radius = inkSize === 'small' ? 0.012 : inkSize === 'medium' ? 0.025 : 0.045;
    setStrokes(current => current.filter(stroke =>
      !stroke.points.some(p => Math.hypot(p.x - point.x, p.y - point.y) < radius)
    ));
  };

  const onPointerDown = event => {
    if (!annotationTool || !annotationsLoaded || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
    const point = pointFromEvent(event);
    if (annotationTool === 'eraser') {
      activeStroke.current = { kind: 'eraser' };
      eraseAt(point);
      return;
    }
    const stroke = {
      kind: 'pen',
      id: Date.now() + Math.random(),
      color: inkColor,
      size: inkSize === 'small' ? 2.5 : inkSize === 'medium' ? 5 : 9,
      points: [point]
    };
    activeStroke.current = stroke;
    drawSegment(point, point, stroke);
  };

  const onPointerMove = event => {
    const active = activeStroke.current;
    if (!active) return;
    const point = pointFromEvent(event);
    if (active.kind === 'eraser') { eraseAt(point); return; }
    const previous = active.points[active.points.length - 1];
    active.points.push(point);
    drawSegment(previous, point, active);
  };

  const finishStroke = () => {
    const active = activeStroke.current;
    if (!active) return;
    activeStroke.current = null;
    if (active.kind === 'pen') setStrokes(current => [...current, active]);
    const context = inkCanvasRef.current?.getContext('2d');
    if (context) { context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, 1000, 1414); }
  };

  return <div ref={wrapperRef} data-pdf-page="true" className="relative mx-auto mb-4 overflow-hidden rounded-lg bg-white shadow-xl" style={{ width: 'max-content', minWidth: '100%', aspectRatio: ratio }}>
    <canvas ref={canvasRef} className="block max-w-none" aria-label={'صفحة ' + pageNumber} />
    {!visible && <div className="absolute inset-0 min-h-96 w-full animate-pulse bg-slate-100" />}
    <svg viewBox="0 0 1000 1414" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" style={{ overflow: 'visible' }}>
      {strokes.map(stroke => <polyline key={stroke.id} points={stroke.points.map(p => (p.x * 1000) + ',' + (p.y * 1414)).join(' ')} fill="none" stroke={stroke.color} strokeWidth={stroke.size * 2.4} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
    <canvas
      ref={inkCanvasRef}
      width="1000"
      height="1414"
      className="absolute inset-0 h-full w-full"
      style={{
        pointerEvents: annotationTool ? 'auto' : 'none',
        touchAction: annotationTool ? 'none' : 'pan-y pinch-zoom',
        cursor: annotationTool === 'eraser' ? 'cell' : annotationTool === 'pen' ? 'crosshair' : 'inherit'
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      onLostPointerCapture={finishStroke}
    />
  </div>;
}

function PDFReader({ file, zoom, annotationTool, inkColor, inkSize, onReady }) {
  const readerRef = useRef(null);
  const touchStart = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let active = true;
    let loadingTask;
    setPdf(null);
    setError('');
    setProgress(0);
    try {
      loadingTask = pdfjsLib.getDocument({
        url: file.url,
        rangeChunkSize: 131072,
        disableAutoFetch: false,
        disableStream: false,
        useSystemFonts: true
      });
      loadingTask.onProgress = ({ loaded, total }) => {
        if (active && total) setProgress(Math.min(99, Math.round(loaded / total * 100)));
      };
      loadingTask.promise.then(async document => {
        try {
          // Fetch the complete PDF once and persist it locally. The green action
          // becomes "Open file" only after this cache is prepared.
          const bytes = await document.getData();
          if (!active) { document.destroy(); return; }
          try {
            await localSet('downloads', documentKey(file), new Blob([bytes], { type: 'application/pdf' }));
          } catch (cacheError) {
            console.warn('Local PDF cache could not be saved; keeping the live reader available:', cacheError);
          }
          if (active) { setPdf(document); setProgress(100); onReady?.(true); }
          else document.destroy();
        } catch (reason) {
          if (active) setError('تعذّر تحميل ملف PDF كاملاً. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
          console.error('PDF full download failed', reason);
          try { document.destroy(); } catch {}
        }
      }).catch(reason => {
        if (active) setError('تعذّر فتح ملف PDF. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
        console.error('PDF load failed', reason);
      });
    } catch (reason) {
      setError('تعذّر بدء عارض PDF.');
      console.error(reason);
    }
    return () => {
      active = false;
      try { loadingTask?.destroy(); } catch {}
    };
  }, [file.url]);

  if (error) return <div className="rounded-2xl border border-rose-300 bg-white p-6 text-center text-sm text-rose-700">{error}<div className="mt-3"><a className="font-bold underline" href={file.url} target="_blank" rel="noreferrer">فتح الملف في المتصفح</a></div></div>;
  if (!pdf) return <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-700"><div className="mx-auto mb-3 h-2 max-w-xs overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-emerald-500 transition-all" style={{ width: progress + '%' }} /></div>{progress ? 'جارٍ تحميل بيانات PDF: ' + progress + '%' : 'جارٍ فتح ملف PDF...'}</div>;

  return <div ref={readerRef} className="mx-auto w-full max-w-4xl" dir="ltr"
    onTouchStart={event=>{if(annotationTool)return;const touch=event.touches?.[0];if(touch)touchStart.current={x:touch.clientX,y:touch.clientY};}}
    onTouchEnd={event=>{if(annotationTool||!touchStart.current)return;const touch=event.changedTouches?.[0];const start=touchStart.current;touchStart.current=null;if(!touch)return;const dx=touch.clientX-start.x,dy=touch.clientY-start.y;if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.2)return;const scroller=readerRef.current?.parentElement;const pages=Array.from(readerRef.current?.querySelectorAll('[data-pdf-page="true"]')||[]);if(!scroller||!pages.length)return;const top=scroller.getBoundingClientRect().top;let current=0,best=Infinity;pages.forEach((node,index)=>{const distance=Math.abs(node.getBoundingClientRect().top-top);if(distance<best){best=distance;current=index;}});const next=Math.max(0,Math.min(pages.length-1,current+(dx<0?1:-1)));const target=pages[next];const scrollTop=scroller.scrollTop+target.getBoundingClientRect().top-top;scroller.scrollTo({top:scrollTop,behavior:'smooth'});}}
  >
    {Array.from({ length: pdf.numPages }, (_, index) =>
      <PDFPage key={index + 1} pdf={pdf} pageNumber={index + 1} zoom={zoom} file={file} annotationTool={annotationTool} inkColor={inkColor} inkSize={inkSize} />
    )}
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
  const [annotationTool,setAnnotationTool]=useState('');
  const [inkColor,setInkColor]=useState('#e53935');
  const [inkSize,setInkSize]=useState('medium');
  const [loading,setLoading]=useState(false);
  const [loadError,setLoadError]=useState('');
  const [downloadState,setDownloadState]=useState({});
  const [readerReady,setReaderReady]=useState({});
  const [materials,setMaterials]=useState([]);
  const [materialsLoading,setMaterialsLoading]=useState(false);
  const [materialsError,setMaterialsError]=useState('');
  const [permissionPrompt,setPermissionPrompt]=useState(false);
  const [permissionBusy,setPermissionBusy]=useState(false);
  const [permissionMessage,setPermissionMessage]=useState('');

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
    if(Capacitor.getPlatform()!=='android') return;
    let active=true;
    (async()=>{
      try{
        const status=await NativeDownloads.checkPermissions();
        const needsNotification=status?.notifications!=='granted';
        const needsLegacy=status?.legacyStorage!=='granted';
        if(active&&(needsNotification||needsLegacy)){
          const alreadyAsked=localStorage.getItem('study-download-permission-prompt-v1')==='shown';
          if(!alreadyAsked) setPermissionPrompt(true);
        }
      }catch(error){console.warn('Download permission check unavailable:',error);}
    })();
    return()=>{active=false;};
  },[]);

  const requestDownloadPermissions=async()=>{
    setPermissionBusy(true);setPermissionMessage('');
    try{
      const result=await NativeDownloads.requestPermissions();
      const notificationOk=result?.notifications==='granted'||result?.notifications==='prompt';
      const storageOk=result?.legacyStorage==='granted'||result?.legacyStorage==='prompt';
      if(notificationOk&&storageOk){
        setPermissionMessage('تم ضبط أذونات التنزيل المتاحة. يمكنك الآن تنزيل الملفات.');
        setPermissionPrompt(false);
      }else{
        setPermissionMessage('بعض الأذونات لم تُمنح. يمكنك تفعيل الإشعارات من إعدادات التطبيق. لا يحتاج التنزيل إلى إذن تخزين واسع في إصدارات Android الحديثة، ويمكنك فتح الملف في Chrome.');
      }
    }catch(error){
      setPermissionMessage('لم يكتمل طلب الأذونات: '+(error?.message||'يمكنك المتابعة وفتح الملفات عبر Chrome.'));
    }finally{
      setPermissionBusy(false);
      localStorage.setItem('study-download-permission-prompt-v1','shown');
    }
  };

  const dismissPermissionPrompt=()=>{
    localStorage.setItem('study-download-permission-prompt-v1','shown');
    setPermissionPrompt(false);
  };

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
      .then(data=>{if(!live)return;const files=Array.isArray(data.files)?data.files:[];const normalized=files.map((item,index)=>({...item,id:item.pathname||item.url||String(index),name:item.pathname?.split('/').pop()||item.name||'ملف PDF'}));setMaterials(normalized);})
      .catch(error=>{console.error(error);if(live)setMaterialsError('تعذّر الاتصال بمخزن الملفات. تحقق من اتصال الإنترنت ثم أعد المحاولة.');})
      .finally(()=>{if(live)setMaterialsLoading(false);});
    return()=>{live=false;};
  },[page,isMicro,materials.length,materialsError]);

  const downloadMaterial=async item=>{
    const current=downloadState[item.id]||{};
    if(current.loading||current.queued)return;
    if(!item?.url||!/^https:\/\//i.test(item.url)){
      setDownloadState(prev=>({...prev,[item.id]:{loading:false,queued:false,downloaded:false,progress:0,error:'رابط الملف غير صالح. أعد تحميل قائمة الملفات.'}}));
      return;
    }
    if(Capacitor.getPlatform()!=='android'){
      // A normal browser download works only when the remote host permits it.
      const link=document.createElement('a');
      link.href=item.url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.download=item.name||'document.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setDownloadState(prev=>({...prev,[item.id]:{loading:false,queued:false,downloaded:false,progress:0,error:'تم فتح رابط الملف. استخدم تنزيل/حفظ من عارض الملف إذا لم يبدأ التنزيل تلقائياً.'}}));
      return;
    }
    setDownloadState(prev=>({...prev,[item.id]:{loading:true,queued:false,downloaded:false,progress:0,error:''}}));
    try{
      // Android DownloadManager downloads directly from the public Blob URL,
      // independently of the WebView and continues after the app is closed.
      const result=await NativeDownloads.enqueue({
        url:item.url.trim(),
        fileName:item.name||'study-material.pdf',
        title:item.name||'تنزيل ملف الدراسة'
      });
      const downloadId=Number(result?.downloadId);
      if(!Number.isFinite(downloadId)||downloadId<=0)throw new Error('Android لم يُرجع معرّف تنزيل صالحاً');
      setDownloadState(prev=>({...prev,[item.id]:{loading:true,queued:true,downloaded:false,progress:0,error:'',downloadId}}));
      let consecutiveErrors=0;
      while(true){
        await new Promise(resolve=>setTimeout(resolve,1500));
        try{
          const status=await NativeDownloads.getDownloadStatus({downloadId});
          consecutiveErrors=0;
          const total=Number(status.totalBytes)||0;
          const received=Number(status.bytesDownloaded)||0;
          const progress=total>0?Math.min(99,Math.floor(received/total*100)):0;
          if(status.status==='SUCCESSFUL'){
            setDownloadState(prev=>({...prev,[item.id]:{loading:false,queued:false,downloaded:true,progress:100,error:'',downloadId}}));
            break;
          }
          if(status.status==='FAILED'){
            throw new Error('فشل Android DownloadManager، رمز الخطأ: '+status.reason);
          }
          setDownloadState(prev=>({...prev,[item.id]:{...prev[item.id],loading:true,queued:true,downloaded:false,progress,error:''}}));
        }catch(error){
          if(String(error?.message||'').includes('فشل Android DownloadManager'))throw error;
          consecutiveErrors++;
          // Do not cancel or report failure for a download already accepted by Android.
          // DownloadManager continues in the system even if status polling is temporarily unavailable.
          if(consecutiveErrors>=8){
            setDownloadState(prev=>({...prev,[item.id]:{...prev[item.id],loading:false,queued:true,downloaded:false,error:'أُرسل الملف إلى مدير تنزيلات Android. تابع تقدمه من إشعارات الهاتف أو مجلد Downloads.'}}));
            break;
          }
        }
      }
    }catch(error){
      console.error('Native PDF download failed:',error);
      // Reliable fallback: hand the original HTTPS URL to Android's external browser.
      try{
        await NativeDownloads.openInBrowser({url:item.url.trim()});
        setDownloadState(prev=>({...prev,[item.id]:{loading:false,queued:false,downloaded:false,progress:0,error:'تعذّر التنزيل المباشر داخل التطبيق، لذلك فتحنا رابط الملف في المتصفح. اضغط تنزيل أو Download لحفظه في الهاتف.'}}));
      }catch(browserError){
        console.error('Could not open external browser:',browserError);
        setDownloadState(prev=>({...prev,[item.id]:{loading:false,queued:false,downloaded:false,progress:0,error:'تعذّر بدء التنزيل وفتح المتصفح. استخدم زر «فتح في Chrome» أدناه أو تحقق من اتصال الإنترنت.'}}));
      }
    }
  };

  const openMaterial=async item=>{
    let nextFile=item;
    try{
      const cached=await localGet('downloads',documentKey(item));
      if(cached instanceof Blob&&cached.size>0){
        nextFile={...item,url:URL.createObjectURL(cached),localObjectUrl:true};
      }
    }catch(error){console.warn('Could not read cached PDF; opening the online copy:',error);}
    setFile(nextFile);setZoom(1);setPage('viewer');
  };

  useEffect(()=>()=>{if(file?.localObjectUrl&&file.url)URL.revokeObjectURL(file.url);},[file]);

  const openMaterialInBrowser=async item=>{
    if(!item?.url||!String(item.url).toLowerCase().startsWith('https://')){
      setDownloadState(prev=>({...prev,[item.id]:{...prev[item.id],error:'رابط الملف غير صالح.'}}));
      return;
    }
    try{
      if(Capacitor.getPlatform()==='android') await NativeDownloads.openInBrowser({url:item.url.trim()});
      else window.open(item.url,'_blank','noopener,noreferrer');
      setDownloadState(prev=>({...prev,[item.id]:{...prev[item.id],loading:false,queued:false,error:'فتحنا رابط الملف في المتصفح. اختر تنزيل/Download لحفظه على الهاتف.'}}));
    }catch(error){
      console.error('Open browser failed:',error);
      setDownloadState(prev=>({...prev,[item.id]:{...prev[item.id],loading:false,queued:false,error:'لم نتمكن من فتح المتصفح: '+(error?.message||'حاول مجدداً')}}));
    }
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
      {!isMicro&&<div className={`rounded-2xl border p-8 text-center text-sm ${surface}`}><FileText className={`mx-auto mb-3 h-9 w-9 ${muted}`}/><b className="block">لا توجد ملفات مضافة لهذه المادة حالياً</b><p className={`mt-2 text-xs ${muted}`}>قائمة ملفات الأحياء الدقيقة مخصصة لتلك المادة فقط.</p></div>}
      {isMicro&&materialsLoading&&<div className={`rounded-2xl border p-6 text-center text-sm ${surface}`}>جارٍ تحميل قائمة الملفات من الإنترنت...</div>}
      {isMicro&&materialsError&&<div className={`rounded-2xl border border-rose-500/30 p-5 text-center text-sm ${surface}`}><p>{materialsError}</p><button onClick={()=>{setMaterials([]);setMaterialsError('');}} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-white">إعادة المحاولة</button></div>}
      {isMicro&&!materialsLoading&&!materialsError&&materials.length===0&&<div className={`rounded-2xl border p-8 text-center text-sm ${surface}`}>لا توجد ملفات PDF في مساحة تخزين الأحياء الدقيقة حالياً.</div>}
      {isMicro&&materials.map(item=>{const state=downloadState[item.id]||{};return <article key={item.id} className={`overflow-hidden rounded-2xl border ${surface}`}>
        <div className="flex w-full items-center gap-3 p-4 text-right"><FileText className="h-9 w-9 shrink-0 text-rose-500"/><span className="min-w-0 flex-1"><b className="block break-words text-sm leading-6">{item.name}</b><small className={muted}>{item.size?(`${(item.size/1048576).toFixed(1)} MB • PDF`):'ملف PDF'}</small></span></div>
        <div className="px-4 pb-3"><button type="button" onClick={()=>openMaterial(item)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-emerald-700"><FileText className="h-4 w-4"/>{readerReady[item.id]?'فتح الملف':'تحميل الملف وعرضه'}</button>
          {readerReady[item.id]&&<button type="button" disabled={state.loading||state.queued||state.downloaded} onClick={()=>downloadMaterial(item)} className="mt-2 mx-auto flex min-h-9 w-[82%] items-center justify-center gap-2 rounded-lg bg-gradient-to-l from-amber-300 via-yellow-400 to-amber-500 px-3 py-2 text-[11px] font-extrabold text-amber-950 shadow-sm shadow-amber-500/20 disabled:opacity-70"><Download className="h-3.5 w-3.5"/>{state.downloaded?'تم حفظه في الهاتف':state.queued?'التنزيل جارٍ في الخلفية':state.loading?'جارٍ حفظ الملف...':'حفظ نسخة في الهاتف'}</button>}
          {(state.loading||state.queued||state.downloaded)&&<div className={`mt-2 h-2 overflow-hidden rounded-full ${darkMode?'bg-slate-700':'bg-emerald-100'}`} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={state.progress||0}><div className="h-full rounded-full bg-emerald-500 transition-all duration-200" style={{width:(state.progress||0)+'%'}}/></div>}
          {(state.loading||state.queued)&&<p className={`mt-1 text-center text-[11px] ${muted}`}>{state.progress?state.progress+'% تم تنزيله':state.loading?'جارٍ إرسال الملف إلى مدير تنزيلات Android...':'التنزيل مستمر في الخلفية. تحقق من إشعارات الهاتف.'}</p>}
          {state.downloaded&&!state.loading&&!state.queued&&<p className="mt-1 text-center text-[11px] text-emerald-500">اكتمل التنزيل. ستجد الملف في مجلد Downloads في الهاتف.</p>}
          {state.error&&<p className="mt-2 text-center text-xs text-rose-500">{state.error}</p>}
          <button type="button" onClick={()=>openMaterialInBrowser(item)} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"><ExternalLink className="h-4 w-4"/> فتح الملف في Chrome / المتصفح</button>
        </div>
      </article>})}
    </section>}

    {page==='viewer'&&file&&<section className="mx-auto flex h-[calc(100dvh-64px)] min-h-0 max-w-5xl flex-col overflow-hidden p-0">
      <div className={`min-h-0 w-full flex-1 overflow-y-auto overflow-x-auto overscroll-y-contain px-1 pb-36 pt-2 ${darkMode?'bg-slate-950':'bg-slate-200'}`} style={{WebkitOverflowScrolling:'touch',touchAction:'pan-y pinch-zoom'}}>
        <PDFReader file={file} zoom={zoom} annotationTool={annotationTool} inkColor={inkColor} inkSize={inkSize} onReady={()=>setReaderReady(prev=>({...prev,[file.id||file.url]:true}))} />
      </div>
      <div className={`fixed bottom-0 left-0 right-0 z-50 border-t px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 shadow-[0_-8px_30px_rgba(0,0,0,.12)] backdrop-blur-2xl ${darkMode?'border-slate-700 bg-slate-950/95':'border-slate-200 bg-white/95'}`}>
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2">
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="التمرير" title="وضع التمرير" onClick={()=>setAnnotationTool('')} className={`grid h-11 w-11 place-items-center rounded-xl border transition ${!annotationTool?'border-emerald-500 bg-emerald-500/15 text-emerald-600':'border-transparent bg-slate-500/10'}`}><span className="text-xl">↕</span></button>
            <button type="button" aria-label="قلم" title="وضع الكتابة" onClick={()=>setAnnotationTool(v=>v==='pen'?'':'pen')} className={`grid h-11 w-11 place-items-center rounded-xl border transition ${annotationTool==='pen'?'border-indigo-500 bg-indigo-500/15 text-indigo-500':'border-transparent bg-slate-500/10'}`}><span className="text-xl">✎</span></button>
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
        <div className="mx-auto mt-1 max-w-3xl text-center text-[9px] opacity-65">{annotationTool==='pen'?'وضع الكتابة نشط • اضغط «التمرير» للتنقل بين الصفحات':annotationTool==='eraser'?'وضع الممحاة نشط • اضغط «التمرير» للتنقل بين الصفحات':'وضع التمرير نشط • اختر القلم للكتابة • تُحفظ الملاحظات تلقائياً'}</div>
      </div>
    </section>}
      {permissionPrompt&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-labelledby="download-permission-title">
        <div className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl ${darkMode?'border-slate-700 bg-slate-900 text-white':'border-slate-200 bg-white text-slate-900'}`} dir="rtl">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600"><Download className="h-6 w-6"/></div>
          <h2 id="download-permission-title" className="text-lg font-black">تجهيز أذونات التنزيل</h2>
          <p className={`mt-2 text-sm leading-7 ${muted}`}>حتى تظهر إشعارات تقدم التنزيل، قد يطلب Android إذن الإشعارات. وعلى إصدارات Android القديمة فقط قد يطلب إذن التخزين. لا يحتاج التنزيل إلى إذن الوصول الشامل للملفات في الإصدارات الحديثة.</p>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" disabled={permissionBusy} onClick={requestDownloadPermissions} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60">{permissionBusy?'جارٍ طلب الأذونات...':'تفعيل الأذونات اللازمة'}</button>
            <button type="button" onClick={dismissPermissionPrompt} className="min-h-10 rounded-xl bg-slate-500/10 px-4 py-2 text-sm font-bold">ليس الآن</button>
          </div>
        </div>
      </div>}
      {permissionMessage&&<div className="fixed bottom-4 left-4 right-4 z-[101] mx-auto max-w-md rounded-xl bg-slate-900 px-4 py-3 text-center text-xs font-bold text-white shadow-xl">{permissionMessage}<button onClick={()=>setPermissionMessage('')} className="mr-3 underline">إغلاق</button></div>}
  </main>;
}
