export const FORBIDDEN_FIRMWARE_FILENAMES = new Set([
  'wifipass.h',
  'secrets.h',
  'credentials.h',
  'sdkconfig',
  'sdkconfig.old',
  '.env',
  '.env.local',
  'id_rsa',
  'id_ed25519',
]);

export const FORBIDDEN_FIRMWARE_DIRS = new Set([
  'build',
  'managed_components',
  '.git',
  'node_modules',
]);

export const MAX_FIRMWARE_FILE_BYTES = 2 * 1024 * 1024;

const PRIVATE_KEY_RE = /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/;
const SECRET_ASSIGN_RE =
  /#define\s+(WIFI_PASS(?:WORD)?|MQTT_PASS(?:WORD)?|API_KEY|AUTH_TOKEN|OTA_PASSWORD)\s+"([^"\r\n]+)"/g;
const PLACEHOLDER_RE = /^(YOUR_|CHANGE_ME|REPLACE_ME|EXAMPLE_|<|[xX]{4,}$)/;

export interface FirmwareScanEntry {
  path: string;
  content: string;
  sizeBytes?: number;
}

/**
 * Scan firmware filenames, directory segments, and text content for secrets or build artifacts.
 */
export function scanFirmwareTreeForSecrets(entries: FirmwareScanEntry[]): string[] {
  const issues: string[] = [];

  for (const entry of entries) {
    const normalized = entry.path.replace(/\\/g, '/');
    const segments = normalized.split('/');
    const baseName = segments[segments.length - 1] ?? normalized;

    if (FORBIDDEN_FIRMWARE_FILENAMES.has(baseName)) {
      issues.push(`Forbidden secret/config file present in firmware: "${normalized}". Use an *.example.h template instead.`);
      continue;
    }

    for (const dir of segments.slice(0, -1)) {
      if (FORBIDDEN_FIRMWARE_DIRS.has(dir)) {
        issues.push(`Forbidden build/VCS directory "${dir}" inside firmware path "${normalized}".`);
        break;
      }
    }

    if (entry.sizeBytes !== undefined && entry.sizeBytes > MAX_FIRMWARE_FILE_BYTES) {
      issues.push(`Firmware file "${normalized}" exceeds 2 MB limit (${entry.sizeBytes} bytes).`);
    }

    if (PRIVATE_KEY_RE.test(entry.content)) {
      issues.push(`Private key material detected inside "${normalized}".`);
    }

    const isExample = /\.example\./i.test(baseName);
    SECRET_ASSIGN_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = SECRET_ASSIGN_RE.exec(entry.content)) !== null) {
      const macroName = match[1];
      const value = match[2].trim();
      if (!PLACEHOLDER_RE.test(value)) {
        issues.push(
          `Potential real credential for ${macroName} in "${normalized}"${isExample ? ' (even *.example.* must use YOUR_* placeholders)' : ''}.`
        );
      }
    }
  }

  return issues;
}
