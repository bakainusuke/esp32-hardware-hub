import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { unzipSync } from 'fflate';
import { validateAllProjects, validateSingleProjectDir } from '../src/lib/validateProjectsCore';
import { resolveCodeRefLines } from '../src/lib/codeRefs';
import { scanFirmwareTreeForSecrets } from '../src/lib/security';
import { buildAllProjectZips } from '../scripts/build-zips';
import { localizeProjectProfile } from '../src/lib/i18n';

test('all real projects under content/projects pass validation', async () => {
  const results = await validateAllProjects(process.cwd());
  assert.ok(results.length >= 2, 'Expected at least 2 projects');
  for (const res of results) {
    assert.equal(res.ok, true, `Validation failed for ${res.slug}: ${res.errors.join('; ')}`);
  }
});

test('validator rejects invalid pin typo and missing codeRef match', async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'aiauti-test-'));
  const projDir = path.join(tmpRoot, 'bad-project');
  await fs.mkdir(path.join(projDir, 'firmware', 'main'), { recursive: true });
  await fs.writeFile(path.join(projDir, 'article.mdx'), '# Test\n');
  await fs.writeFile(path.join(projDir, 'firmware', 'main', 'app_main.cpp'), 'void app_main() {}\n');
  await fs.writeFile(
    path.join(projDir, 'project.json'),
    JSON.stringify({
      slug: 'bad-project',
      title: 'Bad Project',
      summary: 'Invalid pin & empty match test',
      chip: 'ESP32-S3',
      framework: 'ESP-IDF',
      tags: ['Test'],
      parts: [{ instanceId: 'mcu', partId: 'esp32-s3-devkit', label: 'MCU', positionMm: [0, 0, 0] }],
      wires: [
        {
          id: 'w1',
          label: 'Broken wire',
          from: { part: 'mcu', pin: 'GPIO_999' },
          to: { part: 'mcu', pin: 'GPIO4' },
          signalType: 'gpio',
          tooltip: 'Should fail',
          codeRefs: [{ file: 'main/app_main.cpp', match: { type: 'symbol', value: 'NON_EXISTENT' } }],
        },
      ],
    })
  );

  const res = await validateSingleProjectDir(projDir, path.join(tmpRoot, 'public'));
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes('GPIO_999')));
  assert.ok(res.errors.some((e) => e.includes('matched 0 lines')));
  await fs.rm(tmpRoot, { recursive: true, force: true });
});

test('resolveCodeRefLines handles symbol, range, and anchor accurately', () => {
  const src = [
    '#define RELAY_GPIO GPIO_NUM_9',
    'void setup() {',
    '  // @wire:touch:start',
    '  touch_sensor_new_channel(',
    '    handle, 4',
    '  );',
    '  // @wire:touch:end',
    '}',
  ].join('\n');

  assert.deepEqual(resolveCodeRefLines(src, { type: 'symbol', value: 'RELAY_GPIO' }), [1]);
  assert.deepEqual(
    resolveCodeRefLines(src, { type: 'range', start: 'touch_sensor_new_channel(', end: ');' }),
    [4, 5, 6]
  );
  assert.deepEqual(resolveCodeRefLines(src, { type: 'anchor', tag: 'touch' }), [3, 4, 5, 6, 7]);
});

test('secret scanner flags wifipass.h and hardcoded passwords but allows wifipass.example.h', () => {
  const clean = scanFirmwareTreeForSecrets([
    {
      path: 'main/wifipass.example.h',
      content: '#define WIFI_SSID "YOUR_WIFI_SSID"\n#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"\n',
    },
  ]);
  assert.equal(clean.length, 0);

  const dirty = scanFirmwareTreeForSecrets([
    { path: 'main/wifipass.h', content: '#define WIFI_PASSWORD "secret"\n' },
    { path: 'main/app_main.cpp', content: '#define WIFI_PASSWORD "SuperRealPassword123"\n' },
  ]);
  assert.ok(dirty.length >= 2);
});

test('build-zips outputs valid zip packages containing firmware & PINOUT.md', async () => {
  const zips = await buildAllProjectZips(process.cwd());
  assert.ok(zips.length >= 2);
  const s3Zip = zips.find((z) => z.endsWith('s3-touch-matter.zip'));
  assert.ok(s3Zip);
  const bytes = await fs.readFile(s3Zip);
  const unpacked = unzipSync(new Uint8Array(bytes));
  assert.ok(unpacked['esp32_s3_relay.ino']);
  assert.ok(unpacked['SmartPacket.h']);
  assert.ok(unpacked['wifipass.example.h']);
  assert.ok(unpacked['PINOUT.md']);
});

test('localizeProjectProfile maps English fields cleanly when locale is en', async () => {
  const results = await validateAllProjects(process.cwd());
  assert.ok(results.every((r) => r.ok));
  const raw = JSON.parse(
    await fs.readFile(path.join(process.cwd(), 'content/projects/s3-touch-matter/project.json'), 'utf8')
  );
  const localizedEn = localizeProjectProfile(raw, 'en');
  assert.equal(localizedEn.interactions?.[1]?.label, 'White Light (G9)');
  assert.equal(localizedEn.wires[0]?.label, 'Capacitive Touch (TOUCH4)');
});
