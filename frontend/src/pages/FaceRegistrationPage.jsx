import { useEffect, useRef, useState } from "react";

import { studentService } from "../services/endpoints";

const toBase64 = (canvas) => canvas.toDataURL("image/jpeg", 0.92);

const FaceRegistrationPage = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [message, setMessage] = useState("Capture a clear frontal face image.");

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
      if (videoRef.current) videoRef.current.srcObject = stream;
    });
    studentService.list().then((res) => {
      setStudents(res.data);
      if (res.data[0]) setStudentId(res.data[0].id);
    });
  }, []);

  const captureAndRegister = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const imageBase64 = toBase64(canvas);

    await studentService.registerFace(studentId, { imageBase64 });
    setMessage("Face encoding saved successfully.");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="card p-4">
        <h3 className="mb-3 text-lg font-bold">Live Camera</h3>
        <video ref={videoRef} autoPlay className="h-[360px] w-full rounded-xl object-cover" />
        <canvas ref={canvasRef} className="hidden" />
      </div>
      <div className="card space-y-3 p-4">
        <h3 className="text-lg font-bold">Register Face</h3>
        <select className="w-full rounded border p-2" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          {students.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>
          ))}
        </select>
        <button className="rounded-lg bg-teal-600 px-3 py-2 font-semibold text-white" onClick={captureAndRegister}>
          Capture & Save Encoding
        </button>
        <p className="text-sm" style={{ color: "var(--muted)" }}>{message}</p>
      </div>
    </div>
  );
};

export default FaceRegistrationPage;
