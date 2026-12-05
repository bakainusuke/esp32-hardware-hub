#include <WiFi.h>
#include <esp_now.h>
#include <Matter.h>
#include "driver/touch_sens.h"
#include "SmartPacket.h"
#if __has_include("wifipass.h")
#include "wifipass.h"
#else
#include "wifipass.example.h"
#endif

// --- CẤU HÌNH RELAY TRÊN S3 ---
#define RELAY_WHITE 9
#define RELAY_WARM  11

#define RELAY_ON   LOW
#define RELAY_OFF  HIGH

// --- CẤU HÌNH CÔNG TẮC CẢM ỨNG (GPIO 4 = TOUCH4) ---
#define TOUCH_CHAN_ID     4
#define TOUCH_THRESH_ON   4800
#define TOUCH_THRESH_OFF  3500
#define TOUCH_HOLD_TICKS  4     // Cần vượt ngưỡng 4 vòng loop liên tiếp (~40ms)
#define TOUCH_COOLDOWN_MS 350   // Khoảng nghỉ tối thiểu giữa 2 lần bật/tắt

touch_sensor_handle_t  touchSens  = NULL;
touch_channel_handle_t touchChan4 = NULL;
esp_err_t touchInitErr = ESP_OK;

bool touchIsPressed = false;
uint8_t touchHighCount = 0;
unsigned long touchReadyTime = 0;
unsigned long lastTouchToggleTime = 0;

uint8_t targetOldEspMac[] = {0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF}; // Thay bằng MAC ESP32 Classic của bạn

// --- KHAI BÁO ENDPOINTS MATTER ---
MatterOnOffLight matterS3White;
MatterOnOffLight matterS3Warm;
MatterOnOffLight matterOldServo;
MatterTemperatureSensor matterTemp;
MatterHumiditySensor matterHum;

// Nút Double & Long: Công tắc giữ trạng thái (Toggle)
MatterOnOffPlugin matterBtnDouble;
MatterOnOffPlugin matterBtnLong;

bool matterReady    = false;
bool stateWhite     = false;
bool stateWarm      = false;
bool stateBtnDouble = false;
bool stateBtnLong   = false;

bool currentServoPhysicalState = false;

volatile bool hasNewServoUpdate = false;
volatile bool incomingServoState = false;

volatile bool hasNewSensorUpdate = false;
volatile float incomingTemp = 25.0;
volatile float incomingHum = 60.0;

volatile bool hasNewButtonEvent = false;
volatile uint8_t incomingButtonAction = 0;

float lastReportedTemp = -100.0;
float lastReportedHum = -100.0;
unsigned long lastSensorReportTime = 0;

void initTouchSensor() {
  touch_sensor_sample_config_t sample_cfg[TOUCH_SAMPLE_CFG_NUM] = {
    TOUCH_SENSOR_V2_DEFAULT_SAMPLE_CONFIG(500, TOUCH_VOLT_LIM_L_0V5, TOUCH_VOLT_LIM_H_2V7)
  };
  touch_sensor_config_t sens_cfg = TOUCH_SENSOR_DEFAULT_BASIC_CONFIG(TOUCH_SAMPLE_CFG_NUM, sample_cfg);
  touchInitErr = touch_sensor_new_controller(&sens_cfg, &touchSens);
  if (touchInitErr != ESP_OK) return;

  touch_channel_config_t chan_cfg = {};
  chan_cfg.active_thresh[0] = 200;
  chan_cfg.charge_speed = TOUCH_CHARGE_SPEED_7;
  chan_cfg.init_charge_volt = (touch_init_charge_volt_t)0;
  touchInitErr = touch_sensor_new_channel(touchSens, TOUCH_CHAN_ID, &chan_cfg, &touchChan4);
  if (touchInitErr != ESP_OK) return;

  touch_sensor_filter_config_t filter_cfg = TOUCH_SENSOR_DEFAULT_FILTER_CONFIG();
  touchInitErr = touch_sensor_config_filter(touchSens, &filter_cfg);
  if (touchInitErr != ESP_OK) return;

  touchInitErr = touch_sensor_enable(touchSens);
  if (touchInitErr != ESP_OK) return;

  touchInitErr = touch_sensor_start_continuous_scanning(touchSens);
}

