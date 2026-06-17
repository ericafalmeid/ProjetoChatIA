import { io, type Socket } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "https://localhost:3001";

export type RealtimeImageProcessingStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export type RealtimeImageStatus = {
  imageId: string;
  projectId: string;
  userId: string;
  fileName?: string;
  status: RealtimeImageProcessingStatus;
  originalUrl?: string;
  processedUrl?: string | null;
  result?: unknown;
  error?: unknown;
  processedAt?: string;
};

type ConnectImageStatusSocketParams = {
  token: string;
  onImageStatusUpdated: (payload: RealtimeImageStatus) => void;
  onError?: (message: string) => void;
};

let socket: Socket | null = null;

export function connectImageStatusSocket({
  token,
  onImageStatusUpdated,
  onError,
}: ConnectImageStatusSocketParams) {
  if (socket) {
    socket.disconnect();
    socket = null;
  }

  const seenEvents = new Set<string>();

  const nextSocket = io(API_URL, {
    auth: {
      token,
    },
    transports: ["websocket"],
  });

  socket = nextSocket;

  nextSocket.on("connect_error", (error) => {
    onError?.(error.message);
  });

  nextSocket.on("image-status-updated", (payload: RealtimeImageStatus) => {
    const key = `${payload.imageId}:${payload.status}:${payload.processedAt ?? ""}`;

    if (seenEvents.has(key)) {
      return;
    }

    seenEvents.add(key);
    onImageStatusUpdated(payload);
  });

  return () => {
    nextSocket.off("connect_error");
    nextSocket.off("image-status-updated");
    nextSocket.disconnect();

    if (socket === nextSocket) {
      socket = null;
    }
  };
}
