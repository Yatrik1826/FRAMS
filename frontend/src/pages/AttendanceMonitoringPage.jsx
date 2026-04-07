import { useEffect, useRef, useState } from "react";

import { attendanceService } from "../services/endpoints";

const AttendanceMonitoringPage = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [feedStatus, setFeedStatus] = useState("Starting recognition stream...");
  const [detections, setDetections] = useState([]);
  const lockRef = useRef(false);

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
      if (videoRef.current) videoRef.current.srcObject = stream;
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(async () => {
      if (lockRef.current || !videoRef.current || !canvasRef.current || videoRef.current.readyState < 2) return;
      lockRef.current = true;

      try {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        const imageBase64 = canvas.toDataURL("image/jpeg", 0.8);
        const rec = await attendanceService.recognize({ imageBase64 });
        const results = rec.data;
        setDetections(results);

        for (const item of results) {
          if (!item.isUnknown && item.livenessPassed) {
            await attendanceService.autoMark({ studentId: item.studentId, confidenceScore: item.confidenceScore });
          }
        }

        setFeedStatus(`Processed ${results.length} face(s)`);
      } catch (err) {
        setFeedStatus(err.response?.data?.detail || "Recognition API unavailable");
      } finally {
        lockRef.current = false;
      }
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="card p-4">
        <h3 className="mb-3 text-lg font-bold">Real-time Recognition</h3>
        <video ref={videoRef} autoPlay className="h-[420px] w-full rounded-xl object-cover" />
        <canvas ref={canvasRef} className="hidden" />
        <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>{feedStatus}</p>
      </div>
      <div className="card p-4">
        <h3 className="mb-2 text-lg font-bold">Detection Results</h3>
        <div className="space-y-2">
          {detections.map((d, idx) => (
            <div key={idx} className="rounded-xl border p-3">
              <p className="font-bold">{d.studentName || "Unknown"}</p>
              <p className="text-xs">Confidence: {(d.confidenceScore * 100).toFixed(1)}%</p>
              <p className="text-xs">Liveness: {d.livenessPassed ? "Passed" : "Failed"}</p>
            </div>
          ))}
          {detections.length === 0 && <p className="text-sm">No faces detected yet.</p>}
        </div>
      </div>
    </div>
  );
};

export default AttendanceMonitoringPage;
