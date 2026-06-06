from __future__ import annotations

import uuid
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from flask_socketio import SocketIO, emit
from flask_cors import CORS
from ultralytics import YOLO
from werkzeug.utils import secure_filename
from PIL import Image
import numpy as np


BASE_DIR   = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend" / "dist"   # served only in production
UPLOAD_DIR  = BASE_DIR / "uploads"
MODEL_PATH  = BASE_DIR / "runs" / "detect" / "pothole_waste_v1" / "weights" / "best.pt"
ALLOWED_EXTENSIONS   = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

# ── Confidence thresholds ─────────────────────────────────────────────────────
# YOLO_CONF_THRESH  : boxes below this are discarded by YOLO itself.
#   → Keep this LOW (0.30) so the model can surface pothole detections which
#     legitimately score in the 0.35-0.49 range (pothole AP@0.5 = 93%).
# MIN_HAZARD_CONF   : secondary gate — only store & broadcast a hazard when the
#   top detection clears this value.  This is what prevents empty-frame noise
#   from becoming hazards without suppressing real low-confidence potholes.
YOLO_CONF_THRESH  = 0.30   # let YOLO surface both classes freely
MIN_HAZARD_CONF   = 0.40   # gate: suppress noise but pass real detections

# ── Brightness gate ───────────────────────────────────────────────────────────
# Mean grayscale brightness of the captured JPEG (0–255).  Frames darker than
# this threshold are almost certainly a covered lens or pitch-black scene and
# are rejected WITHOUT running YOLO, preventing dark-texture false positives.
MIN_BRIGHTNESS    = 30     # 0 = pure black, 255 = pure white; tweak if needed

UPLOAD_DIR.mkdir(exist_ok=True)

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")
CORS(app, resources={r"/api/*": {"origins": "*"}})
socketio = SocketIO(app, cors_allowed_origins="*")

# Load YOLO model only if weights exist (graceful fallback for dev)
model = None
if MODEL_PATH.exists():
    model = YOLO(str(MODEL_PATH))

# ── In-memory hazard store ────────────────────────────────────────────────────
_hazards: list[dict] = []


# ── Helpers ───────────────────────────────────────────────────────────────────

def allowed_file(filename: str) -> bool:
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS


def build_action(label: str, confidence: float) -> str:
    if label == "pothole":
        if confidence >= 0.8:
            return "Dispatch road maintenance team and flag the map marker as high priority."
        return "Route to road inspection queue for manual verification."
    if confidence >= 0.8:
        return "Notify sanitation unit and add the location to the urgent cleanup list."
    return "Log the incident for the next scheduled waste collection cycle."


def build_severity(label: str, confidence: float) -> str:
    if confidence >= 0.8:
        return "HIGH"
    if confidence >= 0.55:
        return "MEDIUM"
    return "LOW"


# ── Static frontend (production) ──────────────────────────────────────────────

@app.get("/")
def index():
    index_file = FRONTEND_DIR / "index.html"
    if index_file.exists():
        return send_from_directory(FRONTEND_DIR, "index.html")
    return jsonify({"status": "API running — open http://localhost:5173 for the dev frontend"}), 200


# ── Health ────────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return jsonify({"status": "ok", "model": MODEL_PATH.name if MODEL_PATH.exists() else "not found"})


# ── Hazard CRUD ───────────────────────────────────────────────────────────────

@app.get("/api/hazards")
def get_hazards():
    return jsonify(_hazards)


@app.post("/api/hazards/<hazard_id>/resolve")
def resolve_hazard(hazard_id: str):
    global _hazards
    _hazards = [h for h in _hazards if h["id"] != hazard_id]
    socketio.emit("hazard_resolved", {"id": hazard_id})
    return jsonify({"resolved": hazard_id})


# ── Image prediction ──────────────────────────────────────────────────────────

