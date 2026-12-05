#ifndef SMART_PACKET_H
#define SMART_PACKET_H

#include <Arduino.h>

// ID định danh thiết bị
#define ID_ESP32_CLASSIC 1
#define ID_ESP32_S3      2

// Loại lệnh truyền tải qua ESP-NOW
#define CMD_SERVO_TOGGLE 1  // Điều khiển Servo từ S3 -> ESP32 Cũ
#define CMD_SENSOR_DATA  2  // Dữ liệu SHT41 từ ESP32 Cũ -> S3
#define CMD_IR_BUTTON    3  // Sự kiện nút ảo IR từ ESP32 Cũ -> S3

// Định nghĩa mã cử chỉ IR
#define BTN_EVENT_SINGLE 1  // Vẫy 1 lần
#define BTN_EVENT_DOUBLE 2  // Vẫy 2 lần liên tiếp
#define BTN_EVENT_LONG   3  // Giữ tay trước cảm biến > 1s

// Cấu trúc gói tin truyền thông
struct SmartPacket {
  uint8_t senderID;
  uint8_t cmdType;
  bool servoState;
  float temp;
  float hum;
  bool relayWhite;
  bool relayWarm;
  uint8_t btnAction;        // Chứa mã sự kiện nút ảo
};

#endif
