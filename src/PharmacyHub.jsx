import React, { useEffect, useRef, useState } from 'react';
import { loadMicrobiologyQuestions } from './microbiology-questions.js';
import { ArrowRight, BookOpen, BookOpenCheck, Microscope, Leaf, Pill, FlaskConical, Atom, ClipboardCheck, NotebookPen, FileStack, Workflow, FolderOpen, FileText, ClipboardList, Trophy, Sun, Moon, Settings, CheckCircle2, XCircle, ChevronLeft, Library, Download } from 'lucide-react';
import { Capacitor, registerPlugin } from '@capacitor/core';

const SUBJECTS = [
  {name:'الأحياء الدقيقة',label:'MICROBIOLOGY',detail:'الكائنات الدقيقة والمختبر',Icon:Microscope,tile:'bg-emerald-500/10 text-emerald-500',wash:'from-emerald-500/15'},
  {name:'العقاقير',label:'PHARMACOGNOSY',detail:'مصادر العقاقير والنباتات الطبية',Icon:Leaf,tile:'bg-lime-500/10 text-lime-600',wash:'from-lime-500/15'},
  {name:'الأدوية',label:'PHARMACOLOGY',detail:'الأدوية وتأثيراتها',Icon:Pill,tile:'bg-violet-500/10 text-violet-500',wash:'from-violet-500/15'},
  {name:'تكنولوجيا الصيدلة',label:'PHARMACEUTICS',detail:'التصنيع والأشكال الصيدلانية',Icon:FlaskConical,tile:'bg-cyan-500/10 text-cyan-600',wash:'from-cyan-500/15'},
  {name:'كيمياء الصيدلة',label:'PHARMACEUTICAL CHEMISTRY',detail:'البنية والتحليل الكيميائي',Icon:Atom,tile:'bg-blue-500/10 text-blue-500',wash:'from-blue-500/15'},
  {name:'القسم العملي',label:'PRACTICAL SECTION',detail:'المذاكرات والامتحانات العملية',Icon:ClipboardCheck,tile:'bg-amber-500/10 text-amber-600',wash:'from-amber-500/15'}
];
// The Drive catalogue and PDF streams use the authenticated Vercel API.
// PDFs stay out of the APK; only the API base URL is configured for native builds.
const MATERIALS_API_BASE_URL = () => {
  const configured = import.meta.env.VITE_MATERIALS_API_BASE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  return Capacitor.isNativePlatform()
    ? 'https://stady-by-orabi-0-1.vercel.app'
    : window.location.origin;
};

function isTrustedMaterialsUrl(value) {
  try {
    const url = new URL(value);
    const base = new URL(MATERIALS_API_BASE_URL());
    return url.protocol === 'https:' &&
      url.hostname === base.hostname &&
      url.pathname.startsWith('/api/materials-drive');
  } catch {
    return false;
  }
}

const NativeDownloads = registerPlugin('NativeDownloads');

function PDFPage({ pdf, pageNumber, zoom }) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [ratio, setRatio] = useState('0.707 / 1');

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '900px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!pdf || !visible || !canvasRef.current) return;
    let cancelled = false;
    let renderTask;
    (async () => {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;
        const base = page.getViewport({ scale: 1 });
        setRatio(base.width + ' / ' + base.height);
        const availableWidth = Math.max(280, Math.min(window.innerWidth - 24, 1440));
        const scale = (availableWidth / base.width) * zoom;
        const viewport = page.getViewport({ scale });
        const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 3.25);
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = viewport.width + 'px';
        canvas.style.height = viewport.height + 'px';
        const context = canvas.getContext('2d', { alpha: false });
        renderTask = page.render({
          canvasContext: context,
          viewport: page.getViewport({ scale: scale * dpr })
        });
        await renderTask.promise;
      } catch (error) {
        if (!cancelled && error?.name !== 'RenderingCancelledException') {
          console.error('PDF page render failed', pageNumber, error);
        }
      }
    })();
    return () => {
      cancelled = true;
      try { renderTask?.cancel(); } catch {}
    };
  }, [pdf, pageNumber, zoom, visible]);

  return (
    <div ref={wrapperRef} className="relative mx-auto mb-4 w-max min-w-full overflow-visible rounded-lg bg-white shadow-xl"
      style={{ width: 'max-content', minWidth: '100%', aspectRatio: ratio }}>
      <canvas ref={canvasRef} className="block max-w-none" aria-label={'صفحة ' + pageNumber} />
      {!visible && <div className="absolute inset-0 min-h-96 w-full animate-pulse bg-slate-100" />}
    </div>
  );
}

