import base64
from io import BytesIO

import cv2
import numpy as np

from app.config import get_settings

try:
    import face_recognition
except BaseException:  # pragma: no cover
    face_recognition = None

settings = get_settings()


class FaceRecognitionService:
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
        if not face_recognition:
            raise RuntimeError("face_recognition package not installed")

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
        return lap_var > 50

    def recognize(self, image: np.ndarray, known_students: list[dict]) -> list[dict]:
        if not face_recognition:
            return []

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
                    }
                )
                continue

            distances = face_recognition.face_distance(known_encodings, encoding)
            best_idx = int(np.argmin(distances))
            distance = float(distances[best_idx])
            confidence = max(0.0, min(1.0, 1 - distance))
            matched = distance < settings.recognition_threshold

            student = known_students[best_idx] if matched else None
            results.append(
                {
                    "studentId": student["_id"] if student else None,
                    "studentName": student["name"] if student else None,
                    "confidenceScore": round(confidence, 4),
                    "isUnknown": not matched,
                    "livenessPassed": self.liveness_check(image, boxes[idx]),
                }
            )

        return results


face_service = FaceRecognitionService()
