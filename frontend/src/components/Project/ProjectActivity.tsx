import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
} from "@heroicons/react/24/solid";
import { useEffect, useState } from "react";
import type { RealtimeImageStatus } from "../../services/realtime/imageStatusSocket.service";

type ActivityEvent = {
  id: string;
  fileName: string;
  status: "Pending" | "Processing" | "Completed" | "Failed";
  occurredAt: string;
  originalUrl?: string;
};

type ProjectActivityProps = {
  events: ActivityEvent[];
};

export type { ActivityEvent };

export function realtimeToActivityEvent(
  payload: RealtimeImageStatus,
): ActivityEvent {
  const statusMap: Record<RealtimeImageStatus["status"], ActivityEvent["status"]> =
    {
      PENDING: "Pending",
      PROCESSING: "Processing",
      COMPLETED: "Completed",
      FAILED: "Failed",
    };

  return {
    id: payload.imageId,
    fileName: payload.fileName ?? payload.imageId,
    status: statusMap[payload.status],
    occurredAt: payload.processedAt
      ? new Date(payload.processedAt).toLocaleTimeString()
      : new Date().toLocaleTimeString(),
    originalUrl: payload.originalUrl,
  };
}

function ActivityImage({
  src,
  alt,
}: {
  src?: string;
  alt: string;
}) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div className="flex h-16 w-16 items-center justify-center rounded-md bg-slate-100 text-xs text-slate-400">
        img
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="h-16 w-16 rounded-md object-cover"
      onError={() => setHasError(true)}
    />
  );
}

export function ProjectActivity({ events }: ProjectActivityProps) {
  const [activeTab, setActiveTab] = useState("All");
  const [progressByImageId, setProgressByImageId] = useState<
    Record<string, number>
  >({});

  const tabs = ["All", "Processing", "Completed", "Failed"];

  useEffect(() => {
    setProgressByImageId((current) => {
      const next = { ...current };

      events.forEach((event) => {
        if (event.status === "Completed" || event.status === "Failed") {
          next[event.id] = 100;
          return;
        }

        if (event.status === "Processing" && next[event.id] === undefined) {
          next[event.id] = 0;
        }
      });

      return next;
    });
  }, [events]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setProgressByImageId((current) => {
        const next = { ...current };

        events.forEach((event) => {
          if (event.status !== "Processing") {
            return;
          }

          const currentProgress = next[event.id] ?? 0;

          if (currentProgress < 95) {
            next[event.id] = currentProgress + 5;
          }
        });

        return next;
      });
    }, 700);

    return () => window.clearInterval(intervalId);
  }, [events]);

  const filteredEvents =
    activeTab === "All"
      ? events
      : events.filter((event) => event.status === activeTab);

  function getTabCount(tab: string) {
    if (tab === "All") {
      return events.length;
    }

    return events.filter((event) => event.status === tab).length;
  }

  return (
    <section className="activity-card rounded-lg border bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-bold">Processing Activity</h2>

      <div className="mb-4 flex space-x-3 border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-2 text-sm font-semibold ${
              activeTab === tab
                ? "border-b-2 border-violet-600 text-violet-600"
                : "text-slate-500 hover:text-violet-500"
            }`}
            type="button"
          >
            {tab} ({getTabCount(tab)})
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filteredEvents.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-400">
            No activity yet.
          </p>
        )}

        {filteredEvents.map((event) => {
          const progress = progressByImageId[event.id] ?? 0;

          return (
            <div
              key={`${event.id}-${event.status}`}
              className="flex items-center space-x-4 border-b border-slate-100 pb-4"
            >
              <ActivityImage src={event.originalUrl} alt={event.fileName} />

              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      event.status === "Processing"
                        ? "bg-violet-100 text-violet-600"
                        : event.status === "Completed"
                          ? "bg-green-100 text-green-600"
                          : event.status === "Failed"
                            ? "bg-red-100 text-red-600"
                            : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {event.status}
                  </span>
                </div>

                <p className="mt-1 font-semibold text-slate-700">
                  {event.fileName}
                </p>

                <p className="text-xs text-slate-500">{event.occurredAt}</p>

                {event.status === "Processing" && (
                  <div className="mt-2">
                    <div className="mb-1 flex justify-between text-xs font-semibold text-violet-600">
                      <span>Loading</span>
                      <span>{progress}%</span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-slate-200">
                      <div
                        className="h-2 rounded-full bg-violet-500 transition-all duration-700"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {event.status === "Processing" && (
                <ClockIcon className="h-5 w-5 text-violet-500" />
              )}

              {event.status === "Completed" && (
                <CheckCircleIcon className="h-5 w-5 text-green-500" />
              )}

              {event.status === "Failed" && (
                <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 text-center">
        <button
          className="text-sm font-semibold text-slate-600 transition hover:text-violet-600"
          type="button"
        >
          View Full History
        </button>
      </div>
    </section>
  );
}
