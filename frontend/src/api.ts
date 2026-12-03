import type { Health, Moment, Video, VideoStatus } from "./types";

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

export async function uploadVideo(file: File, frameInterval: number): Promise<Video> {
  const body = new FormData();
  body.set("file", file);
  body.set("frame_interval", String(frameInterval));
  const response = await fetch("/api/library", { method: "POST", body });
  if (!response.ok) await fail(response);
  return toVideo((await response.json()) as VideoJson);
}

export async function deleteVideo(videoId: string): Promise<void> {
  const response = await fetch(`/api/library/${videoId}`, { method: "DELETE" });
  if (!response.ok) await fail(response);
}

export async function fetchMoments(videoId: string, query: string): Promise<Moment[]> {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  const response = await fetch(`/api/library/${videoId}/moments?${params.toString()}`);
  if (!response.ok) await fail(response);
  const body = (await response.json()) as { moments: MomentJson[] };
  return body.moments.map(toMoment);
}
