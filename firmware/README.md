# Smart Urban Infrastructure — Hardware Firmware

This folder contains the embedded firmware for the two hardware
modules that are part of the Smart Urban Infrastructure
Monitoring System.

---

## Folder structure

```
firmware/
├── arduino_uno_ultrasonic/
│   └── arduino_uno_ultrasonic.ino   ← Flash to Arduino Uno
└── esp32_cam/
    └── esp32_cam.ino                ← Flash to ESP32 AI Thinker
```

---

## System architecture

```
HC-SR04
  │ depth pulse
  ▼
Arduino Uno ──── Serial (9600 baud) ──── ESP32-CAM (AI Thinker)
                 DEPTH:XX.X\n              │   │
                                           │   └── OV2640 camera
                                           │         (JPEG capture)
                                           │
                                     WiFi (HTTP POST)
                                           │
                                    Flask Backend :5000
                                    POST /api/predict
                                    (image + depth + poleId)
                                           │
                                     YOLO detection
                                           │
                                    WebSocket broadcast
                                           │
                                    React Dashboard
```

---

## 1 — Arduino Uno Firmware

**File:** `arduino_uno_ultrasonic/arduino_uno_ultrasonic.ino`

### Wiring

| HC-SR04 pin | Arduino Uno pin |
|-------------|----------------|
| VCC         | 5V             |
| GND         | GND            |
| TRIG        | D9             |
| ECHO        | D10            |

| Peripheral | Arduino Uno pin |
|------------|----------------|
| Buzzer (+) | D7             |
| Buzzer (-) | GND            |
| LED        | D13 (built-in) |

> **⚠️ Voltage divider required on TX line**
> The Uno outputs 5 V logic on D1 (TX). The ESP32 GPIO is
> 3.3 V tolerant. Protect the ESP32 with a simple divider:
>
> ```
> Uno D1 (TX) ──── 1kΩ ──┬──── ESP32 GPIO13
>                         │
>                        2kΩ
>                         │
>                        GND
> ```

### Configuration (in sketch)

| Constant              | Default | Meaning                              |
|-----------------------|---------|--------------------------------------|
| `ALERT_THRESHOLD_CM`  | 20.0    | Depth < this → buzzer alert (cm)     |
| `SEND_INTERVAL`       | 2000    | Measurement period (ms)              |

### Serial output format

```
READY:UNO_HC-SR04        (once on boot)
DEPTH:14.3               (every 2 s, valid reading)
DEPTH:-1                 (no echo / out of range)
```

---

## 2 — ESP32 AI Thinker Camera Firmware

**File:** `esp32_cam/esp32_cam.ino`

### Prerequisites — Arduino IDE

1. Install ESP32 board support:
   - `Preferences → Additional Boards Manager URLs`
   - Add: `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
   - `Tools → Board → Board Manager` → search **esp32** → install

2. Select board: **AI Thinker ESP32-CAM**

3. Partition scheme: **Huge APP (3MB No OTA / 1MB SPIFFS)**

4. Upload speed: **115200** (use a USB-UART adapter; the CAM has no USB)

5. To flash, hold **IO0** LOW (connect IO0 to GND) while pressing Reset,
   then upload. After upload, disconnect IO0 → GND and press Reset again.

### Wiring — Uno to ESP32-CAM

| Arduino Uno | ESP32-CAM |
|-------------|-----------|
| GND         | GND       |
| 5V          | 5V (Vin)  |
| D1 (TX) *via voltage divider* | GPIO13 |

### Required configuration (top of sketch)

```cpp
#define WIFI_SSID        "YOUR_WIFI_SSID"
#define WIFI_PASS        "YOUR_WIFI_PASSWORD"
#define BACKEND_URL      "http://192.168.1.100:5000/api/predict"
#define POLE_ID          "pole_001"
#define POLE_LAT         12.8230f
#define POLE_LON         80.0444f
#define CAPTURE_INTERVAL_MS  10000UL   // upload every 10 s minimum
```

> **Finding your PC's IP address:**
> Run `ipconfig` on Windows → look for **IPv4 Address** under your
> active adapter. Use that in `BACKEND_URL`. Your PC and ESP32 must
> be on the **same WiFi network**.

### What happens at runtime

1. ESP32 boots, initialises OV2640, joins WiFi.
2. Every ~2 s the Uno sends `DEPTH:XX.X`. The ESP32 stores the latest reading.
3. After `CAPTURE_INTERVAL_MS` has elapsed with a fresh reading, the ESP32:
   - Captures a JPEG frame.
   - POSTs `multipart/form-data` to `/api/predict` containing:
     - `image` — JPEG file
     - `poleId`, `lat`, `lon`
     - `depthCm` — from the Uno
4. The Flask backend runs YOLO, stores the hazard, and broadcasts via WebSocket.
5. The React dashboard receives the event in real time.

---

## 3 — Backend API changes (app.py)

### `POST /api/predict` (updated)

Added `depthCm` form field. The hazard object stored and broadcast will now
include the actual measured depth from the Uno.

| Form field | Type   | Required | Default |
|------------|--------|----------|---------|
| image      | file   | ✓        | —       |
| poleId     | string | ✗        | `pole_unknown` |
| lat        | float  | ✗        | 12.8230 |
| lon        | float  | ✗        | 80.0444 |
| depthCm    | float  | ✗        | null    |

### `POST /api/sensor` (new)

Lightweight endpoint for depth-only readings (no image / YOLO).
Useful for monitoring pipeline health between photo captures.

```json
POST /api/sensor
Content-Type: application/x-www-form-urlencoded

poleId=pole_001&depthCm=14.3&lat=12.8230&lon=80.0444
```

Response:
```json
{ "status": "ok", "reading": { "poleId": "pole_001", "depthCm": 14.3, ... } }
```

Also emits a `sensor_update` WebSocket event to all connected dashboards.

---

## Quick-start checklist

- [ ] Wire HC-SR04 to Uno (TRIG→D9, ECHO→D10)
- [ ] Wire Uno TX→GPIO13 (with 1kΩ/2kΩ divider)
- [ ] Flash `arduino_uno_ultrasonic.ino` → Uno
- [ ] Edit WiFi & backend IP in `esp32_cam.ino`
- [ ] Set your POLE_ID / POLE_LAT / POLE_LON
- [ ] Flash `esp32_cam.ino` → ESP32-CAM (hold IO0 LOW while flashing)
- [ ] Start backend: `python app.py`
- [ ] Open Serial Monitor (115200 baud) on ESP32 to verify uploads
