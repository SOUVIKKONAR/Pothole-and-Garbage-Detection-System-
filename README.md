# Real-Time Road Pothole & Waste Detection System

An end-to-end, IoT-enabled intelligent urban monitoring system designed to detect road potholes and waste objects in real time. The system integrates hardware edge devices (ESP32-CAM + Arduino Uno with ultrasonic sensors), a custom-trained YOLOv8 computer vision model, a Flask WebSockets backend, and an interactive React-based geospatial monitoring dashboard.

---

## 🌟 Key Features

* **Dual-Class Object Detection**: Custom YOLOv8 model trained to detect road **potholes** and **waste/garbage**.
* **IoT Edge Integration**: ESP32-CAM captures images, and Arduino Uno with HC-SR04 measures pothole depth.
* **Geospatial Dashboard**: Interactive Leaflet-based map visualizing detections, severity levels, and precise locations in real time.
* **Real-time Event Streaming**: Powered by Flask-SocketIO to push detection warnings instantly to the frontend.
* **Intelligent Action Pipelines**: Automatically tags hazard severity (LOW, MEDIUM, HIGH) and recommends action tasks based on detection confidence and severity.
* **Robust Input Validation**: Filters out dark, obscured, or low-confidence frames (e.g. night-time, covered lens) directly at the server level.

---

## 🛠️ System Architecture

```
                       ┌────────────────────────┐
                       │   HC-SR04 Ultrasonic   │
                       └───────────┬────────────┘
                                   │ (Echo Pulse)
                                   ▼
                       ┌────────────────────────┐
                       │      Arduino Uno       │
                       └───────────┬────────────┘
                                   │ (9600 Baud Serial: DEPTH:XX.X)
                                   ▼
                       ┌────────────────────────┐
                       │       ESP32-CAM        │◄─── (OV2640 Image Capture)
                       └───────────┬────────────┘
                                   │ (Wi-Fi: HTTP POST Multipart)
                                   ▼
                       ┌────────────────────────┐
                       │     Flask Backend      │◄─── (YOLOv8 Image Inference)
                       └───────────┬────────────┘
                                   │ (WebSocket Event Broadcast)
                                   ▼
                       ┌────────────────────────┐
                       │    React Dashboard     │◄─── (Real-time Geospatial Map)
                       └────────────────────────┘
```

---

## 📁 Repository Structure

```
Implementation/
├── app.py                      # Flask + SocketIO Application server
├── merge_datasets.py           # Custom script to compile & map dataset directories
├── train.py                    # YOLOv8 Custom Training Loop with real-time stats
├── evaluate.py                 # Validation and metrics evaluator
├── firmware/                   # Microcontroller & hardware source code
│   ├── README.md               # Hardware wiring and flashing instructions
│   ├── esp32_cam/              # ESP32 Wi-Fi & Camera firmware
│   └── arduino_uno_ultrasonic/ # Arduino HC-SR04 Sensor firmware
├── frontend/                   # React, Leaflet, and Socket.io web dashboard
│   ├── src/                    # UI code and mapping components
│   ├── package.json            # Node configuration & dependencies
│   └── vite.config.js          # Vite configuration
├── uploads/                    # Stores uploaded images from edge devices (Ignored in Git)
├── runs/                       # Output metrics and YOLO model weights (Ignored in Git)
└── dataset_final/              # Consolidated training dataset (Ignored in Git)
```

---

## 🚀 Getting Started

### 1. Backend Server Setup
Ensure Python 3.10+ is installed.

```bash
# Set up a virtual environment (optional but recommended)
python -m venv venv
venv\Scripts\activate      # On Windows
source venv/bin/activate   # On Linux/macOS

# Install dependencies
pip install flask flask-socketio flask-cors ultralytics numpy pillow werkzeug
```

Start the backend application:
```bash
python app.py
```
> The API server runs on `http://localhost:5000`. It will check for trained weights at [runs/detect/pothole_waste_v1/weights/best.pt](file:///d:/CLG%20Material/MINOR%20PROJECT/Implementation/runs/detect/pothole_waste_v1/weights/best.pt) on launch.

---

### 2. Frontend Dashboard Setup
Make sure Node.js (v18+) is installed.

```bash
cd frontend

# Install Node modules
npm install

# Run the local development server
npm run dev
```
> The frontend application runs on `http://localhost:5173`. It establishes a WebSockets connection to the backend to display real-time geospatial markers on the Leaflet map.

---

### 3. Model Training & Dataset Compilation
If you are modifying the dataset or retraining the model:

1. **Merge Datasets**: Organize raw images and run [merge_datasets.py](file:///d:/CLG%20Material/MINOR%20PROJECT/Implementation/merge_datasets.py) to compile classes into `dataset_final`.
   ```bash
   python merge_datasets.py
   ```
2. **Train Model**: Run [train.py](file:///d:/CLG%20Material/MINOR%20PROJECT/Implementation/train.py) to start model fine-tuning on YOLOv8. It automatically utilizes a PyTorch CUDA-enabled GPU if available.
   ```bash
   python train.py
   ```
3. **Evaluate Performance**: To validate performance against your test split, run [evaluate.py](file:///d:/CLG%20Material/MINOR%20PROJECT/Implementation/evaluate.py).
   ```bash
   python evaluate.py
   ```

---

## 🔌 API Endpoint Documentation

### `POST /api/predict`
Accepts multipart image data alongside telemetry properties. Runs YOLOv8 inference, calculates grey brightness, gates noise, and fires a SocketIO event.

* **Payload Format**: `multipart/form-data`
  * `image` (File, required)
  * `poleId` (String, optional)
  * `lat` (Float, optional, default: `12.8230`)
  * `lon` (Float, optional, default: `80.0444`)
  * `depthCm` (Float, optional)

### `POST /api/sensor`
Used for sensor-only updates (ultrasonic measurements) when images are not captured.

* **Payload Format**: `application/x-www-form-urlencoded`
  * `depthCm` (Float, required)
  * `poleId` (String, optional)
  * `lat` (Float, optional)
  * `lon` (Float, optional)

### `GET /api/hazards`
Retrieves a JSON list of all active detections stored in memory.

### `POST /api/hazards/<id>/resolve`
Clears a flagged hazard from the registry and broadcasts the clearance to all map dashboards.

---

## 📡 WebSockets Broadcast Events
Connected clients receive real-time updates through SocketIO:
* `new_hazard`: Emitted when a pothole or waste object is detected.
* `sensor_update`: Emitted when raw depth updates are registered.
* `hazard_resolved`: Emitted when a hazard is marked as resolved.

---

## 🔌 Hardware Setup & Wiring

Complete details on how to set up the Arduino Uno, wire the HC-SR04 ultrasonic sensor, interface serial communication, and configure the ESP32-CAM sketch can be found in the [firmware/README.md](file:///d:/CLG%20Material/MINOR%20PROJECT/Implementation/firmware/README.md) file.
