#pragma once

#include "driver/gpio.h"

// Placeholder pin mapping — replace with final board pinout if needed
#define SERVO_PAN_GPIO  GPIO_NUM_18
#define SERVO_TILT_GPIO GPIO_NUM_19

#define SERVO_MIN_PULSE_US 500
#define SERVO_MAX_PULSE_US 2500
#define SERVO_MAX_DEGREE   180
