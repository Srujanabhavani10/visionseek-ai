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
};

export type Health = {
  status: string;
  ffmpeg: boolean;
  videos: number;
};
