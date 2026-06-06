// ============================================================
//  Smart Urban Infrastructure Monitor — Arduino Uno Firmware
//  Hardware : Arduino Uno R3 + HC-SR04 Ultrasonic Sensor
//  Role     : Measure pothole / road-surface depth and relay
//             the reading to the ESP32-CAM module via Serial.
//
//  Wiring:
//    HC-SR04  VCC  -> 5V
//    HC-SR04  GND  -> GND
//    HC-SR04  TRIG -> D9
//    HC-SR04  ECHO -> D10
//    Buzzer   +    -> D7  (active buzzer, or via NPN transistor)
//    Buzzer   -    -> GND
//    LED      +    -> D13 (built-in)
//    ESP32 RX(13)  -> Uno D1 (TX) via 5V-to-3.3V voltage divider!
//       Use a 1kΩ + 2kΩ divider on the TX line to protect ESP32.
//
//  Serial protocol (sent every SEND_INTERVAL ms):
//    "DEPTH:<value>\n"     value = distance in cm (float, 1 dp)
//    "DEPTH:-1\n"          when no valid echo is received
// ============================================================

#define TRIG_PIN   9
#define ECHO_PIN   10
#define BUZZER_PIN 7
#define LED_PIN    13

// If a surface is detected CLOSER than this threshold (cm),
// assume it is a pothole / waste pile and alert immediately.
const float ALERT_THRESHOLD_CM = 20.0f;

// How often to take a reading and send it (milliseconds)
const unsigned long SEND_INTERVAL = 2000UL;

// Maximum ultrasonic range to consider valid (HC-SR04 ≈ 400 cm)
const float MAX_VALID_CM = 380.0f;

// Speed of sound at ~25°C in cm/µs
const float SOUND_CM_PER_US = 0.0343f;

// ── Setup ──────────────────────────────────────────────────
void setup() {
  Serial.begin(9600);

  pinMode(TRIG_PIN,   OUTPUT);
  pinMode(ECHO_PIN,   INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN,    OUTPUT);

  // Startup blink to confirm power-on
  for (uint8_t i = 0; i < 3; i++) {
    digitalWrite(LED_PIN, HIGH);
    delay(100);
    digitalWrite(LED_PIN, LOW);
    delay(100);
  }

  Serial.println("READY:UNO_HC-SR04");
}

// ── Main loop ──────────────────────────────────────────────
static unsigned long lastSend = 0;

void loop() {
  unsigned long now = millis();

  if (now - lastSend >= SEND_INTERVAL) {
    lastSend = now;

    float distCm = measureDistance();

    // Transmit reading to ESP32
    Serial.print("DEPTH:");
    if (distCm > 0.0f) {
      Serial.println(distCm, 1);   // e.g. "DEPTH:14.3\n"
    } else {
      Serial.println("-1");         // No valid echo
    }

    // Alert if object is within threshold
    if (distCm > 0.0f && distCm < ALERT_THRESHOLD_CM) {
      alertBuzzer();
    }
  }
}

// ── Measure distance via HC-SR04 ──────────────────────────
float measureDistance() {
  // Ensure trigger is low
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);

  // Send 10 µs pulse
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  // Wait for echo (timeout = 30 ms → ~515 cm max, well above sensor limit)
  long duration = pulseIn(ECHO_PIN, HIGH, 30000UL);

  if (duration == 0) return -1.0f;  // No echo received

  float cm = (duration * SOUND_CM_PER_US) / 2.0f;

  if (cm > MAX_VALID_CM) return -1.0f;  // Out of range

  return cm;
}

// ── Buzzer alert (short double-beep) ──────────────────────
void alertBuzzer() {
  for (uint8_t i = 0; i < 2; i++) {
    digitalWrite(LED_PIN,    HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
    delay(150);
    digitalWrite(LED_PIN,    LOW);
    digitalWrite(BUZZER_PIN, LOW);
    delay(100);
  }
}
