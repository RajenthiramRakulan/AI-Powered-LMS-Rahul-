import { useEffect, useState } from "react";
import { dashboardApi, errorMessage } from "../services/api";

export function useDashboardData() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    dashboardApi.get()
      .then((response) => {
        if (active) setData(response.data);
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, []);

  return { data, error, loading: !data && !error };
}
