import axios from "axios";

export const TOKEN_KEY = "learnai_token";
const DEFAULT_API_BASE_URL = "http://localhost:5000/api";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);

export const errorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  (error.code === "ECONNABORTED"
    ? "The request took too long. Please try again."
    : error.message) ||
  "Something went wrong. Please try again.";

export const assetUrl = (relativePath) => {
  if (!relativePath) return "";
  if (/^https?:\/\//i.test(relativePath)) return relativePath;
  const apiUrl = new URL(api.defaults.baseURL, window.location.origin);
  return `${apiUrl.origin}${relativePath.startsWith("/") ? relativePath : `/${relativePath}`}`;
};

export const authApi = {
  register: (payload) => api.post("/auth/register", payload),
  login: (payload) => api.post("/auth/login", payload),
  profile: () => api.get("/auth/profile"),
};

export const usersApi = {
  list: (params) => api.get("/users", { params }),
  get: (id) => api.get(`/users/${id}`),
  create: (payload) => api.post("/users", payload),
  update: (id, payload) => api.put(`/users/${id}`, payload),
  remove: (id) => api.delete(`/users/${id}`),
  updateStatus: (id, status) => api.patch(`/users/${id}/status`, { status }),
};

export const coursesApi = {
  list: (params) => api.get("/courses", { params }),
  get: (id) => api.get(`/courses/${id}`),
  create: (payload) => api.post("/courses", payload),
  update: (id, payload) => api.put(`/courses/${id}`, payload),
  remove: (id) => api.delete(`/courses/${id}`),
  enroll: (id) => api.post(`/courses/${id}/enroll`),
  enrolled: () => api.get("/courses/my/enrolled"),
  teaching: () => api.get("/courses/my/teaching"),
  completeLesson: (courseId, lessonId) =>
    api.post(`/courses/${courseId}/lessons/${lessonId}/complete`),
  addLegacyLesson: (courseId, payload) =>
    api.post(`/courses/${courseId}/lessons`, payload),
};

export const lessonsApi = {
  listByCourse: (courseId) => api.get(`/lessons/course/${courseId}`),
  get: (id) => api.get(`/lessons/${id}`),
  create: (payload) => api.post("/lessons", payload),
  update: (id, payload) => api.put(`/lessons/${id}`, payload),
  remove: (id) => api.delete(`/lessons/${id}`),
  uploadMaterial: (lessonId, formData) =>
    api.post(`/lessons/${lessonId}/materials`, formData),
  listMaterials: (lessonId) => api.get(`/lessons/${lessonId}/materials`),
  removeMaterial: (materialId) =>
    api.delete(`/lessons/materials/${materialId}`),
};

export const assignmentsApi = {
  list: (params) => api.get("/assignments", { params }),
  get: (id) => api.get(`/assignments/${id}`),
  listByCourse: (courseId) => api.get(`/assignments/course/${courseId}`),
  create: (payload) => api.post("/assignments", payload),
  update: (id, payload) => api.put(`/assignments/${id}`, payload),
  remove: (id) => api.delete(`/assignments/${id}`),
  submit: (id, formData) => api.post(`/assignments/${id}/submit`, formData),
  submissions: (id) => api.get(`/assignments/${id}/submissions`),
  gradeSubmission: (submissionId, payload) =>
    api.put(`/assignments/submissions/${submissionId}/grade`, payload),
};

export const quizzesApi = {
  list: (params) => api.get("/quizzes", { params }),
  get: (id) => api.get(`/quizzes/${id}`),
  listByCourse: (courseId) => api.get(`/quizzes/course/${courseId}`),
  create: (payload) => api.post("/quizzes", payload),
  update: (id, payload) => api.put(`/quizzes/${id}`, payload),
  remove: (id) => api.delete(`/quizzes/${id}`),
  addQuestion: (id, payload) => api.post(`/quizzes/${id}/questions`, payload),
  questions: (id) => api.get(`/quizzes/${id}/questions`),
  updateQuestion: (questionId, payload) =>
    api.put(`/quizzes/questions/${questionId}`, payload),
  removeQuestion: (questionId) =>
    api.delete(`/quizzes/questions/${questionId}`),
  attempt: (id, answers) => api.post(`/quizzes/${id}/attempt`, { answers }),
  attempts: (id) => api.get(`/quizzes/${id}/attempts`),
  myAttempts: () => api.get("/quizzes/my/attempts"),
};

export const notificationsApi = {
  list: (params) => api.get("/notifications", { params }),
  mine: (params) => api.get("/notifications/my", { params }),
  create: (payload) => api.post("/notifications", payload),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export const aiApi = {
  chat: (payload) => api.post("/ai/chat", payload),
  summarize: (payload) => api.post("/ai/summarize", payload),
  generateQuiz: (payload) => api.post("/ai/generate-quiz", payload),
  assignmentFeedback: (payload) =>
    api.post("/ai/assignment-feedback", payload),
  studyPlanner: (payload) => api.post("/ai/study-planner", payload),
  courseOutline: (payload) => api.post("/ai/course-outline", payload),
  reports: (params) => api.get("/ai/reports", { params }),
};

export const pdfChatApi = {
  upload: (formData) => api.post("/pdf-chat/upload", formData),
  ask: (payload) => api.post("/pdf-chat/ask", payload),
  documents: () => api.get("/pdf-chat/documents"),
  document: (id) => api.get(`/pdf-chat/documents/${id}`),
  removeDocument: (id) => api.delete(`/pdf-chat/documents/${id}`),
};

export const dashboardApi = {
  get: () => api.get("/dashboard"),
};

export const systemApi = {
  reports: () => api.get("/system/reports"),
  activityLogs: (params) => api.get("/system/activity-logs", { params }),
  settings: () => api.get("/system/settings"),
  updateSettings: (settings) => api.put("/system/settings", { settings }),
};