@app.post("/api/predict")
def predict():
    if model is None:
        return jsonify({"error": "Model weights not found. Train the model first."}), 503

    if "image" not in request.files:
        return jsonify({"error": "No image file was uploaded."}), 400

    image = request.files["image"]
    if not image.filename:
        return jsonify({"error": "No image file was selected."}), 400

    if not allowed_file(image.filename):
        return jsonify({"error": "Unsupported file type. Upload a JPG, PNG, BMP, or WEBP image."}), 400

    # Optional GPS coordinates from form data
    lat      = float(request.form.get("lat",     12.8230))
    lon      = float(request.form.get("lon",     80.0444))
    pole     = request.form.get("poleId", "pole_unknown")
    depth_cm_raw = request.form.get("depthCm", None)
    depth_cm = float(depth_cm_raw) if depth_cm_raw is not None else None

    safe_name   = secure_filename(image.filename)
    upload_path = UPLOAD_DIR / f"{uuid.uuid4().hex}_{safe_name}"
    image.save(upload_path)

    # ── Brightness check (reject covered / pitch-black frames) ────────────────
    try:
        img_arr = np.array(Image.open(upload_path).convert("L"))  # grayscale
        mean_brightness = float(img_arr.mean())
    except Exception:
        mean_brightness = 255.0  # if we can't read it, let YOLO decide

    if mean_brightness < MIN_BRIGHTNESS:
        print(f"[PREDICT] Frame rejected — brightness {mean_brightness:.1f} < {MIN_BRIGHTNESS} (covered/dark camera)")
        return jsonify({
            "class_name": "No detection",
            "confidence": None,
            "severity": "LOW",
            "action": "Frame too dark — camera may be covered or obstructed.",
            "detections": [],
            "count": 0,
        })

    results = model(str(upload_path), conf=YOLO_CONF_THRESH)
    result  = results[0]

    _no_detection_response = jsonify({
        "class_name": "No detection",
        "confidence": None,
        "severity": "LOW",
        "action": "No pothole or waste object crossed the confidence threshold in this image.",
        "detections": [],
        "count": 0,
    })

    if result.boxes is None or len(result.boxes) == 0:
        return _no_detection_response

    top_index      = int(result.boxes.conf.argmax().item())
    top_class_id   = int(result.boxes.cls[top_index].item())
    top_confidence = float(result.boxes.conf[top_index].item())
    class_name     = result.names[top_class_id]
    severity       = build_severity(class_name, top_confidence)

    # ── Secondary confidence gate ─────────────────────────────────────────────
    # Even if YOLO found boxes, reject the frame if the best detection is still
    # below MIN_HAZARD_CONF (catches low-quality / empty-frame false positives).
    if top_confidence < MIN_HAZARD_CONF:
        print(f"[PREDICT] Suppressed: top conf {top_confidence:.3f} < MIN_HAZARD_CONF {MIN_HAZARD_CONF}")
        return _no_detection_response

    detections = [
        {
            "class_name": result.names[int(box.cls.item())],
            "confidence": round(float(box.conf.item()), 4),
        }
        for box in result.boxes
    ]

    # Build hazard object and broadcast via WebSocket
    hazard = {
        "id":         uuid.uuid4().hex[:8].upper(),
        "type":       class_name,
        "severity":   severity,
        "poleId":     pole,
        "lat":        lat,
        "lon":        lon,
        "depthCm":    round(depth_cm, 1) if depth_cm is not None else None,
        "confidence": round(top_confidence, 4),
        "timestamp":  __import__("datetime").datetime.utcnow().isoformat() + "Z",
        "imageData":  None,
    }
    _hazards.insert(0, hazard)
    socketio.emit("new_hazard", hazard)

    return jsonify({
        "class_name": class_name.title(),
        "confidence": round(top_confidence, 4),
        "severity":   severity,
        "action":     build_action(class_name, top_confidence),
        "detections": detections,
        "count":      len(detections),
        "hazard":     hazard,
    })


# ── Sensor-only endpoint (depth without image) ───────────────────────────────

@app.post("/api/sensor")
def sensor_reading():
    """Accept a raw depth reading from the Arduino Uno (via ESP32 or WiFi shield).

    Expected form fields:
        poleId  (str)   – pole identifier
        depthCm (float) – distance measured by HC-SR04
        lat     (float, optional)
        lon     (float, optional)
    """
    pole     = request.form.get("poleId", "pole_unknown")
    lat      = float(request.form.get("lat",     12.8230))
    lon      = float(request.form.get("lon",     80.0444))
    depth_cm_raw = request.form.get("depthCm", None)

    if depth_cm_raw is None:
        return jsonify({"error": "depthCm field is required."}), 400

    try:
        depth_cm = float(depth_cm_raw)
    except ValueError:
        return jsonify({"error": "depthCm must be a numeric value."}), 400

    reading = {
        "poleId":    pole,
        "depthCm":   round(depth_cm, 1),
        "lat":        lat,
        "lon":        lon,
        "timestamp": __import__("datetime").datetime.utcnow().isoformat() + "Z",
    }
    socketio.emit("sensor_update", reading)
    print(f"[SENSOR] {pole}  depth={depth_cm:.1f} cm")
    return jsonify({"status": "ok", "reading": reading})


# ── WebSocket events ──────────────────────────────────────────────────────────

@socketio.on("connect")
def on_connect():
    print("Client connected:", request.sid)


@socketio.on("disconnect")
def on_disconnect():
    print("Client disconnected:", request.sid)


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", debug=True, port=5000, allow_unsafe_werkzeug=True)
