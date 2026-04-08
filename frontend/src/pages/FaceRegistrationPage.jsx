import { useEffect, useRef, useState } from "react";

import { studentService } from "../services/endpoints";
import { useUIStore } from "../store/uiStore";

const toBase64 = (canvas) => canvas.toDataURL("image/jpeg", 0.92);

const FaceRegistrationPage = () => {
  const pushNotification = useUIStore((state) => state.pushNotification);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [message, setMessage] = useState("Capture a clear frontal face image.");
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState(false);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startCamera = async () => {
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setMessage("Camera ready. Choose a student and save an encoding.");
    } catch {
      setMessage("Camera access was denied or is unavailable on this device.");
    }
  };

  const loadStudents = async () => {
    try {
      setLoading(true);
      const res = await studentService.list();
      setStudents(res.data);
      if (res.data[0]) setStudentId(res.data[0].id);
    } catch (err) {
      setMessage(err.response?.data?.detail || "Unable to load students.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startCamera();
    loadStudents();
    return () => stopCamera();
  }, []);

  const captureAndRegister = async () => {
    if (!studentId || !videoRef.current || !canvasRef.current) {
      setMessage("Select a student and make sure the camera is running.");
      return;
    }

    try {
      setCapturing(true);
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      const imageBase64 = toBase64(canvas);

      await studentService.registerFace(studentId, { imageBase64 });
      setMessage("Face encoding saved successfully.");
      pushNotification({ title: "Face registered", message: "Student biometrics are ready for recognition." });
      await loadStudents();
    } catch (err) {
      setMessage(err.response?.data?.detail || "Face registration failed.");
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Live Camera</h3>
          <button className="rounded-lg border px-3 py-2 text-sm font-semibold" onClick={startCamera}>
            Restart Camera
          </button>
        </div>
        <video ref={videoRef} autoPlay playsInline muted className="h-[360px] w-full rounded-xl object-cover" />
        <canvas ref={canvasRef} className="hidden" />
      </div>
      <div className="card space-y-3 p-4">
        <h3 className="text-lg font-bold">Register Face</h3>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Save a high-quality face encoding before live attendance begins.
        </p>
        <select className="w-full rounded border p-3" value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={loading || students.length === 0}>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.name} ({student.rollNumber})</option>
          ))}
        </select>
        <button disabled={capturing || !studentId} className="rounded-lg bg-teal-600 px-3 py-3 font-semibold text-white disabled:opacity-60" onClick={captureAndRegister}>
          {capturing ? "Saving..." : "Capture & Save Encoding"}
        </button>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{message}</p>
        {!loading && students.length === 0 && (
          <p className="text-sm text-red-600">Add students first so face registration has a target record.</p>
        )}
      </div>
    </div>
  );
};

export default FaceRegistrationPage;
