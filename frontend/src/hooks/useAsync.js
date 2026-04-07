import { useEffect, useState } from "react";

export const useAsync = (fn, deps = []) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        setLoading(true);
        setError("");
        const result = await fn();
        if (active) setData(result);
      } catch (err) {
        if (active) setError(err.response?.data?.detail || err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    run();
    return () => {
      active = false;
    };
  }, deps);

  return { loading, error, data, setData };
};
