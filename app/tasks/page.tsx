"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type Task = { id: string | number; title: string };

// One state value, so the page is always in exactly one of the three states.
type State =
  | { status: "loading" }
  | { status: "error"; message: string; httpStatus?: number }
  | { status: "success"; tasks: Task[] };

export default function TasksPage() {
  const [state, setState] = useState<State>({ status: "loading" });

  // Runs once on mount: fetch the tasks.
  useEffect(() => {
    // Aborting on unmount stops a late response from updating an unmounted
    // page. It also covers React Strict Mode's mount-unmount-mount in dev.
    const controller = new AbortController();

    async function load() {
      try {
        const res = await apiFetch("/tasks", { signal: controller.signal });
        if (!res.ok) {
          setState({
            status: "error",
            message: res.statusText || "Request failed",
            httpStatus: res.status,
          });
          return;
        }
        const data: unknown = await res.json();
        if (!Array.isArray(data)) {
          setState({ status: "error", message: "Unexpected response from the tasks server." });
          return;
        }
        setState({ status: "success", tasks: data as Task[] });
      } catch {
        if (controller.signal.aborted) return;
        // Network failure (server down, CORS) or a body that isn't JSON:
        // there's no HTTP status to show.
        setState({ status: "error", message: "Could not load tasks." });
      }
    }

    load();
    return () => controller.abort();
  }, []);

  return (
    <main>
      <div className="container">
        <h1 className="page-title">Tasks</h1>

        {state.status === "loading" && (
          <p className="leads-status">Loading tasks…</p>
        )}

        {state.status === "error" && (
          <p className="leads-error" role="alert">
            {state.httpStatus !== undefined
              ? `Error ${state.httpStatus}: ${state.message}`
              : state.message}
          </p>
        )}

        {state.status === "success" &&
          (state.tasks.length === 0 ? (
            <p className="leads-status">No tasks yet.</p>
          ) : (
            <ul>
              {state.tasks.map((task, i) => (
                <li key={task.id ?? i}>{task.title}</li>
              ))}
            </ul>
          ))}
      </div>
    </main>
  );
}
