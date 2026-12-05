#include <stdio.h>
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "driver/ledc.h"
#include "esp_log.h"
#include "servo_pins.h"

static const char *TAG = "dual_servo";

#define SERVO_LEDC_TIMER   LEDC_TIMER_0
#define SERVO_LEDC_MODE    LEDC_LOW_SPEED_MODE
#define SERVO_PAN_CHANNEL  LEDC_CHANNEL_0
#define SERVO_TILT_CHANNEL LEDC_CHANNEL_1

static uint32_t angle_to_duty(uint32_t angle_deg) {
    if (angle_deg > SERVO_MAX_DEGREE) angle_deg = SERVO_MAX_DEGREE;
    uint32_t pulse_us = SERVO_MIN_PULSE_US +
        ((SERVO_MAX_PULSE_US - SERVO_MIN_PULSE_US) * angle_deg) / SERVO_MAX_DEGREE;
    // 14-bit resolution (16384 ticks) over 20,000 us period (50 Hz)
    return (pulse_us * 16384) / 20000;
}

static void init_servo_pwm(void) {
    ledc_timer_config_t timer_cfg = {};
    timer_cfg.speed_mode = SERVO_LEDC_MODE;
    timer_cfg.duty_resolution = LEDC_TIMER_14_BIT;
    timer_cfg.timer_num = SERVO_LEDC_TIMER;
    timer_cfg.freq_hz = 50;
    timer_cfg.clk_cfg = LEDC_AUTO_CLK;
    ESP_ERROR_CHECK(ledc_timer_config(&timer_cfg));

    ledc_channel_config_t pan_cfg = {};
    pan_cfg.gpio_num = SERVO_PAN_GPIO;
    pan_cfg.speed_mode = SERVO_LEDC_MODE;
    pan_cfg.channel = SERVO_PAN_CHANNEL;
    pan_cfg.timer_sel = SERVO_LEDC_TIMER;
    pan_cfg.duty = angle_to_duty(90);
    ESP_ERROR_CHECK(ledc_channel_config(&pan_cfg));

    ledc_channel_config_t tilt_cfg = {};
    tilt_cfg.gpio_num = SERVO_TILT_GPIO;
    tilt_cfg.speed_mode = SERVO_LEDC_MODE;
    tilt_cfg.channel = SERVO_TILT_CHANNEL;
    tilt_cfg.timer_sel = SERVO_LEDC_TIMER;
    tilt_cfg.duty = angle_to_duty(45);
    ESP_ERROR_CHECK(ledc_channel_config(&tilt_cfg));
}

static void set_servo_angle(ledc_channel_t channel, uint32_t angle_deg) {
    ESP_ERROR_CHECK(ledc_set_duty(SERVO_LEDC_MODE, channel, angle_to_duty(angle_deg)));
    ESP_ERROR_CHECK(ledc_update_duty(SERVO_LEDC_MODE, channel));
}

extern "C" void app_main(void) {
    init_servo_pwm();
    ESP_LOGI(TAG, "Dual SG90 ready on GPIO %d & %d", SERVO_PAN_GPIO, SERVO_TILT_GPIO);

    while (true) {
        set_servo_angle(SERVO_PAN_CHANNEL, 45);
        set_servo_angle(SERVO_TILT_CHANNEL, 90);
        vTaskDelay(pdMS_TO_TICKS(1500));

        set_servo_angle(SERVO_PAN_CHANNEL, 135);
        set_servo_angle(SERVO_TILT_CHANNEL, 30);
        vTaskDelay(pdMS_TO_TICKS(1500));
    }
}