function PDFReader({ file, zoom, user }) {
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let active = true;
    let loadingTask;
    setPdf(null);
    setError('');
    setProgress(0);

    (async () => {
      try {
        const idToken = await user?.getIdToken();
        if (!idToken) throw new Error('يلزم تسجيل الدخول لفتح الملف');
        const parsedUrl = new URL(file.url);
        if (!isTrustedMaterialsUrl(parsedUrl.href) || file.contentType !== 'application/pdf') {
          throw new Error('مصدر PDF غير موثوق أو نوع الملف غير صحيح');
        }

        const [pdfjsModule, workerModule] = await Promise.all([
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        ]);
        if (!active) return;
        pdfjsModule.GlobalWorkerOptions.workerSrc = workerModule.default;
        loadingTask = pdfjsModule.getDocument({
          url: parsedUrl.href,
          httpHeaders: { Authorization: `Bearer ${idToken}` },
          rangeChunkSize: 262144,
          disableAutoFetch: false,
          disableStream: false,
          isEvalSupported: false,
          useSystemFonts: true
        });
        loadingTask.onProgress = ({ loaded, total }) => {
          if (active && total) setProgress(Math.min(99, Math.round(loaded / total * 100)));
        };
        const document = await loadingTask.promise;
        if (active) {
          setPdf(document);
          setProgress(100);
        } else {
          document.destroy();
        }
      } catch (reason) {
        if (active) setError('تعذّر فتح ملف PDF. تحقق من اتصال الإنترنت ثم أعد المحاولة.');
        console.error('PDF load failed', reason);
      }
    })();

    return () => {
      active = false;
      try { loadingTask?.destroy(); } catch {}
    };
  }, [file.url, user]);

  if (error) return <div className="rounded-2xl border border-rose-300 bg-white p-6 text-center text-sm text-rose-700">
    {error}
    <p className="mt-3 text-xs">ارجع إلى قائمة الملفات وأعد المحاولة؛ لا يتم فتح الملفات من مصدر خارجي.</p>
  </div>;
  if (!pdf) return <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-700">
    <div className="mx-auto mb-3 h-2 max-w-xs overflow-hidden rounded-full bg-slate-200">
      <div className="h-full bg-emerald-500 transition-all" style={{ width: progress + '%' }} />
    </div>
    {progress ? 'جارٍ تحميل بيانات PDF: ' + progress + '%' : 'جارٍ فتح ملف PDF...'}
  </div>;
  return <div className="pdf-document mx-auto w-max min-w-full max-w-none" dir="ltr" style={{ minWidth: '100%' }}>
    {Array.from({ length: pdf.numPages }, (_, index) =>
      <PDFPage key={index + 1} pdf={pdf} pageNumber={index + 1} zoom={zoom} />
    )}
  </div>;
}

