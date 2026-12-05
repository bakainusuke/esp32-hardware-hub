import type { PartDefinition, PinDefinition } from './types';

function makePinRow(
  xMm: number,
  yMm: number,
  zStartMm: number,
  pitchMm: number,
  entries: Array<[string, PinDefinition['kind'], string?]>
): Record<string, PinDefinition> {
  const pins: Record<string, PinDefinition> = {};
  entries.forEach(([name, kind, label], idx) => {
    pins[name] = {
      posMm: [xMm, yMm, Number((zStartMm + idx * pitchMm).toFixed(2))],
      normal: [0, 1, 0],
      kind,
      label: label ?? name,
    };
  });
  return pins;
}

export const PARTS_REGISTRY: Record<string, PartDefinition> = {
  'esp32-s3-devkit': {
    id: 'esp32-s3-devkit',
    name: 'ESP32-S3-DevKitC-1',
    category: 'mcu',
    dimensionsMm: [28, 13, 63],
    pins: {
      ...makePinRow(-11.43, 10.5, -24.13, 2.54, [
        ['3V3', 'power', '3.3V'],
        ['3V3_2', 'power', '3.3V'],
        ['RST', 'gpio', 'EN/RST'],
        ['GPIO4', 'touch', 'GPIO4 / TOUCH4'],
        ['GPIO5', 'touch', 'GPIO5 / TOUCH5'],
        ['GPIO6', 'touch', 'GPIO6 / TOUCH6'],
        ['GPIO7', 'touch', 'GPIO7 / TOUCH7'],
        ['GPIO15', 'gpio'],
        ['GPIO16', 'gpio'],
        ['GPIO17', 'gpio'],
        ['GPIO18', 'gpio'],
        ['GPIO8', 'gpio'],
        ['GPIO3', 'gpio'],
        ['GPIO46', 'gpio'],
        ['GPIO9', 'gpio'],
        ['GPIO10', 'gpio'],
        ['GPIO11', 'gpio'],
        ['GPIO12', 'gpio'],
        ['GPIO13', 'gpio'],
        ['GPIO14', 'gpio'],
        ['5V', 'power', '5V VBUS'],
        ['GND', 'gnd'],
      ]),
      ...makePinRow(11.43, 10.5, -24.13, 2.54, [
        ['GND_2', 'gnd', 'GND'],
        ['TX', 'gpio', 'GPIO43 / TX'],
        ['RX', 'gpio', 'GPIO44 / RX'],
        ['GPIO1', 'touch'],
        ['GPIO2', 'touch'],
        ['GPIO42', 'gpio'],
        ['GPIO41', 'gpio'],
        ['GPIO40', 'gpio'],
        ['GPIO39', 'gpio'],
        ['GPIO38', 'gpio', 'GPIO38 / RGB'],
        ['GPIO37', 'gpio'],
        ['GPIO36', 'gpio'],
        ['GPIO35', 'gpio'],
        ['GPIO0', 'gpio', 'GPIO0 / BOOT'],
        ['GPIO45', 'gpio'],
        ['GPIO48', 'gpio'],
        ['GPIO47', 'gpio'],
        ['GPIO21', 'gpio'],
        ['GPIO20', 'gpio'],
        ['GPIO19', 'gpio'],
        ['GND_3', 'gnd', 'GND'],
        ['GND_4', 'gnd', 'GND'],
      ]),
    },
  },

  'esp32-devkit-v1': {
    id: 'esp32-devkit-v1',
    name: 'ESP32 DevKit V1 (30-pin)',
    category: 'mcu',
    dimensionsMm: [28, 13, 52],
    pins: {
      ...makePinRow(-11.43, 10.5, -17.78, 2.54, [
        ['EN', 'gpio'],
        ['VP', 'gpio', 'GPIO36 / VP'],
        ['VN', 'gpio', 'GPIO39 / VN'],
        ['GPIO34', 'gpio'],
        ['GPIO35', 'gpio'],
        ['GPIO32', 'touch'],
        ['GPIO33', 'touch'],
        ['GPIO25', 'gpio'],
        ['GPIO26', 'gpio'],
        ['GPIO27', 'gpio'],
        ['GPIO14', 'gpio'],
        ['GPIO12', 'gpio'],
        ['GND', 'gnd'],
        ['GPIO13', 'gpio'],
        ['VIN', 'power', '5V VIN'],
      ]),
      ...makePinRow(11.43, 10.5, -17.78, 2.54, [
        ['GPIO23', 'gpio'],
        ['GPIO22', 'gpio', 'GPIO22 / SCL'],
        ['TX0', 'gpio'],
        ['RX0', 'gpio'],
        ['GPIO21', 'gpio', 'GPIO21 / SDA'],
        ['GPIO19', 'pwm', 'GPIO19 / PWM'],
        ['GPIO18', 'pwm', 'GPIO18 / PWM'],
        ['GPIO5', 'gpio'],
        ['GPIO17', 'gpio'],
        ['GPIO16', 'gpio'],
        ['GPIO4', 'touch'],
        ['GPIO2', 'gpio', 'GPIO2 / LED'],
        ['GPIO15', 'gpio'],
        ['GND_2', 'gnd', 'GND'],
        ['3V3', 'power', '3.3V'],
      ]),
    },
  },

  'relay-2ch-5v': {
    id: 'relay-2ch-5v',
    name: '2-Channel 5V Relay Module',
    category: 'relay',
    dimensionsMm: [39, 19, 51],
    pins: {
      GND: { posMm: [-3.81, 9.0, 21.5], normal: [0, 1, 0], kind: 'gnd' },
      IN1: { posMm: [-1.27, 9.0, 21.5], normal: [0, 1, 0], kind: 'gpio', label: 'IN1 (Ch 1)' },
      IN2: { posMm: [1.27, 9.0, 21.5], normal: [0, 1, 0], kind: 'gpio', label: 'IN2 (Ch 2)' },
      VCC: { posMm: [3.81, 9.0, 21.5], normal: [0, 1, 0], kind: 'power', label: 'VCC 5V' },
      NO1: { posMm: [-14.5, 9.0, -21.5], normal: [0, 1, 0], kind: 'terminal' },
      COM1: { posMm: [-9.5, 9.0, -21.5], normal: [0, 1, 0], kind: 'terminal' },
      NC1: { posMm: [-4.5, 9.0, -21.5], normal: [0, 1, 0], kind: 'terminal' },
      NO2: { posMm: [4.5, 9.0, -21.5], normal: [0, 1, 0], kind: 'terminal' },
      COM2: { posMm: [9.5, 9.0, -21.5], normal: [0, 1, 0], kind: 'terminal' },
      NC2: { posMm: [14.5, 9.0, -21.5], normal: [0, 1, 0], kind: 'terminal' },
    },
  },

  'copper-touch-pad': {
    id: 'copper-touch-pad',
    name: 'Copper Capacitive Touch Pad',
    category: 'sensor',
    dimensionsMm: [36, 4, 36],
    pins: {
      PAD: {
        posMm: [0, 2.5, -14.5],
        normal: [0, 1, 0],
        kind: 'touch',
        label: 'Capacitive Electrode',
      },
    },
  },

  'servo-sg90': {
    id: 'servo-sg90',
    name: 'SG90 Micro Servo (9g)',
    category: 'actuator',
    dimensionsMm: [12.5, 29, 23],
    pins: {
      GND: { posMm: [-2.54, 6.2, 15.0], normal: [0, 1, 0], kind: 'gnd', label: 'Brown (GND)' },
      VCC: { posMm: [0, 6.2, 15.0], normal: [0, 1, 0], kind: 'power', label: 'Red (5V)' },
      PWM: { posMm: [2.54, 6.2, 15.0], normal: [0, 1, 0], kind: 'pwm', label: 'Orange (PWM)' },
    },
  },
};
