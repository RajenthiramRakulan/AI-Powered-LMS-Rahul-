import { lazy, Suspense } from "react";
import { GraduationCap, Sparkles } from "lucide-react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import LoadingSpinner from "../components/LoadingSpinner";
import ProtectedRoute from "./ProtectedRoute";
import RoleBasedRoute from "./RoleBasedRoute";
import AppLayout from "../layouts/AppLayout";
import AdminLayout from "../layouts/AdminLayout";
import StudentLayout from "../layouts/StudentLayout";
import SuperAdminLayout from "../layouts/SuperAdminLayout";
import TeacherLayout from "../layouts/TeacherLayout";
import { useAuth } from "../context/AuthContext";
import { dashboardPathFor } from "../utils/auth";

const AITutorPage = lazy(() => import("../pages/AITutorPage"));
const Login = lazy(() => import("../pages/Login"));
const Register = lazy(() => import("../pages/Register"));
const CourseDetailPage = lazy(() => import("../pages/CourseDetailPage"));
const CourseFormPage = lazy(() => import("../pages/CourseFormPage"));
const CoursesPage = lazy(() => import("../pages/CoursesPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const UnauthorizedPage = lazy(() => import("../pages/UnauthorizedPage"));
const UsersPage = lazy(() => import("../pages/UsersPage"));

const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminManageCourses = lazy(() => import("../pages/admin/ManageCourses"));
const ManageNotifications = lazy(() => import("../pages/admin/ManageNotifications"));
const AdminManageStudents = lazy(() => import("../pages/admin/ManageStudents"));
const AdminManageTeachers = lazy(() => import("../pages/admin/ManageTeachers"));
const AdminReports = lazy(() => import("../pages/admin/Reports"));

const StudentDashboard = lazy(() => import("../pages/student/StudentDashboard"));
const StudentAITutor = lazy(() => import("../pages/student/AITutor"));
const StudentAssignments = lazy(() => import("../pages/student/Assignments"));
const BrowseCourses = lazy(() => import("../pages/student/BrowseCourses"));
const StudentCourseDetails = lazy(() => import("../pages/student/CourseDetails"));
const StudentLessons = lazy(() => import("../pages/student/Lessons"));
const StudentMyCourses = lazy(() => import("../pages/student/MyCourses"));
const NotesSummarizer = lazy(() => import("../pages/student/NotesSummarizer"));
const PDFChat = lazy(() => import("../pages/student/PDFChat"));
const ProgressReport = lazy(() => import("../pages/student/ProgressReport"));
const StudentQuizAttempt = lazy(() => import("../pages/student/QuizAttempt"));
const StudentQuizzes = lazy(() => import("../pages/student/Quizzes"));
const StudyPlanner = lazy(() => import("../pages/student/StudyPlanner"));
const SubmitAssignment = lazy(() => import("../pages/student/SubmitAssignment"));

const ActivityLogs = lazy(() => import("../pages/superAdmin/ActivityLogs"));
const AIUsageReports = lazy(() => import("../pages/superAdmin/AIUsageReports"));
const ManageAdmins = lazy(() => import("../pages/superAdmin/ManageAdmins"));
const ManageCourses = lazy(() => import("../pages/superAdmin/ManageCourses"));
const ManageStudents = lazy(() => import("../pages/superAdmin/ManageStudents"));
const ManageTeachers = lazy(() => import("../pages/superAdmin/ManageTeachers"));
const ManageUsers = lazy(() => import("../pages/superAdmin/ManageUsers"));
const SuperAdminDashboard = lazy(() => import("../pages/superAdmin/SuperAdminDashboard"));
const SystemReports = lazy(() => import("../pages/superAdmin/SystemReports"));
const SystemSettings = lazy(() => import("../pages/superAdmin/SystemSettings"));

const TeacherDashboard = lazy(() => import("../pages/teacher/TeacherDashboard"));
const AIAssignmentFeedback = lazy(() => import("../pages/teacher/AIAssignmentFeedback"));
const AIQuestionGenerator = lazy(() => import("../pages/teacher/AIQuestionGenerator"));
const TeacherCourseDetails = lazy(() => import("../pages/teacher/CourseDetails"));
const TeacherCreateAssignment = lazy(() => import("../pages/teacher/CreateAssignment"));
const TeacherCreateCourse = lazy(() => import("../pages/teacher/CreateCourse"));
const TeacherCreateQuiz = lazy(() => import("../pages/teacher/CreateQuiz"));
const TeacherMyCourses = lazy(() => import("../pages/teacher/MyCourses"));
const TeacherQuizAttempts = lazy(() => import("../pages/teacher/QuizAttempts"));
const TeacherUploadLessons = lazy(() => import("../pages/teacher/UploadLessons"));
const TeacherViewSubmissions = lazy(() => import("../pages/teacher/ViewSubmissions"));

const protect = (element) => (
  <ProtectedRoute>{element}</ProtectedRoute>
);

const roleProtect = (element, roles) => (
  <ProtectedRoute>
    <RoleBasedRoute roles={roles}>{element}</RoleBasedRoute>
  </ProtectedRoute>
);

function PublicHome() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner fullPage label="Opening AI-Powered LMS" />;
  }

  if (user) {
    return <Navigate to={dashboardPathFor(user.role)} replace />;
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-white">
      <div className="absolute inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-brand-50 to-white" />
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8">
        <nav className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 font-bold text-ink">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white">
              <GraduationCap size={22} />
            </span>
            AI-Powered LMS
          </Link>
          <Link to="/login" className="btn-secondary">
            Sign in
          </Link>
        </nav>

        <section className="grid flex-1 items-center gap-12 py-16 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
              <Sparkles size={16} />
              Learn smarter with Gemini AI
            </span>
            <h1 className="mt-6 max-w-2xl text-4xl font-black tracking-tight text-ink sm:text-6xl">
              One learning space for every role.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Manage courses, lessons, assignments, quizzes, and personalized AI
              learning tools from a secure, role-based platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn-primary">
                Create account
              </Link>
              <Link to="/login" className="btn-secondary">
                Continue to login
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-brand-100 bg-brand-50 p-6 shadow-xl shadow-brand-100/50 sm:p-8">
            <div className="grid gap-4 sm:grid-cols-2">
              {["AI Tutor", "PDF Chat", "Smart Quizzes", "Progress Insights"].map(
                (feature) => (
                  <div key={feature} className="rounded-2xl bg-white p-5 shadow-sm">
                    <Sparkles className="text-brand-600" size={20} />
                    <p className="mt-4 font-bold text-ink">{feature}</p>
                  </div>
                ),
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner fullPage label="Loading workspace" />}>
      <Routes>
      <Route path="/" element={<PublicHome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/unauthorized" element={protect(<UnauthorizedPage />)} />
      <Route
        path="/super-admin"
        element={roleProtect(<SuperAdminLayout />, ["super_admin"])}
      >
        <Route path="dashboard" element={<SuperAdminDashboard />} />
        <Route path="admins" element={<ManageAdmins />} />
        <Route path="users" element={<ManageUsers />} />
        <Route path="teachers" element={<ManageTeachers />} />
        <Route path="students" element={<ManageStudents />} />
        <Route path="courses" element={<ManageCourses />} />
        <Route path="reports" element={<SystemReports />} />
        <Route path="ai-usage" element={<AIUsageReports />} />
        <Route path="activity-logs" element={<ActivityLogs />} />
        <Route path="settings" element={<SystemSettings />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>
      <Route
        path="/admin"
        element={roleProtect(<AdminLayout />, ["admin"])}
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="teachers" element={<AdminManageTeachers />} />
        <Route path="students" element={<AdminManageStudents />} />
        <Route path="courses" element={<AdminManageCourses />} />
        <Route path="notifications" element={<ManageNotifications />} />
        <Route path="reports" element={<AdminReports />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>
      <Route
        path="/teacher"
        element={roleProtect(<TeacherLayout />, ["teacher"])}
      >
        <Route path="dashboard" element={<TeacherDashboard />} />
        <Route path="courses" element={<TeacherMyCourses />} />
        <Route path="courses/create" element={<TeacherCreateCourse />} />
        <Route path="courses/:id" element={<TeacherCourseDetails />} />
        <Route path="lessons" element={<TeacherUploadLessons />} />
        <Route path="assignments/create" element={<TeacherCreateAssignment />} />
        <Route path="submissions" element={<TeacherViewSubmissions />} />
        <Route path="quizzes/create" element={<TeacherCreateQuiz />} />
        <Route path="quiz-attempts" element={<TeacherQuizAttempts />} />
        <Route path="ai-question-generator" element={<AIQuestionGenerator />} />
        <Route path="ai-assignment-feedback" element={<AIAssignmentFeedback />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>
      <Route
        path="/student"
        element={roleProtect(<StudentLayout />, ["student"])}
      >
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="courses" element={<BrowseCourses />} />
        <Route path="my-courses" element={<StudentMyCourses />} />
        <Route path="courses/:id" element={<StudentCourseDetails />} />
        <Route path="lessons/:courseId" element={<StudentLessons />} />
        <Route path="assignments" element={<StudentAssignments />} />
        <Route path="assignments/:id/submit" element={<SubmitAssignment />} />
        <Route path="quizzes" element={<StudentQuizzes />} />
        <Route path="quizzes/:id/attempt" element={<StudentQuizAttempt />} />
        <Route path="progress" element={<ProgressReport />} />
        <Route path="ai-tutor" element={<StudentAITutor />} />
        <Route path="pdf-chat" element={<PDFChat />} />
        <Route path="notes-summarizer" element={<NotesSummarizer />} />
        <Route path="study-planner" element={<StudyPlanner />} />
        <Route index element={<Navigate to="dashboard" replace />} />
      </Route>
      <Route element={protect(<AppLayout />)}>
        <Route path="courses" element={<CoursesPage />} />
        <Route
          path="courses/new"
          element={roleProtect(<CourseFormPage />, ["super_admin", "admin", "teacher"])}
        />
        <Route path="courses/:id" element={<CourseDetailPage />} />
        <Route path="ai-tutor" element={<AITutorPage />} />
        <Route
          path="users"
          element={roleProtect(<UsersPage />, ["super_admin", "admin"])}
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