function shuffle(items) { const a=[...items]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

const STUDY_NOTES = [
  {
    id: 'microbiology-original',
    title: 'المذاكرة الأولى_أحياء دقيقة',
    subtitle: 'أسئلة التعقيم والأوساط الزرعية',
    questions: [
      'اذكر طرق تعقيم كل من: (حليب، ممصات زجاجية، اطباق بلاستيك، اطباق بتري)',
      'حدد نوع الوسط الزرعي لكل من: (مرق لا عضوي صنعي، مرق خلاصة الخميرة، آغار فينيل إيثيل كحولي، آغار كلوريد الصوديوم)',
      'صنف الأوساط الزرعية حسب القوام مع التعليل',
      'علل يعتبر آغار ماكونكي وسط زرعي تفريقي وعلل يعد أيضا وسط تمييزي'
    ],
    author: 'محمد حسن دربيس'
  },
  {
    id: 'microbiology-female-1',
    title: 'المذاكرة الأولى_أحياء دقيقة_إناث',
    subtitle: 'أربعة أسئلة للمراجعة العملية',
    questions: [
      'عرف:\n• المزارع النقية\n• بروبيولاكتون بيتا\n• اغار ماكونكي',
      'ما مكونات اغار المانيتول المالح ولماذا يستخدم',
      'اذكر طريقة مناسبة للتعقيم:\n• ماصة زجاجية\n• عروة الزرع\n• طبق بتري بلاستيك\n• حليب',
      'مما يتكون المرق المغذي'
    ]
  },
  {
    id: 'microbiology-2',
    title: 'المذاكرة الثانية_أحياء دقيقة',
    subtitle: 'ثمانية محاور في التلوين والعزل والصفات المزرعية',
    questions: [
      'لماذا نستخدم التلوين، اذكر أنماط التلوين',
      'اذكر كواشف الملون الصامد للحمض مع الأدوار',
      'اذكر الصفات المزرعية للآغار المائل',
      'اذكر الهدف وأهمية طريقة التخطيط',
      'قارن بين التلوين البسيط والتلوين السلبي من ثلاث نقاط',
      'ما هو مبدأ تلوين غرام',
      'اذكر الصفات المزرعية لأطباق الآغار المغذي',
      'اذكر طرق عزل المزارع الجرثومية مع شرح واحدة منها'
    ]
  },
  {
    id: 'microbiology-female-2',
    title: 'المذاكرة الثانية_أحياء دقيقة_إناث',
    subtitle: 'ثمانية أسئلة في التلوين والمزارع الجرثومية',
    questions: [
      'ما الفرق بين التلوين البسيط والتلوين السلبي',
      'علل تسمية الملون الصامد للحمض بهذا الاسم',
      'اذكر طرق الحصول على مزارع نقية مع شرح طريقة واحدة',
      'عرف الصفات المزرعية للمكروبات وما هي الصفات المزرعية لمستنبت المرق',
      'اذكر مكونات كاشف غرام ولماذا يستخدم كل ملون',
      'لماذا نلون الجراثيم وما انواع التلوين وما الهدف من كل نوع',
      'اذكر طرق نقل المزارع واشرح واحدة',
      'عدد الصفات الشكلية للمزارع المنقولة على طبق اغار'
    ]
  },
  {
    id: 'pharmacology-1',
    title: 'المذاكرة الأولى_أدوية',
    subtitle: 'أربعة محاور في التأثيرات وآليات العمل الدوائي',
    questions: [
      'ما هو التأثير الودي ونظير الودي على كل مما يلي مع ذكر المستقبلات:\n• الضغط\n• العضلات الملساء والأحشاء',
      'اذكر الاستخدام العلاجي لكل من:\n• الاتروبين\n• نيوستغمين',
      'اذكر آلية عمل كل من:\n• Pilocarpine\n• physostigmine',
      'ماهو تأثير الاتروبين على الحدقة مع ذكر السبب والتفسير'
    ]
  },
  {
    id: 'pharmacognosy-1',
    title: 'المذاكرة الأولى_عقاقير',
    subtitle: 'أربعة أسئلة في الاستخلاص والاختبارات النوعية',
    questions: [
      'ما هي شروط اختيار المذيب؟',
      'تحدث عن انحلالية القلويدات، واعط مثال لكل استثناء',
      'ما هو الاختبار النوعي للكشف عن كل من التانينات والفلافونوئيدات وما هو مبدأ عمله',
      'ما هو البلانك المستخدم في قياس الامتصاصية عند تقدير كمية الكافيئين وما هو طول الموجة'
    ]
  },
  {
    id: 'pharmaceutics-1',
    title: 'المذاكرة الأولى_تكنولوجيا الصيدلة',
    subtitle: 'أربعة أسئلة في الأقراص والفحوصات والتحثير',
    questions: [
      'تعريف الاقراص السكرية وبماذا تتميز عن العادية',
      'تحدث عن فحص الهشاشية',
      'تحدث عن فحص تجانس الوزن',
      'عرف التحثير الرطب واذكر سوائل التحثير المستخدمة'
    ]
  }
];

export default function PharmacyHub({ darkMode=false, onHome, onToggleTheme, onOpenSettings, user, authReady=true }) {
  const [page,setPage]=useState('subjects');
  const [subject,setSubject]=useState('');
  const [selectedStudyId,setSelectedStudyId]=useState('microbiology-original');
  const [questions,setQuestions]=useState([]);
  const [answers,setAnswers]=useState({});
  const [file,setFile]=useState(null);
  const [zoom,setZoom]=useState(1);
  const viewerRef=useRef(null);
  const viewerPreviewRef=useRef(null);
  const viewerGestureRef=useRef({distance:0,zoom:1,currentZoom:1});
  const [loading,setLoading]=useState(false);
  const [loadError,setLoadError]=useState('');
  const [downloadState,setDownloadState]=useState({});
  const [materials,setMaterials]=useState([]);
  const [materialsLoading,setMaterialsLoading]=useState(false);
  const [materialsError,setMaterialsError]=useState('');
  const [materialsMeta,setMaterialsMeta]=useState({count:0,expectedCount:0,complete:false,missingFiles:[]});
  const [fileSection,setFileSection]=useState('');
  const skipHistory=useRef(false);
  const firstPage=useRef(true);
  const isMicro=subject==='الأحياء الدقيقة';
  const activeMaterialSection = subject === 'القسم العملي' ? fileSection : subject === 'العقاقير' ? 'العقاقير٢' : subject;
  const visibleMaterials = materials.filter(item => item.section === activeMaterialSection);
  const selectedStudy=STUDY_NOTES.find(note=>note.id===selectedStudyId) || STUDY_NOTES[0];
  const answered=Object.keys(answers).length;
  const score=questions.reduce((sum,q,i)=>sum+(answers[i]===q.correct?1:0),0);
  const completed=questions.length===100&&answered===100;
  const surface=darkMode?'bg-slate-900 border-slate-800 text-slate-100':'bg-white border-slate-200 text-slate-900 shadow-sm';
  const muted=darkMode?'text-slate-400':'text-slate-500';
  const pageBg=darkMode?'bg-slate-950 text-slate-100':'bg-slate-50 text-slate-900';

  useEffect(()=>{
    if(firstPage.current){firstPage.current=false;return;}
    if(skipHistory.current){skipHistory.current=false;return;}
    window.history.pushState({appSection:'pharmacy',pharmacyPage:page},'',`#pharmacy-${page}`);
  },[page]);

  useEffect(()=>{
    const handleBack=event=>{
      const previousPage=event.state?.pharmacyPage || 'subjects';
      skipHistory.current=true;
      setPage(previousPage);
      if(previousPage!=='viewer')setFile(null);
    };
    window.addEventListener('popstate',handleBack);
    return()=>window.removeEventListener('popstate',handleBack);
  },[]);

  useEffect(() => {
    if (page !== 'viewer') return;
    const node = viewerRef.current;
    if (!node) return;

    const getDistance = touches => Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY
    );
    const onStart = event => {
      if (event.touches.length === 2) {
        viewerGestureRef.current = {
          distance: getDistance(event.touches),
          zoom,
          currentZoom: zoom
        };
        if (viewerPreviewRef.current) viewerPreviewRef.current.style.transform = 'scale(1)';
      }
    };
    const onMove = event => {
      const gesture = viewerGestureRef.current;
      if (event.touches.length !== 2 || !gesture.distance) return;
      event.preventDefault();
      const next = Math.max(0.5, Math.min(
        4,
        gesture.zoom * (getDistance(event.touches) / gesture.distance)
      ));
      gesture.currentZoom = next;
      const previewScale = next / gesture.zoom;
      if (viewerPreviewRef.current) {
        viewerPreviewRef.current.style.transform = 'scale(' + previewScale + ')';
      }
    };
    const onEnd = event => {
      const gesture = viewerGestureRef.current;
      if (event.touches.length < 2 && gesture.distance) {
        gesture.distance = 0;
        const committedZoom = Number(gesture.currentZoom.toFixed(2));
        if (viewerPreviewRef.current) viewerPreviewRef.current.style.transform = 'scale(1)';
        setZoom(committedZoom);
      }
    };

    node.addEventListener('touchstart', onStart, { passive: true });
    node.addEventListener('touchmove', onMove, { passive: false });
    node.addEventListener('touchend', onEnd, { passive: true });
    node.addEventListener('touchcancel', onEnd, { passive: true });
    return () => {
      node.removeEventListener('touchstart', onStart);
      node.removeEventListener('touchmove', onMove);
      node.removeEventListener('touchend', onEnd);
      node.removeEventListener('touchcancel', onEnd);
    };
  }, [page, zoom]);

  useEffect(() => {
    if (page !== 'files' || !authReady || materials.length || materialsLoading || materialsError) return;
    let live = true;
    setMaterialsLoading(true);
    setMaterialsError('');

    (async () => {
      try {
        if (!user) throw new Error('يلزم الاتصال بحساب Firebase لعرض الملفات');
        const idToken = await user.getIdToken();
        const response = await fetch(`${MATERIALS_API_BASE_URL()}/api/materials-drive`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${idToken}`
          }
        });
        if (!response.ok) throw new Error(`تعذّر جلب قائمة الملفات (${response.status})`);
        const data = await response.json();
        if (!live) return;
        const files = Array.isArray(data.files) ? data.files : [];
        const normalized = files
          .filter(item => item.contentType === 'application/pdf' && item.id && item.url)
          .map(item => ({
            ...item,
            id: item.id,
            name: item.title || item.name || 'ملف PDF',
            fileName: item.name || 'study-material.pdf',
            url: new URL(item.url, MATERIALS_API_BASE_URL()).href
          }))
          .filter(item => isTrustedMaterialsUrl(item.url));
        setMaterials(normalized);
        setMaterialsMeta({
          count: Number(data.count || normalized.length),
          expectedCount: Number(data.expectedCount || 0),
          complete: data.complete === true,
          missingFiles: Array.isArray(data.missingFiles) ? data.missingFiles : []
        });
      } catch (error) {
        console.error('Google Drive materials list failed', error);
        if (live) setMaterialsError(
          error.message?.includes('(401)')
            ? 'انتهت جلسة تسجيل الدخول. أعد فتح القسم بعد تحديث الجلسة.'
            : 'تعذّر الاتصال بمكتبة الملفات الآمنة. تحقق من الاتصال ثم أعد المحاولة.'
        );
      } finally {
        if (live) setMaterialsLoading(false);
      }
    })();

    return () => { live = false; };
  }, [page, authReady, materials.length, materialsError, user]);

  const downloadMaterial = async item => {
    const current = downloadState[item.id] || {};
    if (current.loading || current.queued) return;
    const safeName = String(item.fileName || item.name || 'study-material.pdf')
      .split(/[\\/]/).pop()
      .replace(/[\\:*?"<>|]/g, '_')
      .slice(0, 160);
    setDownloadState(previous => ({ ...previous, [item.id]: { loading: true, error: '' } }));
    try {
      const idToken = await user?.getIdToken();
      if (!idToken) throw new Error('Firebase authentication is unavailable');
      const parsedUrl = new URL(item.url);
      if (!isTrustedMaterialsUrl(parsedUrl.href) || item.contentType !== 'application/pdf') {
        throw new Error('مصدر الملف غير صالح');
      }

      if (Capacitor.getPlatform() === 'android') {
        const result = await NativeDownloads.download({
          url: parsedUrl.href,
          fileName: safeName,
          authorization: `Bearer ${idToken}`
        });
        setDownloadState(previous => ({
          ...previous,
          [item.id]: { loading: false, queued: true, downloadId: result.downloadId, error: '' }
        }));
      } else {
        const response = await fetch(parsedUrl.href, {
          headers: { Authorization: `Bearer ${idToken}` }
        });
        if (!response.ok) throw new Error(`Download failed (${response.status})`);
        const blob = await response.blob();
        if (blob.type && blob.type !== 'application/pdf') throw new Error('Unexpected file type');
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = safeName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
        setDownloadState(previous => ({
          ...previous,
          [item.id]: { loading: false, opened: true, error: '' }
        }));
      }
    } catch (error) {
      console.error('Authenticated PDF download failed', error);
      setDownloadState(previous => ({
        ...previous,
        [item.id]: {
          loading: false,
          queued: false,
          error: 'تعذّر تنزيل الملف من المكتبة الآمنة. أعد المحاولة.'
        }
      }));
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
    if(window.history.state?.pharmacyPage && window.history.length>1){window.history.back();return;}
    const parent={ 'viewer':'files', 'quiz':'subject-actions', 'files':'subject-actions', 'empty':'subject-actions', 'study-detail':'studies', 'studies':'subject-actions', 'subject-actions':'subjects' };
    if(page==='subjects'){onHome?.();return;}
    setPage(parent[page] || 'subjects');
    if(page==='viewer')setFile(null);
  };
  const chooseSubject=name=>{setSubject(name);setPage('subject-actions');};
  const practicalSections=[{name:'مذاكرات',detail:'مراجعات منظمة للمقررات',Icon:NotebookPen,tile:'bg-amber-500/10 text-amber-600',wash:'from-amber-500/15'},{name:'امتحانات',detail:'تدريب واختبارات عملية',Icon:ClipboardCheck,tile:'bg-rose-500/10 text-rose-500',wash:'from-rose-500/15'},{name:'ملفّات وملخصات',detail:'مراجع وملفات مساندة',Icon:FileStack,tile:'bg-cyan-500/10 text-cyan-600',wash:'from-cyan-500/15'},{name:'دليل طريقة العمل والمخططات',detail:'خطوات العمل والرسوم التوضيحية',Icon:Workflow,tile:'bg-violet-500/10 text-violet-500',wash:'from-violet-500/15'}];
  const chooseMode=mode=>{
    if(mode==='automation'){
      if(isMicro){setQuestions([]);setAnswers({});setPage('quiz');}
      else setPage('empty');
    } else {
      setFileSection(subject === 'العقاقير' ? 'العقاقير٢' : subject);
      setPage('files');
    }
  };
  const restart=async()=>{setAnswers({});setQuestions([]);setLoadError('');setLoading(true);try{setQuestions(shuffle(await loadMicrobiologyQuestions()));}catch(error){setLoadError('تعذّر تحميل بنك الأسئلة.');}finally{setLoading(false);}};
  return <main dir="rtl" className={`min-h-screen transition-colors duration-300 ${pageBg}`}>
    <header className={`sticky top-0 z-40 flex items-center gap-3 border-b px-4 py-3 backdrop-blur-xl ${darkMode?'bg-slate-950/90 border-slate-800':'bg-white/90 border-slate-200'}`}>
      {page!=='subjects'&&<button onClick={back} aria-label="رجوع" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700':'bg-slate-50 border-slate-200'}`}><ArrowRight className="h-5 w-5"/></button>}
      <div className="min-w-0 flex-1"><div className="truncate font-extrabold">{page==='subjects'?'المكتبة الصيدلانية':page==='viewer'?file?.name:page==='study-detail'?selectedStudy.title:subject}</div><div className={`text-[11px] ${muted}`}>Study Pharma • Pharmacy Library</div></div>
      <button onClick={onToggleTheme} aria-label="تبديل المظهر" className={`grid h-10 w-10 place-items-center rounded-xl border ${darkMode?'bg-slate-900 border-slate-700 text-amber-300':'bg-slate-50 border-slate-200 text-slate-700'}`}>{darkMode?<Sun className="h-5 w-5"/>:<Moon className="h-5 w-5"/>}</button>

    </header>

    {page==='subjects'&&<section className="mx-auto max-w-2xl space-y-3 px-4 py-6">
      <div className="relative mb-5 overflow-hidden rounded-[26px] border border-emerald-500/15 bg-gradient-to-l from-emerald-500/10 via-cyan-500/5 to-transparent p-5">
        <div className="flex items-center gap-2 text-[10px] font-black tracking-[.22em] text-emerald-500"><Library className="h-4 w-4"/> STUDY PHARMA LIBRARY</div>
        <h1 className="mt-3 text-2xl font-black">المواد الخاصة بطلاب الصيدلة</h1>
        <p className={`mt-2 text-sm leading-6 ${muted}`}>مساحة مرتبة لكل مادة، بأدواتها وملفاتها.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {SUBJECTS.map((item,i)=>{const Icon=item.Icon;return <button key={item.name} onClick={()=>chooseSubject(item.name)} className={`group relative isolate flex min-h-[174px] flex-col overflow-hidden rounded-[24px] border p-4 text-right shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg ${surface} ${item.name==='القسم العملي'?'border-amber-400/50':''}`}>
          <span className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br ${item.wash} to-transparent opacity-90`}/>
          <span className="pointer-events-none absolute -left-7 -top-7 h-24 w-24 rounded-full border border-current opacity-[.07]"/>
          <span className={`relative grid h-14 w-14 place-items-center rounded-[18px] border border-current/10 shadow-sm ${item.tile}`}><Icon className="h-7 w-7 transition-transform duration-300 group-hover:scale-110"/></span>
          <span className="relative mt-4 block text-[9px] font-black tracking-[.12em] opacity-55" dir="ltr">{item.label}</span>
          <span className="relative mt-1 block text-[15px] font-black leading-6">{item.name}</span>
          <span className={`relative mt-1 text-[10px] leading-5 ${muted}`}>{item.detail}</span>
          <span className="absolute left-3 bottom-4 grid h-7 w-7 place-items-center rounded-full bg-slate-500/5"><ChevronLeft className={`h-4 w-4 ${muted}`}/></span>
        </button>;})}
      </div>
      <p className={`pt-8 text-center text-xs ${muted}`}>التطبيق مطوَّر بواسطة محمد اعرابي</p>
    </section>}

    {page==='subject-actions'&&<section className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div className="mb-5"><p className="text-xs font-bold tracking-widest text-emerald-500">SUBJECT WORKSPACE</p><h1 className="mt-2 text-2xl font-black">{subject}</h1><p className={`mt-2 text-sm ${muted}`}>{subject==='القسم العملي'?'اختر القسم العملي الذي تريد استعراضه.':'اختر ما تريد فتحه داخل هذه المادة.'}</p></div>
      {subject==='القسم العملي'?<div className="grid grid-cols-2 gap-3">{practicalSections.map(item=>{const Icon=item.Icon;const section=item.name==='ملفّات وملخصات'?'القسم العملي / الملفات والملخصات':'القسم العملي / دليل طريقة العمل والمخططات';return <button key={item.name} onClick={()=>{if(item.name==='مذاكرات'){setPage('studies');return;}if(item.name==='امتحانات'){setPage('empty');return;}setFileSection(section);setPage('files');}} className={`group relative isolate flex min-h-[154px] flex-col overflow-hidden rounded-[24px] border p-4 text-right shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${surface}`}><span className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-br ${item.wash} to-transparent`}/><span className={`relative grid h-12 w-12 place-items-center rounded-2xl border border-current/10 ${item.tile}`}><Icon className="h-6 w-6 transition-transform duration-300 group-hover:scale-110"/></span><span className="relative mt-4 text-sm font-black leading-6">{item.name}</span><span className={`relative mt-1 text-[10px] leading-5 ${muted}`}>{item.detail}</span><ChevronLeft className={`absolute left-3 bottom-4 h-4 w-4 ${muted}`}/></button>;})}</div>:<>
      <button onClick={()=>chooseMode('automation')} className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-right transition hover:border-violet-400/60 ${surface}`}><span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/10 text-violet-500"><BookOpenCheck className="h-7 w-7"/></span><span className="flex-1"><b className="block text-lg font-extrabold">أتمتة المادة</b><span className={`mt-1 block text-xs ${muted}`}>اختبارات اختيار من متعدد وتقييم فوري</span></span><ChevronLeft className={muted}/></button>
      <button onClick={()=>chooseMode('files')} className={`flex w-full items-center gap-4 rounded-2xl border p-5 text-right transition hover:border-cyan-400/60 ${surface}`}><span className="grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-500"><FolderOpen className="h-7 w-7"/></span><span className="flex-1"><b className="block text-lg font-extrabold">ملفّات المادة</b><span className={`mt-1 block text-xs ${muted}`}>المراجع والملفات الدراسية</span></span><ChevronLeft className={muted}/></button>
      </>}
    </section>}

    {page==='empty'&&<section className="grid min-h-[70vh] place-items-center px-6"><div className={`w-full max-w-sm rounded-3xl border p-8 text-center ${surface}`}><FileText className={`mx-auto mb-4 h-10 w-10 ${muted}`}/><h2 className="text-xl font-extrabold">القائمة فارغة حالياً</h2><p className={`mt-2 text-xs ${muted}`}>ستظهر المحتويات هنا عند إضافتها.</p></div></section>}

    {page==='studies'&&<section className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div>
        <p className="text-[10px] font-bold tracking-[0.22em] text-amber-600">PRACTICAL STUDY NOTES</p>
        <h1 className="mt-2 text-2xl font-black">المذاكرات</h1>
        <p className={`mt-2 text-sm ${muted}`}>اختر المذاكرة لعرض أسئلتها.</p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
          <NotebookPen className="h-3.5 w-3.5" />
          {STUDY_NOTES.length} مذاكرات متاحة
        </div>
      </div>
      <div className="space-y-3">
        {STUDY_NOTES.map((note,index)=><button
          key={note.id}
          onClick={()=>{setSelectedStudyId(note.id);setPage('study-detail');}}
          aria-label={`فتح ${note.title}`}
          className="group relative isolate w-full overflow-hidden rounded-[26px] border border-amber-300/70 bg-gradient-to-br from-[#fffdf7] via-[#fffaf0] to-[#f7efd9] p-4 text-right text-slate-800 shadow-[0_10px_30px_rgba(148,112,43,.10)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_rgba(148,112,43,.16)] active:scale-[.99]"
        >
          <span className="pointer-events-none absolute -left-10 -top-12 h-36 w-36 rounded-full bg-amber-200/25 blur-2xl"/>
          <span className="pointer-events-none absolute inset-[5px] rounded-[21px] border border-white/80"/>
          <span className="relative flex items-center gap-3.5">
            <span className="relative grid h-[58px] w-[58px] shrink-0 place-items-center rounded-[19px] border border-amber-200/80 bg-gradient-to-br from-amber-100 to-[#f2d58c] text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,.9),0_5px_12px_rgba(146,106,28,.10)] transition duration-300 group-hover:scale-[1.04]">
              <BookOpenCheck className="h-7 w-7 stroke-[1.7]"/>
              <span className="absolute -bottom-1 -left-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#fffaf0] bg-emerald-500 text-white"><span className="text-[9px] font-black">{index+1}</span></span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-kufic text-[14px] font-black leading-7">{note.title}</span>
              <span className="mt-1 block text-[11px] leading-5 text-amber-900/65">{note.subtitle || (note.questions.length+' أسئلة للمراجعة')}</span>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-white/70 px-2.5 py-1 text-[10px] font-bold text-amber-800/80"><BookOpen className="h-3 w-3"/> {note.questions.length} أسئلة • فتح المذاكرة</span>
            </span>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-100/80 text-amber-800 transition-transform duration-300 group-hover:-translate-x-1"><ChevronLeft className="h-4 w-4"/></span>
          </span>
        </button>)}
      </div>
    </section>}

    {page==='study-detail'&&<section className="mx-auto max-w-2xl space-y-4 px-4 py-6 text-slate-900">
      <article className="relative overflow-hidden rounded-[26px] border border-amber-300/70 bg-gradient-to-br from-[#fffdf8] via-white to-[#f8efd9] p-5 shadow-[0_10px_30px_rgba(148,112,43,.10)]">
        <div className="pointer-events-none absolute inset-[5px] rounded-[21px] border border-amber-100/90"/>
        <div className="relative mx-auto mb-3 grid h-12 w-12 place-items-center rounded-[17px] border border-amber-200/80 bg-gradient-to-br from-amber-50 to-amber-100 text-amber-700 shadow-sm"><FileText className="h-6 w-6 stroke-[1.6]"/></div>
        <p className="relative text-center text-[10px] font-bold tracking-[0.2em] text-amber-700/75">PRACTICAL STUDY NOTES</p>
        <h1 className="relative mt-2 text-center font-kufic text-xl font-black leading-[2]">{selectedStudy.title}</h1>
        <div className="relative mx-auto mt-3 h-px w-4/5 bg-gradient-to-r from-transparent via-amber-400/80 to-transparent"/>
        <div className="relative mt-5 space-y-5 text-right">
          <ol className="list-decimal space-y-3 pr-5 text-sm leading-8 marker:font-bold marker:text-amber-700">
            {selectedStudy.questions.map((question,index)=><li key={index} className="whitespace-pre-line">{question}</li>)}
          </ol>
        </div>
      </article>
      {selectedStudy.author&&<p className="pt-1 text-center text-[10px] font-light tracking-wide text-slate-500/60">{selectedStudy.author}</p>}
    </section>}

    {page==='quiz'&&<section className="mx-auto max-w-2xl space-y-4 px-4 py-5">
      {completed&&<div className="rounded-2xl border border-amber-400/40 bg-gradient-to-l from-amber-400/15 via-violet-500/15 to-fuchsia-500/15 p-5 shadow-lg"><div className="flex items-center gap-2 text-xs font-black tracking-widest text-amber-500"><Trophy className="h-4 w-4"/> نتيجتك النهائية</div><div className="mt-2 flex items-end gap-2"><strong className="text-4xl text-amber-500">{score}</strong><span className="text-lg">/ 100</span></div><p className={`mt-2 text-sm ${muted}`}>أكملت جميع الأسئلة. إجابات هذه المحاولة مقفلة.</p><button onClick={restart} className="mt-4 rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950">بدء اختبار جديد بترتيب عشوائي</button></div>}
      {!completed&&questions.length>0&&<div className={`rounded-2xl border p-4 ${surface}`}><div className={`mb-2 flex justify-between text-xs ${muted}`}><span>التقدم</span><span>{answered} / 100</span></div><div className={`h-2 overflow-hidden rounded-full ${darkMode?'bg-slate-800':'bg-slate-100'}`}><div className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-cyan-400" style={{width:answered+'%'}}/></div><div className="mt-3 text-xs">الإجابات الصحيحة: <b className="text-emerald-500">{score}</b></div></div>}
      {loading&&<div className={`rounded-2xl border p-8 text-center ${surface}`}>جارٍ تجهيز الأسئلة...</div>}
      {!loading&&loadError&&<div className={`rounded-2xl border p-8 text-center ${surface}`}><b>{loadError}</b><p className={`mt-2 text-xs ${muted}`}>لن نعرض أسئلة أو إجابات مخمّنة بدلاً من محتوى المصدر.</p></div>}
      {questions.map((q,i)=><article key={i} className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${surface}`}><div className="flex items-center justify-between gap-3"><span className="text-xs font-bold text-emerald-500">السؤال {i+1} من 100</span>{answers[i]!==undefined&&<span className={`text-[11px] ${muted}`}>تم تثبيت الإجابة</span>}</div><h2 className="text-[15px] font-extrabold leading-8">{q.question}</h2><div className="space-y-2">{['A','B','C','D'].map(k=>{const chosen=answers[i]===k,locked=answers[i]!==undefined,correct=q.correct===k;const cls=locked&&correct?'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200':locked&&chosen&&!correct?'border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-200':darkMode?'border-slate-700 bg-slate-800/70 hover:border-indigo-400':'border-slate-200 bg-slate-50 hover:border-indigo-400';return <button key={k} disabled={locked} onClick={()=>setAnswers(prev=>({...prev,[i]:k}))} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-right transition ${cls}`}><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-500/10 text-xs font-black">{k}</span><span className="flex-1 text-sm leading-6">{q.options[k]}</span>{locked&&correct&&<CheckCircle2 className="mr-auto h-5 w-5 text-emerald-500"/>}{locked&&chosen&&!correct&&<XCircle className="mr-auto h-5 w-5 text-rose-500"/>}</button>})}</div>{answers[i]!==undefined&&<p className={`text-xs ${muted}`}>تم قفل الإجابة نهائياً، والإجابة الصحيحة مميزة بالأخضر.</p>}</article>)}
    </section>}

    {page==='files'&&<section className="mx-auto max-w-xl space-y-3 px-4 py-6"><div className="mb-4"><h1 className="text-xl font-black">{subject==='القسم العملي' ? fileSection.split('/').pop().trim() : subject==='العقاقير' ? 'ملفّات العقاقير٢' : 'ملفّات '+subject}</h1><p className={`mt-1 text-xs ${muted}`}>تُفتح ملفات PDF داخل التطبيق، ويمكن تنزيل نسخة إلى الهاتف عبر اتصال موثّق.</p></div>
      {materialsLoading&&<div className={`rounded-2xl border p-6 text-center text-sm ${surface}`}>جارٍ تحميل قائمة الملفات من Google Drive...</div>}
      {materialsError&&<div className={`rounded-2xl border border-rose-500/30 p-5 text-center text-sm ${surface}`}><p>{materialsError}</p><button onClick={()=>{setMaterials([]);setMaterialsMeta({count:0,expectedCount:0,complete:false,missingFiles:[]});setMaterialsError('');}} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-white">إعادة المحاولة</button></div>}
      {!materialsLoading&&!materialsError&&materialsMeta.expectedCount>0&&!materialsMeta.complete&&<div className={`rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs leading-6 ${muted}`}>تم العثور على {materialsMeta.count} من أصل {materialsMeta.expectedCount} ملفاً معتمداً. ستظهر الملفات المتاحة أدناه، وتبقى الملفات غير المطابقة قيد التحقق.</div>}
      {!materialsLoading&&!materialsError&&materialsMeta.missingFiles?.length>0&&<div className={`rounded-xl border border-amber-400/30 p-3 text-xs leading-6 ${surface}`}><b>الملفات التي لم يتم العثور عليها أو لم تطابق النسخة المعتمدة:</b><ul className="mt-2 list-disc space-y-1 pr-5">{materialsMeta.missingFiles.map(item=><li key={item.title}>{item.title}</li>)}</ul></div>}
      {!materialsLoading&&!materialsError&&visibleMaterials.length===0&&<div className={`rounded-2xl border p-8 text-center text-sm ${surface}`}>لا توجد ملفات معتمدة لهذا القسم حالياً.</div>}
      {visibleMaterials.map(item=>{const state=downloadState[item.id]||{};return <article key={item.id} className={`overflow-hidden rounded-2xl border ${surface}`}>
        <button type="button" onClick={()=>{setFile(item);setZoom(1);setPage('viewer');}} className="flex w-full items-center gap-3 p-4 text-right transition hover:bg-slate-500/5"><FileText className="h-9 w-9 shrink-0 text-rose-500"/><span className="min-w-0 flex-1"><b className="block break-words text-sm leading-6">{item.name}</b><small className={muted}>{item.size?(`${(item.size/1048576).toFixed(1)} MB • PDF`):'ملف PDF • اضغط للعرض'}</small></span><BookOpen className={`h-4 w-4 shrink-0 ${muted}`}/></button>
        <div className="space-y-2 px-4 pb-3">
          <button type="button" disabled={state.loading||state.queued} onClick={()=>downloadMaterial(item)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white transition-colors disabled:opacity-70">
            <Download className="h-4 w-4"/>
            {state.loading?'جارٍ تجهيز التنزيل الآمن...':state.queued?'أُضيف إلى مدير التنزيلات':'تنزيل إلى الهاتف'}
          </button>
          {state.queued&&<p className="text-center text-[11px] text-emerald-500">أُرسل الملف إلى مدير تنزيلات Android. ستجد الملف في Downloads/Study_ByOrabi.</p>}
          {state.opened&&<p className={`text-center text-[11px] ${muted}`}>بدأ تنزيل الملف.</p>}
          {state.error&&<p className="text-center text-xs text-rose-500">{state.error}</p>}
        </div>
      </article>})}
    </section>}

    {page==='viewer'&&file&&<section className="pdf-viewer-shell mx-auto flex h-[calc(100dvh-64px)] min-h-0 max-w-5xl flex-col overflow-hidden p-0">
      <div ref={viewerRef} dir="ltr" className={`pdf-viewer-scroll min-h-0 min-w-0 w-full flex-1 overflow-x-auto overflow-y-auto overscroll-contain px-1 pb-28 pt-2 ${darkMode?'bg-slate-950':'bg-slate-200'}`} style={{height:'100%',WebkitOverflowScrolling:'touch',touchAction:'pan-x pan-y',overscrollBehavior:'contain',overscrollBehaviorX:'contain',overscrollBehaviorY:'contain'}}>
        <div ref={viewerPreviewRef} className="pdf-zoom-preview" style={{transform:'scale(1)',transformOrigin:'top center',willChange:'transform'}}>
          <PDFReader file={file} zoom={zoom} user={user} />
        </div>
      </div>
      <div className={`fixed bottom-0 left-0 right-0 z-50 border-t px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 shadow-[0_-8px_30px_rgba(0,0,0,.12)] backdrop-blur-2xl ${darkMode?'border-slate-700 bg-slate-950/95':'border-slate-200 bg-white/95'}`}>
        <div className="mx-auto flex max-w-3xl items-center justify-center gap-3">
          <button type="button" aria-label="تصغير" onClick={()=>setZoom(z=>Math.max(.5,Number((z-.15).toFixed(2))))} className="grid h-11 w-11 place-items-center rounded-xl bg-slate-500/10 text-xl font-black">−</button>
          <span className="min-w-16 text-center text-xs font-bold tabular-nums">{Math.round(zoom*100)}%</span>
          <button type="button" aria-label="تكبير" onClick={()=>setZoom(z=>Math.min(4,Number((z+.15).toFixed(2))))} className="grid h-11 w-11 place-items-center rounded-xl bg-slate-500/10 text-xl font-black">＋</button>
        </div>
        <div className="mx-auto mt-1 max-w-3xl text-center text-[9px] opacity-55">اسحب بإصبع واحد للتمرير في جميع الاتجاهات، واستخدم إصبعين للتكبير والتصغير</div>
      </div>
    </section>}
  </main>;
}
