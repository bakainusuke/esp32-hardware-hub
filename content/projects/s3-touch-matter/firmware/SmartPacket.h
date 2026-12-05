#ifndef SMART_PACKET_H
#define SMART_PACKET_H

#include <Arduino.h>

// Device node identifiers
#define ID_ESP32_CLASSIC 1
#define ID_ESP32_S3      2

// ESP-NOW command types
#define CMD_SERVO_TOGGLE 1  // Servo control command from S3 -> ESP32 Classic
#define CMD_SENSOR_DATA  2  // SHT41 telemetry from ESP32 Classic -> S3
#define CMD_IR_BUTTON    3  // Virtual IR gesture event from ESP32 Classic -> S3

// IR gesture codes
#define BTN_EVENT_SINGLE 1  // Single hand wave
#define BTN_EVENT_DOUBLE 2  // Double hand wave
#define BTN_EVENT_LONG   3  // Hold hand in front of sensor (> 1 s)

// Lightweight telemetry & control packet
struct SmartPacket {
  uint8_t senderID;
  uint8_t cmdType;
  bool servoState;
  float temp;
  float hum;
  bool relayWhite;
  bool relayWarm;
  uint8_t btnAction;        // Virtual gesture event code
};

#endif
