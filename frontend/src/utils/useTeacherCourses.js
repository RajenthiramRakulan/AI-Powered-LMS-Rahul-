import { useEffect, useState } from "react";
import { coursesApi, errorMessage } from "../services/api";

export function useTeacherCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reload = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await coursesApi.teaching();
      setCourses(data.courses);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    let active = true;
    coursesApi.teaching()
      .then(({ data }) => {
        if (active) setCourses(data.courses);
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  return { courses, loading, error, reload };
}
