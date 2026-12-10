"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

// The server identifies tasks by _id (a string), not id.
type Task = { _id: string; title: string; imageUrl?: string };

// One state value, so the page is always in exactly one of the three states.
type State =
  | { status: "loading" }
  | { status: "error"; message: string; httpStatus?: number }
  | { status: "success"; tasks: Task[] };

const TOKEN_KEY = "token";

// True if the server's reply looks like a task we can display.
function isTask(value: unknown): value is Task {
  return (
    !!value && typeof value === "object" && "title" in value && typeof value.title === "string"
  );
}

// Gets the server's own error message from a failed response: a JSON
// `error` or `message` field, or a plain-text body. If there's neither,
// it falls back to the status code.
async function serverError(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const data: unknown = JSON.parse(text);
    if (data && typeof data === "object") {
      if ("error" in data && typeof data.error === "string" && data.error) return data.error;
      if ("message" in data && typeof data.message === "string" && data.message) {
        return data.message;
      }
    }
  } catch {
    // Not JSON: try the plain-text body below.
  }
  if (res.headers.get("content-type")?.startsWith("text/plain") && text.trim()) {
    return text.trim();
  }
  return `Error ${res.status}${res.statusText ? `: ${res.statusText}` : ""}`;
}

// Our own server. It calls the weather service with its own API key, so no
// key is ever sent to the browser.
const WEATHER_URL = "http://localhost:4000/api/weather";

type Weather = { city: string; temperature: number; description: string };

// True if the server's reply has the three fields we display.
function isWeather(value: unknown): value is Weather {
  return (
    !!value &&
    typeof value === "object" &&
    "city" in value && typeof value.city === "string" &&
    "temperature" in value && typeof value.temperature === "number" &&
    Number.isFinite(value.temperature) &&
    "description" in value && typeof value.description === "string"
  );
}

// The API server. Relative image URLs it returns (like "/uploads/a.jpg")
// live there, not on this Next.js app.
const API_ORIGIN = "http://localhost:4000";

