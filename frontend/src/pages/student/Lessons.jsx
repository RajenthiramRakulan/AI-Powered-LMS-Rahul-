import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Download, FileText } from "lucide-react";
import { useParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, EmptyState, PageHeader } from "../../components/ui";
import { assetUrl, coursesApi, errorMessage, lessonsApi } from "../../services/api";

export default function Lessons() {
  const { courseId } = useParams();
  const [lessons, setLessons] = useState([]);
  const [active, setActive] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    lessonsApi.listByCourse(courseId).then(({ data }) => { setLessons(data.lessons); setActive(data.lessons[0] || null); }).catch((requestError) => setError(errorMessage(requestError))).finally(() => setLoading(false));
  }, [courseId]);
  useEffect(() => {
    if (!active) return;
    lessonsApi.listMaterials(active.id).then(({ data }) => setMaterials(data.materials)).catch((requestError) => setError(errorMessage(requestError)));
  }, [active]);
  const complete = async () => {
    try {
      await coursesApi.completeLesson(courseId, active.id);
      setActive({ ...active, is_completed: 1 });
      setLessons((items) => items.map((item) => item.id === active.id ? { ...item, is_completed: 1 } : item));
    } catch (requestError) { setError(errorMessage(requestError)); }
  };
  if (loading) return <LoadingSpinner label="Loading lessons" />;
  return <>
    <PageHeader eyebrow="Student" title="Lessons & Materials" description="Work through course content and download supporting resources." />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
      <Card className="h-fit overflow-hidden">{lessons.map((lesson) => <button key={lesson.id} onClick={() => setActive(lesson)} className={`flex w-full items-start gap-3 border-b border-slate-100 p-4 text-left last:border-0 ${active?.id === lesson.id ? "bg-brand-50" : "hover:bg-slate-50"}`}>{lesson.is_completed ? <CheckCircle2 className="mt-0.5 text-emerald-500" size={18} /> : <span className="grid size-5 place-items-center rounded-full bg-slate-100 text-xs">{lesson.position}</span>}<span className="text-sm font-medium">{lesson.title}</span></button>)}</Card>
      {active ? <div className="space-y-6"><Card className="p-6"><p className="text-sm font-semibold text-brand-600">Lesson {active.position}</p><h2 className="mt-2 text-2xl font-bold">{active.title}</h2><div className="mt-6 whitespace-pre-wrap leading-8 text-slate-700">{active.content}</div>{!active.is_completed && <Button className="mt-6" onClick={complete}><CheckCircle2 size={18} /> Mark complete</Button>}</Card><Card className="p-5"><h2 className="mb-4 font-bold">Learning materials</h2>{materials.length ? <div className="space-y-3">{materials.map((material) => <a key={material.id} href={assetUrl(material.download_url)} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:border-brand-200"><span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><FileText size={19} /></span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{material.title}</strong><small className="text-slate-400">{material.material_type}</small></span><Download className="text-slate-400" size={18} /></a>)}</div> : <EmptyState icon={FileText} title="No materials" text="This lesson has no attached materials." />}</Card></div> : <EmptyState icon={BookOpen} title="No lessons" text="This course has no published lessons." />}
    </div>
  </>;
}
