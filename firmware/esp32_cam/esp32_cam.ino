// ============================================================
//  Smart Urban Infrastructure Monitor — ESP32-CAM Firmware
//  Hardware : AI Thinker ESP32-CAM (OV2640 camera module)
//  Role     : Receive depth from Arduino Uno via HW Serial,
//             capture a JPEG frame, and POST both to the
//             Flask backend  POST /api/predict  as multipart.
//
//  Board    : "AI Thinker ESP32-CAM" in Arduino IDE
//  Partition: Huge APP (3MB No OTA) — camera libs are large
//
//  Wiring (Uno ↔ ESP32-CAM):
//    Uno GND          -> ESP32 GND
//    Uno 5V           -> ESP32 5V  (or use common power rail)
//    Uno D1 (TX)      -> 1kΩ → ESP32 GPIO13 → 2kΩ → GND
//                        (voltage divider: 5V→3.3V for ESP32)
//
//  How it works:
//    1. On boot, camera is initialised and WiFi is joined.
//    2. A background read of SerialUno parses "DEPTH:XX.X\n"
//       lines sent by the Uno every 2 seconds.
//    3. When CAPTURE_INTERVAL ms have elapsed AND a fresh
//       depth reading is available, the ESP32 captures a
//       frame and POSTs multipart/form-data to BACKEND_URL:
//         - image   (JPEG file)
//         - poleId  (string, configured below)
//         - lat     (float, configured below)
//         - lon     (float, configured below)
//         - depthCm (float from Uno)
//    4. The backend YOLO model analyses the image, stores
//       the hazard, and broadcasts it over WebSocket.
//
// ── USER CONFIGURATION — change these values ─────────────
#define WIFI_SSID       "21fe"
#define WIFI_PASS       "12345678"

// IP of the machine running app.py (find with `ipconfig`)
#define BACKEND_URL     "http://10.196.157.78:5000/api/predict"

// Identity of this physical pole unit
#define POLE_ID         "pole_001"
#define POLE_LAT        12.8230f
#define POLE_LON        80.0444f

// Capture & upload every N milliseconds (minimum)
#define CAPTURE_INTERVAL_MS  10000UL

// Arduino Uno is connected to GPIO13 (RX) of the ESP32-CAM
#define UNO_SERIAL_RX   13
// ─────────────────────────────────────────────────────────

#include "esp_camera.h"
#include <WiFi.h>
#include <HTTPClient.h>

// ── AI Thinker camera pin map ─────────────────────────────
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27
#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5
#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

// ── Globals ───────────────────────────────────────────────
HardwareSerial SerialUno(1);          // UART1 remapped to GPIO13

volatile float  g_depthCm         = -1.0f;
volatile bool   g_newDepth         = false;
static   unsigned long g_lastCapture = 0;

// ── Forward declarations ──────────────────────────────────
bool   initCamera();
bool   connectWiFi();
void   readUnoSerial();
void   captureAndUpload(float depthCm);
String buildMultipartBody(const String& boundary, float depthCm,
                          const uint8_t* imgBuf, size_t imgLen,
                          String& imageChunkHeader, String& footer);

// ═════════════════════════════════════════════════════════
void setup() {
  Serial.begin(115200);
  Serial.println("\n[ESP32-CAM] Booting…");

  // UART1 RX=GPIO13, TX=not used (-1 = disabled)
  SerialUno.begin(9600, SERIAL_8N1, UNO_SERIAL_RX, -1);
  Serial.printf("[UART] Listening for Uno on GPIO%d\n", UNO_SERIAL_RX);

  if (!initCamera()) {
    Serial.println("[CAMERA] Init FAILED — halting");
    while (true) delay(1000);
  }
  Serial.println("[CAMERA] Init OK");

  if (!connectWiFi()) {
    Serial.println("[WIFI] Could not connect — halting");
    while (true) delay(1000);
  }
}

// ─────────────────────────────────────────────────────────
void loop() {
  // 1. Drain Uno serial buffer, update latest depth
  readUnoSerial();

  // 2. Capture every CAPTURE_INTERVAL_MS — Uno depth used if wired, else -1
  unsigned long now = millis();
  if (now - g_lastCapture >= CAPTURE_INTERVAL_MS) {
    float depth   = g_depthCm;   // -1.0 if Uno not connected
    g_newDepth    = false;
    g_lastCapture = now;
    Serial.printf("[CAM] Capturing  depth=%.1f cm\n", depth);
    captureAndUpload(depth);
  }

  delay(50);
}

// ═════════════════════════════════════════════════════════
//  Camera initialisation
// ═════════════════════════════════════════════════════════
bool initCamera() {
  camera_config_t cfg;
  cfg.ledc_channel  = LEDC_CHANNEL_0;
  cfg.ledc_timer    = LEDC_TIMER_0;
  cfg.pin_d0        = Y2_GPIO_NUM;
  cfg.pin_d1        = Y3_GPIO_NUM;
  cfg.pin_d2        = Y4_GPIO_NUM;
  cfg.pin_d3        = Y5_GPIO_NUM;
  cfg.pin_d4        = Y6_GPIO_NUM;
  cfg.pin_d5        = Y7_GPIO_NUM;
  cfg.pin_d6        = Y8_GPIO_NUM;
  cfg.pin_d7        = Y9_GPIO_NUM;
  cfg.pin_xclk      = XCLK_GPIO_NUM;
  cfg.pin_pclk      = PCLK_GPIO_NUM;
  cfg.pin_vsync     = VSYNC_GPIO_NUM;
  cfg.pin_href      = HREF_GPIO_NUM;
  cfg.pin_sscb_sda  = SIOD_GPIO_NUM;
  cfg.pin_sscb_scl  = SIOC_GPIO_NUM;
  cfg.pin_pwdn      = PWDN_GPIO_NUM;
  cfg.pin_reset     = RESET_GPIO_NUM;
  cfg.xclk_freq_hz  = 20000000;
  cfg.pixel_format  = PIXFORMAT_JPEG;

  // If PSRAM is available use larger frames (better YOLO input)
  if (psramFound()) {
    cfg.frame_size   = FRAMESIZE_VGA;   // 640×480
    cfg.jpeg_quality = 10;              // 0-63, lower = better
    cfg.fb_count     = 2;
    Serial.println("[CAMERA] PSRAM found — VGA mode");
  } else {
    cfg.frame_size   = FRAMESIZE_CIF;   // 400×296 (fits in 512 KB)
    cfg.jpeg_quality = 12;
    cfg.fb_count     = 1;
    Serial.println("[CAMERA] No PSRAM — CIF mode");
  }

  esp_err_t err = esp_camera_init(&cfg);
  return (err == ESP_OK);
}