void sendEspNow(uint8_t cmd, bool servoState) {
  SmartPacket pkt;
  memset(&pkt, 0, sizeof(pkt));
  pkt.senderID = ID_ESP32_S3;
  pkt.cmdType = cmd;
  pkt.servoState = servoState;
  pkt.temp = 0.0f;
  pkt.hum = 0.0f;
  pkt.relayWhite = false;
  pkt.relayWarm = false;
  pkt.btnAction = 0;

  esp_now_send(targetOldEspMac, (uint8_t *)&pkt, sizeof(pkt));
}

bool onS3WhiteChange(bool state) {
  stateWhite = state;
  digitalWrite(RELAY_WHITE, state ? RELAY_ON : RELAY_OFF);
  Serial.printf("[APP] Đèn White: %s\n", state ? "BẬT" : "TẮT");
  return true;
}

bool onS3WarmChange(bool state) {
  stateWarm = state;
  digitalWrite(RELAY_WARM, state ? RELAY_ON : RELAY_OFF);
  Serial.printf("[APP] Đèn Warm: %s\n", state ? "BẬT" : "TẮT");
  return true;
}

void toggleBothLightsFromTouch() {
  bool targetState = !(stateWhite || stateWarm);

  stateWhite = targetState;
  stateWarm  = targetState;

  digitalWrite(RELAY_WHITE, targetState ? RELAY_ON : RELAY_OFF);
  digitalWrite(RELAY_WARM,  targetState ? RELAY_ON : RELAY_OFF);

  if (matterReady) {
    matterS3White.setOnOff(targetState);
    matterS3Warm.setOnOff(targetState);
  }

  Serial.printf("-> [TOUCH G4] Chuyển cả 2 đèn sang: %s\n", targetState ? "BẬT" : "TẮT");
}

void handleTouchSwitch() {
  if (touchInitErr != ESP_OK || touchChan4 == NULL) return;

  unsigned long now = millis();
  if (now < touchReadyTime) return;

  uint32_t smooth[TOUCH_SAMPLE_CFG_NUM] = {0};
  uint32_t bench[TOUCH_SAMPLE_CFG_NUM]  = {0};
  if (touch_channel_read_data(touchChan4, TOUCH_CHAN_DATA_TYPE_SMOOTH, smooth) != ESP_OK) return;
  if (touch_channel_read_data(touchChan4, TOUCH_CHAN_DATA_TYPE_BENCHMARK, bench) != ESP_OK) return;

  int32_t delta = (int32_t)smooth[0] - (int32_t)bench[0];

  if (!touchIsPressed) {
    if (delta >= TOUCH_THRESH_ON) {
      if (touchHighCount < 255) touchHighCount++;
      if (touchHighCount >= TOUCH_HOLD_TICKS && (now - lastTouchToggleTime >= TOUCH_COOLDOWN_MS)) {
        touchIsPressed = true;
        lastTouchToggleTime = now;
        toggleBothLightsFromTouch();
      }
    } else {
      touchHighCount = 0;
    }
  } else {
    if (delta <= TOUCH_THRESH_OFF) {
      touchIsPressed = false;
      touchHighCount = 0;
    }
  }
}

// Điều khiển từ Apple Home -> Gửi sang ESP cũ
bool onOldServoChange(bool state) {
  if (state != currentServoPhysicalState) {
    currentServoPhysicalState = state;
    sendEspNow(CMD_SERVO_TOGGLE, state);
  }
  return true;
}

// Cập nhật biến trạng thái khi bấm trên App
bool onBtnDoubleAppChange(bool state) {
  stateBtnDouble = state;
  Serial.printf("[APP] Nút Double đổi trạng thái: %s\n", state ? "BẬT" : "TẮT");
  return true;
}

bool onBtnLongAppChange(bool state) {
  stateBtnLong = state;
  Serial.printf("[APP] Nút Long đổi trạng thái: %s\n", state ? "BẬT" : "TẮT");
  return true;
}

void OnDataRecv(const esp_now_recv_info *info, const uint8_t *incomingData, int len) {
  if (len == sizeof(SmartPacket)) {
    SmartPacket *pkt = (SmartPacket *)incomingData;

    if (pkt->senderID == ID_ESP32_CLASSIC) {
      if (pkt->cmdType == CMD_SERVO_TOGGLE) {
        incomingServoState = pkt->servoState;
        hasNewServoUpdate = true;
      } 
      else if (pkt->cmdType == CMD_SENSOR_DATA) {
        incomingTemp = pkt->temp;
        incomingHum = pkt->hum;
        hasNewSensorUpdate = true;
      }
      else if (pkt->cmdType == CMD_IR_BUTTON) {
        incomingButtonAction = pkt->btnAction;
        hasNewButtonEvent = true;
      }
    }
  }
}

