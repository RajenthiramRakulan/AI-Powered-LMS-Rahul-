import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, quizzesApi } from "../../services/api";
import { useTeacherCourses } from "../../utils/useTeacherCourses";

const blankQuestion = () => ({
  question: "",
  options: ["", "", "", ""],
  correct_index: 0,
  explanation: "",
  points: 1,
});

export default function CreateQuiz() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { courses, error: courseError } = useTeacherCourses();
  const [quiz, setQuiz] = useState({
    course_id: searchParams.get("course") || "",
    title: "",
    description: "",
    pass_percentage: 60,
    time_limit_minutes: 30,
    max_attempts: 1,
    status: "published",
  });
  const [questions, setQuestions] = useState([blankQuestion()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateQuestion = (index, changes) => {
    setQuestions((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, ...changes } : item));
  };
  const updateOption = (questionIndex, optionIndex, value) => {
    const options = [...questions[questionIndex].options];
    options[optionIndex] = value;
    updateQuestion(questionIndex, { options });
  };
  const submit = async (event) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const { data } = await quizzesApi.create({
        ...quiz,
        course_id: Number(quiz.course_id),
        pass_percentage: Number(quiz.pass_percentage),
        time_limit_minutes: quiz.time_limit_minutes ? Number(quiz.time_limit_minutes) : null,
        max_attempts: quiz.max_attempts ? Number(quiz.max_attempts) : null,
      });
      for (const question of questions) {
        await quizzesApi.addQuestion(data.quiz.id, {
          ...question,
          correct_index: Number(question.correct_index),
          points: Number(question.points),
        });
      }
      navigate(`/teacher/quiz-attempts?quiz=${data.quiz.id}`, { replace: true });
    } catch (requestError) { setError(errorMessage(requestError)); } finally { setLoading(false); }
  };

  return <>
    <PageHeader eyebrow="Teacher" title="Create Quiz" description="Build a multiple-choice assessment with automatic scoring." />
    <form onSubmit={submit} className="space-y-6">
      {(error || courseError) && <Alert>{error || courseError}</Alert>}
      <Card className="p-6">
        <h2 className="mb-5 font-bold">Quiz settings</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label><span className="label">Course</span><select required className="field" value={quiz.course_id} onChange={(event) => setQuiz({ ...quiz, course_id: event.target.value })}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
          <Input label="Quiz title" required minLength="3" value={quiz.title} onChange={(event) => setQuiz({ ...quiz, title: event.target.value })} />
        </div>
        <label className="mt-4 block"><span className="label">Description</span><textarea rows="3" className="field" value={quiz.description} onChange={(event) => setQuiz({ ...quiz, description: event.target.value })} /></label>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <Input label="Pass percentage" type="number" min="1" max="100" value={quiz.pass_percentage} onChange={(event) => setQuiz({ ...quiz, pass_percentage: event.target.value })} />
          <Input label="Time limit (min)" type="number" min="1" value={quiz.time_limit_minutes} onChange={(event) => setQuiz({ ...quiz, time_limit_minutes: event.target.value })} />
          <Input label="Maximum attempts" type="number" min="1" value={quiz.max_attempts} onChange={(event) => setQuiz({ ...quiz, max_attempts: event.target.value })} />
          <label><span className="label">Status</span><select className="field" value={quiz.status} onChange={(event) => setQuiz({ ...quiz, status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
        </div>
      </Card>

      {questions.map((question, index) => (
        <Card key={index} className="p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Question {index + 1}</h2>{questions.length > 1 && <button type="button" onClick={() => setQuestions((items) => items.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 size={17} /></button>}</div>
          <Input label="Question" required minLength="5" value={question.question} onChange={(event) => updateQuestion(index, { question: event.target.value })} />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{question.options.map((option, optionIndex) => <Input key={optionIndex} label={`Option ${optionIndex + 1}`} required value={option} onChange={(event) => updateOption(index, optionIndex, event.target.value)} />)}</div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <label><span className="label">Correct option</span><select className="field" value={question.correct_index} onChange={(event) => updateQuestion(index, { correct_index: event.target.value })}>{question.options.map((_, optionIndex) => <option key={optionIndex} value={optionIndex}>Option {optionIndex + 1}</option>)}</select></label>
            <Input label="Points" type="number" min="1" value={question.points} onChange={(event) => updateQuestion(index, { points: event.target.value })} />
            <Input label="Explanation" value={question.explanation} onChange={(event) => updateQuestion(index, { explanation: event.target.value })} />
          </div>
        </Card>
      ))}
      <div className="flex flex-col justify-between gap-3 sm:flex-row"><Button type="button" variant="secondary" onClick={() => setQuestions((items) => [...items, blankQuestion()])}><Plus size={18} /> Add question</Button><Button type="submit" loading={loading}>Create quiz</Button></div>
    </form>
  </>;
}
