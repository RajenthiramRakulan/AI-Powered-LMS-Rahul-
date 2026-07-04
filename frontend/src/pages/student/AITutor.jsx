import { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import { Alert, PageHeader } from "../../components/ui";
import { aiApi, errorMessage } from "../../services/api";
import { useStudentCourses } from "../../utils/useStudentCourses";

export default function AITutor() {
  const { courses } = useStudentCourses();
  const [courseId, setCourseId] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [sessionId, setSessionId] = useState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const ask = async (event) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt) return;
    setMessages((items) => [...items, { role: "user", text: prompt }]);
    setQuestion("");
    setLoading(true);
    setError("");
    try {
      const { data } = await aiApi.chat({
        message: prompt,
        ...(courseId ? { course_id: Number(courseId) } : {}),
        ...(sessionId ? { session_id: sessionId } : {}),
      });
      setSessionId(data.session_id);
      setMessages((items) => [...items, { role: "assistant", text: data.answer }]);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Gemini AI"
        title="AI Tutor"
        description="Ask questions and receive explanations grounded in your selected course."
      />
      <Card className="mx-auto max-w-5xl overflow-hidden rounded-3xl shadow-xl shadow-brand-100/40">
        <div className="flex flex-col gap-3 border-b border-brand-100 bg-gradient-to-r from-brand-50 to-accent-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-md">
              <Bot size={20} />
            </span>
            <div>
              <p className="font-bold text-ink">LearnAI Tutor</p>
              <p className="text-xs text-emerald-600">Online and ready to help</p>
            </div>
          </div>
          <label className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-2">
            <span className="font-semibold text-slate-600">Context</span>
            <select
              className="field sm:w-72"
              value={courseId}
              onChange={(event) => {
                setSessionId(undefined);
                setMessages([]);
                setCourseId(event.target.value);
              }}
            >
              <option value="">General learning</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="min-h-[440px] space-y-5 bg-[radial-gradient(#dbeafe_1px,transparent_1px)] bg-[size:20px_20px] p-4 sm:p-8">
          {!messages.length && (
            <div className="grid min-h-80 place-items-center text-center">
              <div className="max-w-md rounded-3xl border border-brand-100 bg-white/90 p-8 shadow-sm backdrop-blur">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-accent-100 text-brand-600">
                  <Sparkles size={28} />
                </span>
                <h2 className="mt-4 text-lg font-bold">What would you like to learn?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Ask for an explanation, practical example, revision plan, or step-by-step guidance.
                </p>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={`flex items-end gap-2 sm:gap-3 ${message.role === "user" ? "justify-end" : ""}`}
            >
              {message.role === "assistant" && (
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-sm">
                  <Bot size={18} />
                </span>
              )}
              <div
                className={`max-w-[86%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[76%] ${
                  message.role === "user"
                    ? "rounded-br-md bg-brand-600 text-white"
                    : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
                }`}
              >
                {message.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white"><Bot size={18} /></span>
              <span className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                Gemini is thinking<span className="animate-pulse">...</span>
              </span>
            </div>
          )}
          {error && <Alert>{error}</Alert>}
        </div>

        <form onSubmit={ask} className="flex items-end gap-3 border-t border-slate-100 bg-white p-4">
          <textarea
            rows="2"
            className="field resize-none"
            placeholder="Ask a question about your learning..."
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
          <Button
            type="submit"
            variant="cyan"
            loading={loading}
            disabled={!question.trim()}
            className="size-11 shrink-0 p-0 sm:size-auto sm:px-4"
          >
            <Send size={18} />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </Card>
    </>
  );
}
