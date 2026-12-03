import type { Health, Moment, SearchResult, StudioSettings, Video, VideoStatus, WorkflowStep } from "./types";

type VideoJson = {
  id: string;
  title: string;
  duration: number;
  status: VideoStatus;
  error: string | null;
  moment_count: number;
  created_at: string;
  frame_interval: number;
  detail: string;
  context?: string;
  ai_mode?: boolean;
  frame_count?: number;
  segment_count?: number;
  device?: string;
};

type MomentJson = {
  id: string;
  start: number;
  end: number;
  transcript: string;
  caption: string;
  frame_url: string | null;
  kind: string;
  score: number | null;
  distance?: number | null;
  preferred?: boolean;
  reasoning?: string;
};

type SearchJson = {
  moments: MomentJson[];
  workflow?: WorkflowStep[];
  groq_active?: boolean;
  context?: string;
};

function toVideo(raw: VideoJson): Video {
  return {
    id: raw.id,
    title: raw.title,
    duration: raw.duration,
    status: raw.status,
    error: raw.error,
    momentCount: raw.moment_count,
    createdAt: raw.created_at,
    frameInterval: raw.frame_interval,
    detail: raw.detail,
    context: raw.context ?? "",
    aiMode: Boolean(raw.ai_mode),
    frameCount: raw.frame_count ?? 0,
    segmentCount: raw.segment_count ?? 0,
    device: raw.device ?? "cpu",
  };
}

function toMoment(raw: MomentJson): Moment {
  return {
    id: raw.id,
    start: raw.start,
    end: raw.end,
    transcript: raw.transcript,
    caption: raw.caption,
    frameUrl: raw.frame_url,
    kind: raw.kind,
    score: raw.score,
    distance: raw.distance ?? null,
    preferred: Boolean(raw.preferred),
    reasoning: raw.reasoning ?? "",
  };
}

async function fail(response: Response): Promise<never> {
  let message = `Request failed (${response.status})`;
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") message = body.detail;
  } catch {
    // The body was not JSON.
  }
  throw new Error(message);
}

export async function fetchHealth(): Promise<Health> {
  const response = await fetch("/api/health");
  if (!response.ok) await fail(response);
  return response.json() as Promise<Health>;
}

export async function fetchSettings(): Promise<StudioSettings> {
  const response = await fetch("/api/settings");
  if (!response.ok) await fail(response);
  const body = (await response.json()) as { groq_configured: boolean; groq_key_masked: string };
  return { groqConfigured: body.groq_configured, groqKeyMasked: body.groq_key_masked };
}

export async function saveSettings(apiKey: string): Promise<StudioSettings> {
  const body = new FormData();
  body.set("groq_api_key", apiKey);
  const response = await fetch("/api/settings", { method: "POST", body });
  if (!response.ok) await fail(response);
  const saved = (await response.json()) as { groq_configured: boolean; groq_key_masked: string };
  return { groqConfigured: saved.groq_configured, groqKeyMasked: saved.groq_key_masked };
}

export async function fetchLibrary(): Promise<Video[]> {
  const response = await fetch("/api/library");
  if (!response.ok) await fail(response);
  const rows = (await response.json()) as VideoJson[];
  return rows.map(toVideo);
}

export async function fetchVideo(videoId: string): Promise<Video> {
  const response = await fetch(`/api/library/${videoId}`);
  if (!response.ok) await fail(response);
  return toVideo((await response.json()) as VideoJson);
}

export async function startIndex(input: {
  file: File | null;
  url: string;
  frameInterval: number;
  context: string;
  aiMode: boolean;
}): Promise<Video> {
  const body = new FormData();
  if (input.file) body.set("file", input.file);
  if (input.url.trim()) body.set("url", input.url.trim());
  body.set("frame_interval", String(input.frameInterval));
  body.set("context", input.context);
  body.set("ai_mode", input.aiMode ? "true" : "false");
  const response = await fetch("/api/library", { method: "POST", body });
  if (!response.ok) await fail(response);
  return toVideo((await response.json()) as VideoJson);
}

export async function deleteVideo(videoId: string): Promise<void> {
  const response = await fetch(`/api/library/${videoId}`, { method: "DELETE" });
  if (!response.ok) await fail(response);
}

export async function fetchMoments(videoId: string, query: string, aiMode: boolean): Promise<SearchResult> {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  params.set("ai_mode", aiMode ? "true" : "false");
  params.set("limit", "6");
  const response = await fetch(`/api/library/${videoId}/moments?${params.toString()}`);
  if (!response.ok) await fail(response);
  const body = (await response.json()) as SearchJson;
  return {
    moments: body.moments.map(toMoment),
    workflow: body.workflow ?? [],
    groqActive: Boolean(body.groq_active),
    context: body.context ?? "",
  };
}