void setup() {
  Serial.begin(115200);

  digitalWrite(RELAY_WHITE, RELAY_OFF);
  digitalWrite(RELAY_WARM, RELAY_OFF);
  pinMode(RELAY_WHITE, OUTPUT);
  pinMode(RELAY_WARM, OUTPUT);

  // Khởi chạy cảm ứng sớm để vẫn bật/tắt đèn bằng tay được khi chưa có Wi-Fi
  initTouchSensor();
  touchReadyTime = millis() + 1000;

  WiFi.mode(WIFI_AP_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  WiFi.setSleep(false); 
  
  while (WiFi.status() != WL_CONNECTED) {
    handleTouchSwitch();
    delay(10);
  }

  // 1. Khởi tạo Đèn & Servo (giữ đúng trạng thái nếu vừa bật bằng tay lúc chờ Wi-Fi)
  matterS3White.begin(stateWhite);
  matterS3White.onChange(onS3WhiteChange);

  matterS3Warm.begin(stateWarm);
  matterS3Warm.onChange(onS3WarmChange);

  matterOldServo.begin(false);
  matterOldServo.onChange(onOldServoChange);

  // 2. Khởi tạo Cảm biến môi trường
  matterTemp.begin(25.00);
  matterHum.begin(60.00);

  // 3. Khởi tạo Nút Double & Long (Toggle Plug)
  matterBtnDouble.begin(false);
  matterBtnDouble.onChange(onBtnDoubleAppChange);

  matterBtnLong.begin(false);
  matterBtnLong.onChange(onBtnLongAppChange);

  // 4. Khởi chạy Matter
  Matter.begin();
  matterReady = true;

  if (esp_now_init() != ESP_OK) return;
  esp_now_register_recv_cb(OnDataRecv);

  esp_now_peer_info_t peerInfo = {};
  memcpy(peerInfo.peer_addr, targetOldEspMac, 6);
  peerInfo.channel = WiFi.channel();
  peerInfo.encrypt = false;
  esp_now_add_peer(&peerInfo);
}

void loop() {
  // 0. Xử lý công tắc cảm ứng vật lý (GPIO 4)
  handleTouchSwitch();

  // 1. Xử lý sự kiện cử chỉ IR
  if (hasNewButtonEvent) {
    uint8_t action = incomingButtonAction;
    hasNewButtonEvent = false;

    if (action == BTN_EVENT_SINGLE) {
      currentServoPhysicalState = !currentServoPhysicalState;
      sendEspNow(CMD_SERVO_TOGGLE, currentServoPhysicalState);
      matterOldServo.setOnOff(currentServoPhysicalState);
      Serial.printf("-> [SERVO TOGGLE] Vẫy 1 Lần -> Đổi trạng thái: %s\n", 
                    currentServoPhysicalState ? "BẬT" : "TẮT");
    } 
    else if (action == BTN_EVENT_DOUBLE) {
      stateBtnDouble = !stateBtnDouble;
      matterBtnDouble.setOnOff(stateBtnDouble);
      Serial.printf("-> [TOGGLE] Nút Vẫy 2 Lần -> %s\n", stateBtnDouble ? "BẬT" : "TẮT");
    } 
    else if (action == BTN_EVENT_LONG) {
      stateBtnLong = !stateBtnLong;
      matterBtnLong.setOnOff(stateBtnLong);
      Serial.printf("-> [TOGGLE] Nút Nhấn Giữ -> %s\n", stateBtnLong ? "BẬT" : "TẮT");
    }
  }

  // 2. Đồng bộ Servo (khi ESP cũ chủ động báo ngược lại)
  if (hasNewServoUpdate) {
    hasNewServoUpdate = false;
    currentServoPhysicalState = incomingServoState;
    matterOldServo.setOnOff(incomingServoState);
  }

  // 3. Báo cáo môi trường
  if (hasNewSensorUpdate) {
    hasNewSensorUpdate = false;
    unsigned long now = millis();
    bool tempChanged = abs(incomingTemp - lastReportedTemp) >= 0.5f;
    bool humChanged  = abs(incomingHum - lastReportedHum) >= 2.0f;
    bool timeout     = (now - lastSensorReportTime) >= 30000;

    if (tempChanged || humChanged || timeout) {
      lastReportedTemp = incomingTemp;
      lastReportedHum = incomingHum;
      lastSensorReportTime = now;

      matterTemp.setTemperature(incomingTemp);
      matterHum.setHumidity(incomingHum);
    }
  }

  delay(10);
}