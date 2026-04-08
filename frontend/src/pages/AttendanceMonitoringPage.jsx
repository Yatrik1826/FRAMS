import { useEffect, useMemo, useRef, useState } from "react";

import { attendanceService } from "../services/endpoints";
import { useUIStore } from "../store/uiStore";

const emotionStyles = {
  happy: { label: "Happy", bg: "rgba(17,121,92,0.12)", color: "var(--success)" },
  sleepy: { label: "Sleepy", bg: "rgba(178,115,7,0.12)", color: "var(--warning)" },
  angry: { label: "Angry", bg: "rgba(180,66,52,0.12)", color: "var(--danger)" },
  neutral: { label: "Neutral", bg: "var(--brand-soft)", color: "var(--brand)" },
};

const AttendanceMonitoringPage = () => {
  const pushNotification = useUIStore((state) => state.pushNotification);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const processedRef = useRef(new Set());
  const [feedStatus, setFeedStatus] = useState("Camera is ready.");
  const [detections, setDetections] = useState([]);
  const [isRunning, setIsRunning] = useState(false);

  const emotionSummary = useMemo(() => {
    return detections.reduce((acc, item) => {
      const key = item.emotionLabel || "neutral";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }, [detections]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startCamera = async () => {
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setFeedStatus("Camera ready.");
    } catch {
      setFeedStatus("Camera access unavailable.");
    }
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (!isRunning) return undefined;

    let cancelled = false;
    const timer = setInterval(async () => {
      if (cancelled || !videoRef.current || !canvasRef.current || videoRef.current.readyState < 2) return;

      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        const imageBase64 = canvas.toDataURL("image/jpeg", 0.84);
        const rec = await attendanceService.recognize({ imageBase64 });
        const results = rec.data;
        setDetections(results);

        for (const item of results) {
          if (!item.isUnknown && item.livenessPassed && item.studentId) {
            const fingerprint = `${item.studentId}:${new Date().toISOString().slice(0, 10)}`;
            if (!processedRef.current.has(fingerprint)) {
              await attendanceService.autoMark({ studentId: item.studentId, confidenceScore: item.confidenceScore });
              processedRef.current.add(fingerprint);
              pushNotification({ title: "Attendance marked", message: `${item.studentName} recorded.` });
            }
          }
        }

        setFeedStatus(results.length ? `Detected ${results.length} face(s).` : "No face detected.");
      } catch (err) {
        setFeedStatus(err.response?.data?.detail || "Recognition unavailable.");
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isRunning, pushNotification]);

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <div className="panel p-5 lg:p-6">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-2xl font-bold">Live Attendance</h3>
            <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
              Real-time recognition and automatic attendance marking.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="rounded-2xl border px-4 py-2.5 text-sm font-semibold" onClick={startCamera}>
              Restart camera
            </button>
            <button
              className="rounded-2xl px-4 py-2.5 text-sm font-semibold text-white"
              style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))" }}
              onClick={() => setIsRunning((value) => !value)}
            >
              {isRunning ? "Pause" : "Start"}
            </button>
          </div>
        </div>

        <video ref={videoRef} autoPlay playsInline muted className="h-[520px] w-full rounded-[28px] object-cover" />
        <canvas ref={canvasRef} className="hidden" />

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="pill">{isRunning ? "Monitoring" : "Ready"}</span>
          <p className="text-sm" style={{ color: "var(--muted)" }}>{feedStatus}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="panel p-5">
          <h3 className="text-lg font-bold">Mood summary</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Object.entries(emotionStyles).map(([key, style]) => (
              <div key={key} className="rounded-[20px] p-4" style={{ background: style.bg, color: style.color }}>
                <p className="text-xs uppercase tracking-[0.14em]" style={{ opacity: 0.82 }}>{style.label}</p>
                <p className="mt-2 text-2xl font-extrabold">{emotionSummary[key] || 0}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold">Detections</h3>
            <span className="text-sm" style={{ color: "var(--muted)" }}>{detections.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {detections.map((d, idx) => {
              const emotion = emotionStyles[d.emotionLabel] || emotionStyles.neutral;
              return (
                <div key={`${d.studentId || "unknown"}-${idx}`} className="metric-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold">{d.studentName || "Unknown"}</p>
                      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                        Confidence {(d.confidenceScore * 100).toFixed(1)}%
                      </p>
                    </div>
                    <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ background: emotion.bg, color: emotion.color }}>
                      {emotion.label}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs" style={{ color: "var(--muted)" }}>
                    <span>Liveness {d.livenessPassed ? "passed" : "failed"}</span>
                    <span>{d.isUnknown ? "Unmatched" : "Matched"}</span>
                  </div>
                </div>
              );
            })}
            {detections.length === 0 && (
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                No detections yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceMonitoringPage;