// ═════════════════════════════════════════════════════════
//  WiFi
// ═════════════════════════════════════════════════════════
bool connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("[WIFI] Connecting");

  uint8_t attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WIFI] Connected  IP: %s\n",
                  WiFi.localIP().toString().c_str());
    return true;
  }
  Serial.println("\n[WIFI] FAILED");
  return false;
}

// ═════════════════════════════════════════════════════════
//  Parse incoming lines from Uno
// ═════════════════════════════════════════════════════════
void readUnoSerial() {
  while (SerialUno.available()) {
    String line = SerialUno.readStringUntil('\n');
    line.trim();

    if (line.startsWith("DEPTH:")) {
      String valStr = line.substring(6);
      float val     = valStr.toFloat();

      // -1 means no echo; still store but don't flag as new
      if (val > 0.0f) {
        g_depthCm  = val;
        g_newDepth = true;
        Serial.printf("[UNO] Depth = %.1f cm\n", val);
      } else {
        Serial.println("[UNO] No echo / out of range");
      }
    } else if (line.startsWith("READY:")) {
      Serial.println("[UNO] Uno ready: " + line.substring(6));
    }
  }
}

// ═════════════════════════════════════════════════════════
//  Capture one JPEG frame and POST to backend
// ═════════════════════════════════════════════════════════
void captureAndUpload(float depthCm) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[UPLOAD] WiFi lost — skipping");
    connectWiFi();  // attempt reconnect for next cycle
    return;
  }

  // ── Capture frame ───────────────────────────────────────
  camera_fb_t* fb = esp_camera_fb_get();
  if (!fb) {
    Serial.println("[CAMERA] Capture failed");
    return;
  }
  Serial.printf("[CAMERA] Captured %zu bytes  depth=%.1f cm\n",
                fb->len, depthCm);

  // ── Build multipart/form-data payload ──────────────────
  const String boundary = "XYZSmartUrban2024";
  const String CRLF     = "\r\n";

  // Text fields
  String textParts = "";
  auto addField = [&](const char* name, const String& value) {
    textParts += "--" + boundary + CRLF;
    textParts += "Content-Disposition: form-data; name=\"";
    textParts += name;
    textParts += "\"" + CRLF + CRLF;
    textParts += value + CRLF;
  };

  addField("poleId",  String(POLE_ID));
  addField("lat",     String(POLE_LAT,  4));
  addField("lon",     String(POLE_LON,  4));
  addField("depthCm", String(depthCm,   1));

  // Image header
  String imgHeader = "--" + boundary + CRLF;
  imgHeader += "Content-Disposition: form-data; name=\"image\"; filename=\"capture.jpg\"" + CRLF;
  imgHeader += "Content-Type: image/jpeg" + CRLF + CRLF;

  // Closing boundary
  String footer = CRLF + "--" + boundary + "--" + CRLF;

  // Calculate total payload length
  size_t totalLen = textParts.length()
                  + imgHeader.length()
                  + fb->len
                  + footer.length();

  // Allocate contiguous buffer
  uint8_t* payload = (uint8_t*)malloc(totalLen);
  if (!payload) {
    Serial.println("[UPLOAD] malloc failed — not enough RAM");
    esp_camera_fb_return(fb);
    return;
  }

  size_t pos = 0;
  memcpy(payload + pos, textParts.c_str(),  textParts.length());  pos += textParts.length();
  memcpy(payload + pos, imgHeader.c_str(),  imgHeader.length());  pos += imgHeader.length();
  memcpy(payload + pos, fb->buf,            fb->len);             pos += fb->len;
  memcpy(payload + pos, footer.c_str(),     footer.length());     pos += footer.length();

  esp_camera_fb_return(fb);  // Return frame buffer ASAP

  // ── HTTP POST ────────────────────────────────────────────
  HTTPClient http;
  http.begin(BACKEND_URL);
  http.setTimeout(15000);  // 15 s for YOLO inference
  http.addHeader("Content-Type",
                 "multipart/form-data; boundary=" + boundary);

  Serial.printf("[UPLOAD] POST → %s  (%zu bytes)\n", BACKEND_URL, totalLen);
  int code = http.POST(payload, (int)totalLen);
  free(payload);

  if (code == 200) {
    String resp = http.getString();
    Serial.println("[UPLOAD] ✓ 200 OK");
    Serial.println(resp);
  } else if (code > 0) {
    Serial.printf("[UPLOAD] HTTP %d\n", code);
    Serial.println(http.getString());
  } else {
    Serial.printf("[UPLOAD] Error: %s\n",
                  http.errorToString(code).c_str());
  }

  http.end();
}