// Turns a task's imageUrl into a safe <img src>. Relative paths resolve
// against the API server; anything that isn't http(s) is ignored.
function imageSrc(imageUrl: unknown): string | null {
  if (typeof imageUrl !== "string" || imageUrl === "") return null;
  try {
    const url = new URL(imageUrl, API_ORIGIN);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

// One task, with its photo and its own upload state, so uploading to one
// task doesn't lock or show errors on the others.
function TaskItem({ task, onUpdate }: { task: Task; onUpdate: (task: Task) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Blocks a second click fired before the re-render that disables the button.
  const uploadingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const src = imageSrc(task.imageUrl);

  async function handleUpload() {
    if (!file || uploadingRef.current) return;

    uploadingRef.current = true;
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("image", file);
      // No Content-Type header: the browser sets multipart/form-data and
      // its boundary itself. Setting it by hand would break the upload.
      const res = await apiFetch(`/tasks/${encodeURIComponent(task._id)}/image`, {
        method: "POST",
        body,
      });
      if (!res.ok) {
        setError(await serverError(res));
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      const imageUrl =
        data && typeof data === "object" && "imageUrl" in data ? data.imageUrl : null;
      if (typeof imageUrl !== "string" || imageUrl === "") {
        setError(
          "The server accepted the photo but didn't send back its imageUrl. Reload the page to check.",
        );
        return;
      }
      // Use the server's copy of the task if it sent one, else just the new imageUrl.
      onUpdate(isTask(data) ? { ...task, ...data, imageUrl } : { ...task, imageUrl });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      // No response at all (server down, CORS), so there's no server error to show.
      setError("Could not reach the server. The photo may not have been uploaded.");
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  }

  return (
    <li>
      {task.title}
      {src && (
        <div>
          {/* A plain <img>: next/image would need the API server added to
              images.remotePatterns in next.config.ts. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={`Photo for ${task.title}`} width={160} />
        </div>
      )}
      <div>
        <label htmlFor={inputId}>Photo</label>{" "}
        <input
          id={inputId}
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          disabled={uploading}
        />
        <button
          type="button"
          className="control-btn"
          onClick={handleUpload}
          disabled={!file || uploading}
          aria-label={`Upload photo for ${task.title}`}
        >
          {uploading ? "Uploading..." : "Upload"}
        </button>
      </div>
      {error && (
        <p className="leads-error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

export default function TasksPage() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  // A ref updates at once, so it blocks a second submit fired before the
  // re-render that disables the button.
  const creatingRef = useRef(false);
  const id = useId();
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  // Same double-submit guard as the task form.
  const weatherLoadingRef = useRef(false);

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

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed === "" || creatingRef.current) return;

    creatingRef.current = true;
    setCreating(true);
    setCreateError(null);
    try {
      const res = await apiFetch("/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!res.ok) {
        setCreateError(await serverError(res));
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      if (!isTask(data)) {
        setCreateError(
          "The server accepted the request but didn't send the task back. Reload the page to check.",
        );
        return;
      }
      // Only now, with the server's saved copy in hand, add it to the list.
      setState((prev) =>
        prev.status === "success" ? { ...prev, tasks: [...prev.tasks, data] } : prev,
      );
      setTitle("");
    } catch {
      // No response at all (server down, CORS), so there's no server error to show.
      setCreateError("Could not reach the server. The task may not have been saved.");
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  }

  function handleLogout() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Storage unavailable: nothing to clear.
    }
    router.replace("/login");
  }

  // Swaps in a task the server has just confirmed (e.g. after a photo upload).
  function handleTaskUpdate(updated: Task) {
    setState((prev) =>
      prev.status === "success"
        ? { ...prev, tasks: prev.tasks.map((t) => (t._id === updated._id ? updated : t)) }
        : prev,
    );
  }

  async function handleWeather(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = city.trim();
    if (trimmed === "" || weatherLoadingRef.current) return;

    weatherLoadingRef.current = true;
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      // URLSearchParams encodes the city, so "São Paulo" or "a&b" are sent safely.
      const params = new URLSearchParams({ city: trimmed });
      const res = await fetch(`${WEATHER_URL}?${params}`);
      if (!res.ok) {
        setWeather(null);
        setWeatherError(await serverError(res));
        return;
      }
      const data: unknown = await res.json().catch(() => null);
      if (!isWeather(data)) {
        setWeather(null);
        setWeatherError("Unexpected response from the weather server.");
        return;
      }
      setWeather(data);
    } catch {
      setWeather(null);
      setWeatherError("Could not reach the weather server.");
    } finally {
      weatherLoadingRef.current = false;
      setWeatherLoading(false);
    }
  }

  return (
    <main>
      <div className="container">
        <h1 className="page-title">Tasks</h1>
        <button type="button" className="control-btn" onClick={handleLogout}>
          Log out
        </button>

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

        {state.status === "success" && (
          <form className="add-lead-form" onSubmit={handleCreate} aria-label="Add a task">
            <div className="form-field">
              <label htmlFor={`${id}-title`}>Title</label>
              <input
                id={`${id}-title`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="add-lead-btn" disabled={creating || title.trim() === ""}>
              {creating ? "Adding..." : "Add task"}
            </button>
            {createError && (
              <p className="leads-error" role="alert">
                {createError}
              </p>
            )}
          </form>
        )}

        {state.status === "success" &&
          (state.tasks.length === 0 ? (
            <p className="leads-status">No tasks yet.</p>
          ) : (
            <ul>
              {state.tasks.map((task, i) => (
                <TaskItem key={task._id ?? i} task={task} onUpdate={handleTaskUpdate} />
              ))}
            </ul>
          ))}

        <section aria-label="Weather">
          <h2>Weather</h2>
          <form className="add-lead-form" onSubmit={handleWeather} aria-label="Check weather">
            <div className="form-field">
              <label htmlFor={`${id}-city`}>City</label>
              <input
                id={`${id}-city`}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="add-lead-btn"
              disabled={weatherLoading || city.trim() === ""}
            >
              {weatherLoading ? "Checking..." : "Get weather"}
            </button>
          </form>
          {/* aria-live: screen readers announce each new result or error. */}
          <div aria-live="polite">
            {weatherLoading ? (
              <p className="leads-status">Loading weather…</p>
            ) : weatherError ? (
              <p className="leads-error">{weatherError}</p>
            ) : weather ? (
              <p className="leads-status">
                {weather.city}: {Math.round(weather.temperature)}° — {weather.description}
              </p>
            ) : (
              <p className="leads-status">Enter a city</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
