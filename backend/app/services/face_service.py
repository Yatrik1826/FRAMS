import base64
from io import BytesIO
from math import dist

import cv2
import numpy as np
from fastapi import HTTPException, status

from app.config import get_settings

try:
    import face_recognition
except BaseException:  # pragma: no cover
    face_recognition = None

settings = get_settings()


class FaceRecognitionService:
    def ensure_face_recognition_available(self) -> None:
        if not face_recognition:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Face recognition is unavailable. Install the 'face_recognition' package and restart the backend.",
            )

    def decode_image(self, image_base64: str) -> np.ndarray:
        try:
            if "," in image_base64:
                image_base64 = image_base64.split(",", 1)[1]
            raw = base64.b64decode(image_base64)
            np_arr = np.frombuffer(raw, np.uint8)
            img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            if img is None:
                raise ValueError("Invalid image")
            return img
        except Exception as exc:  # pragma: no cover
            raise ValueError("Could not decode image") from exc

    def detect_faces(self, image: np.ndarray) -> list[tuple[int, int, int, int]]:
        if face_recognition:
            rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            return face_recognition.face_locations(rgb, model="hog")

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        classifier = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        detected = classifier.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5)
        converted = []
        for (x, y, w, h) in detected:
            converted.append((y, x + w, y + h, x))
        return converted

    def encode_face(self, image: np.ndarray) -> list[float]:
        self.ensure_face_recognition_available()

        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        locations = face_recognition.face_locations(rgb, model="hog")
        encodings = face_recognition.face_encodings(rgb, locations)

        if len(encodings) != 1:
            raise ValueError("Exactly one face is required for registration")

        return encodings[0].tolist()

    def liveness_check(self, image: np.ndarray, face_box: tuple[int, int, int, int]) -> bool:
        top, right, bottom, left = face_box
        face_crop = image[max(top, 0):max(bottom, 0), max(left, 0):max(right, 0)]
        if face_crop.size == 0:
            return False

        lap_var = cv2.Laplacian(cv2.cvtColor(face_crop, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var()
        return bool(lap_var > 50)

    def estimate_emotion(self, image: np.ndarray, face_box: tuple[int, int, int, int]) -> str:
        if not face_recognition:
            return "neutral"

        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        landmarks_list = face_recognition.face_landmarks(rgb, [face_box])
        if not landmarks_list:
            return "neutral"

        landmarks = landmarks_list[0]
        top, right, bottom, left = face_box
        face_height = max(float(bottom - top), 1.0)
        face_width = max(float(right - left), 1.0)

        top_lip = landmarks.get("top_lip", [])
        bottom_lip = landmarks.get("bottom_lip", [])
        left_eye = landmarks.get("left_eye", [])
        right_eye = landmarks.get("right_eye", [])
        left_eyebrow = landmarks.get("left_eyebrow", [])
        right_eyebrow = landmarks.get("right_eyebrow", [])

        def avg_y(points: list[tuple[int, int]]) -> float:
            return sum(point[1] for point in points) / max(len(points), 1)

        def avg_x(points: list[tuple[int, int]]) -> float:
            return sum(point[0] for point in points) / max(len(points), 1)

        def eye_aspect_ratio(points: list[tuple[int, int]]) -> float:
            if len(points) < 6:
                return 0.0
            vertical = dist(points[1], points[5]) + dist(points[2], points[4])
            horizontal = max(dist(points[0], points[3]), 1.0)
            return vertical / (2.0 * horizontal)

        mouth_open_ratio = 0.0
        smile_curve = 0.0
        mouth_width_ratio = 0.0
        if top_lip and bottom_lip:
            mouth_open_ratio = abs(avg_y(bottom_lip) - avg_y(top_lip)) / face_height
            left_corner = top_lip[0]
            right_corner = top_lip[6] if len(top_lip) > 6 else top_lip[-1]
            upper_center = top_lip[len(top_lip) // 2]
            smile_curve = ((left_corner[1] + right_corner[1]) / 2 - upper_center[1]) / face_height
            mouth_width_ratio = dist(left_corner, right_corner) / face_width

        eye_open_ratio = 0.0
        if left_eye and right_eye:
            eye_open_ratio = (eye_aspect_ratio(left_eye) + eye_aspect_ratio(right_eye)) / 2

        eyebrow_distance = 0.0
        eyebrow_slant = 0.0
        if left_eyebrow and right_eyebrow and left_eye and right_eye:
            left_distance = abs(avg_y(left_eye) - avg_y(left_eyebrow)) / face_height
            right_distance = abs(avg_y(right_eye) - avg_y(right_eyebrow)) / face_height
            eyebrow_distance = (left_distance + right_distance) / 2
            left_slant = abs(left_eyebrow[0][1] - left_eyebrow[-1][1]) / face_height
            right_slant = abs(right_eyebrow[0][1] - right_eyebrow[-1][1]) / face_height
            eyebrow_slant = (left_slant + right_slant) / 2

        if (smile_curve > 0.018 and mouth_width_ratio > 0.32) or (mouth_open_ratio > 0.035 and eye_open_ratio > 0.24):
            return "happy"
        if eye_open_ratio < 0.19 and mouth_open_ratio < 0.035:
            return "sleepy"
        if eyebrow_distance < 0.07 and eyebrow_slant > 0.015:
            return "angry"
        return "neutral"

    def recognize(self, image: np.ndarray, known_students: list[dict]) -> list[dict]:
        self.ensure_face_recognition_available()

        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        boxes = face_recognition.face_locations(rgb, model="hog")
        if not boxes:
            return []

        encodings = face_recognition.face_encodings(rgb, boxes)
        known_encodings = [np.array(student["faceEncoding"], dtype=np.float64) for student in known_students]

        results = []
        for idx, encoding in enumerate(encodings):
            if not known_encodings:
                results.append(
                    {
                        "studentId": None,
                        "studentName": None,
                        "confidenceScore": 0.0,
                        "isUnknown": True,
                        "livenessPassed": self.liveness_check(image, boxes[idx]),
                        "emotionLabel": self.estimate_emotion(image, boxes[idx]),
                    }
                )
                continue

            distances = face_recognition.face_distance(known_encodings, encoding)
            best_idx = int(np.argmin(distances))
            distance = float(distances[best_idx])
            confidence = max(0.0, min(1.0, 1 - distance))
            matched = bool(distance < settings.recognition_threshold)
            liveness_passed = bool(self.liveness_check(image, boxes[idx]))

            student = known_students[best_idx] if matched else None
            results.append(
                {
                    "studentId": student["_id"] if student else None,
                    "studentName": student["name"] if student else None,
                    "confidenceScore": float(round(confidence, 4)),
                    "isUnknown": bool(not matched),
                    "livenessPassed": liveness_passed,
                    "emotionLabel": self.estimate_emotion(image, boxes[idx]),
                }
            )

        return results

    def diagnose(self, known_students: list[dict]) -> dict:
        models_available = False
        if face_recognition:
            try:
                import face_recognition_models  # noqa: F401
                models_available = True
            except Exception:
                models_available = False

        students_with_faces = len(known_students)
        return {
            "faceRecognitionAvailable": bool(face_recognition),
            "modelsAvailable": bool(models_available),
            "studentsWithEncodings": students_with_faces,
            "recognitionThreshold": float(settings.recognition_threshold),
            "livenessCheck": "variance-of-laplacian",
            "emotionDetection": {
                "enabled": bool(face_recognition),
                "mode": "experimental-landmark-heuristic",
                "labels": ["happy", "sleepy", "angry", "neutral"],
            },
        }


face_service = FaceRecognitionService()
