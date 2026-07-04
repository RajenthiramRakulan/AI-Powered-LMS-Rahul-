import { useCallback, useEffect, useState } from "react";
import { FileText, FileUp, Send } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import FileUpload from "../../components/FileUpload";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, pdfChatApi } from "../../services/api";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function PDFChat() {
  const { courses } = useStudentCourses();
  const [documents, setDocuments] = useState([]);
  const [documentId, setDocumentId] = useState("");
  const [file, setFile] = useState(null);
  const [courseId, setCourseId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [sessionId, setSessionId] = useState();
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  const loadDocuments = useCallback(async () => {
    try {
      const { data } = await pdfChatApi.documents();
      setDocuments(data.documents);
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    pdfChatApi.documents()
      .then(({ data }) => { if (active) setDocuments(data.documents); })
      .catch((requestError) => { if (active) setError(errorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const upload = async (event) => {
    event.preventDefault();
    if (!file) { setError("Choose a PDF file"); return; }
    setUploading(true); setError("");
    const formData = new FormData();
    formData.append("pdf", file);
    if (courseId) formData.append("course_id", courseId);
    try {
      const { data } = await pdfChatApi.upload(formData);
      setDocumentId(String(data.document.id));
      setFile(null); setMessages([]); setSessionId(undefined); await loadDocuments();
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setUploading(false); }
  };
  const ask = async (event) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || !documentId) return;
    setMessages((items) => [...items, { role: "user", text: prompt }]);
    setQuestion(""); setAsking(true); setError("");
    try {
      const { data } = await pdfChatApi.ask({ document_id: Number(documentId), question: prompt, ...(sessionId ? { session_id: sessionId } : {}) });
      setSessionId(data.session_id);
      setMessages((items) => [...items, { role: "assistant", text: data.answer, evidence: data.evidence_quote }]);
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setAsking(false); }
  };
  if (loading) return <LoadingSpinner label="Loading PDF documents" />;
  return <>
    <PageHeader eyebrow="Gemini AI" title="PDF Chat" description="Upload a PDF and ask questions answered only from its content." />
    {error && <div className="mb-5"><Alert>{error}</Alert></div>}
    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      <div className="space-y-5">
        <Card className="p-5"><h2 className="font-bold">Upload PDF</h2><form onSubmit={upload} className="mt-4 space-y-4"><FileUpload required label="PDF file" accept="application/pdf,.pdf" file={file} helpText="PDF documents only" onChange={setFile} /><label><span className="label">Course (optional)</span><select className="field" value={courseId} onChange={(event) => setCourseId(event.target.value)}><option value="">Personal document</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label><Button type="submit" loading={uploading} className="w-full"><FileUp size={18} /> Upload & process</Button></form></Card>
        <Card className="p-5"><h2 className="font-bold">Your documents</h2><div className="mt-3 space-y-2">{documents.map((document) => <button key={document.id} onClick={() => { setDocumentId(String(document.id)); setMessages([]); setSessionId(undefined); }} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${String(document.id) === documentId ? "border-brand-400 bg-brand-50" : "border-slate-100"}`}><FileText className="shrink-0 text-brand-600" size={18} /><span className="min-w-0"><strong className="block truncate text-sm">{document.original_name}</strong><small className="text-slate-400">{document.page_count || 0} pages · {document.processing_status}</small></span></button>)}</div></Card>
      </div>
      <Card className="overflow-hidden"><div className="border-b border-slate-100 p-4"><p className="font-medium">{documentId ? documents.find((item) => String(item.id) === documentId)?.original_name : "Select a PDF to begin"}</p></div><div className="min-h-[470px] space-y-4 bg-slate-50/50 p-5">{!messages.length && <div className="grid min-h-80 place-items-center text-center text-slate-500"><div><FileText className="mx-auto text-brand-500" size={34} /><p className="mt-3">{documentId ? "Ask a question about this PDF." : "Upload or select a PDF document."}</p></div></div>}{messages.map((message, index) => <div key={`${message.role}-${index}`} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><div className={`max-w-[84%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === "user" ? "bg-brand-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}><p className="whitespace-pre-wrap">{message.text}</p>{message.evidence && <p className="mt-2 border-t border-slate-100 pt-2 text-xs italic text-slate-400">Evidence: “{message.evidence}”</p>}</div></div>)}{asking && <p className="text-sm text-slate-400">Searching the PDF…</p>}</div><form onSubmit={ask} className="flex gap-3 border-t border-slate-100 p-4"><textarea rows="2" disabled={!documentId} className="field resize-none" placeholder="Ask about the selected PDF…" value={question} onChange={(event) => setQuestion(event.target.value)} /><Button type="submit" disabled={!documentId || !question.trim()} loading={asking} className="self-end"><Send size={18} /></Button></form></Card>
    </div>
  </>;
}
