export type VideoStatus =
  | "queued"
  | "preparing"
  | "transcribing"
  | "captioning"
  | "indexing"
  | "ready"
  | "failed";

export type Video = {
  id: string;
  title: string;
  duration: number;
  status: VideoStatus;
  error: string | null;
  momentCount: number;
  createdAt: string;
  frameInterval: number;
  detail: string;
  context: string;
  aiMode: boolean;
  frameCount: number;
  segmentCount: number;
  device: string;
};

export type Moment = {
  id: string;
  start: number;
  end: number;
  transcript: string;
  caption: string;
  frameUrl: string | null;
  kind: string;
  score: number | null;
  distance: number | null;
  preferred: boolean;
  reasoning: string;
};

export type WorkflowStep = {
  id: string;
  title: string;
  detail: string;
  engine: string;
  active: boolean;
};

export type SearchResult = {
  moments: Moment[];
  workflow: WorkflowStep[];
  groqActive: boolean;
  context: string;
};

export type Health = {
  status: string;
  ffmpeg: boolean;
  videos: number;
};

export type StudioSettings = {
  groqConfigured: boolean;
  groqKeyMasked: string;
};
