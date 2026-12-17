import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '../..');
const manifest = readFileSync(
  resolve(root, 'android/app/src/main/AndroidManifest.xml'),
  'utf8',
);
const legacyRules = readFileSync(
  resolve(root, 'android/app/src/main/res/xml/backup_rules.xml'),
  'utf8',
);
const modernRules = readFileSync(
  resolve(root, 'android/app/src/main/res/xml/data_extraction_rules.xml'),
  'utf8',
);
const policy = readFileSync(
  resolve(root, 'src/data/privacyPolicy.ts'),
  'utf8',
);

describe('Android save backup privacy contract', () => {
  test('Android automatic app-data backup is disabled and both rule sets are wired', () => {
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).not.toContain('android:allowBackup="true"');
    expect(manifest).toContain('android:fullBackupContent="@xml/backup_rules"');
    expect(manifest).toContain('android:dataExtractionRules="@xml/data_extraction_rules"');
  });

  test('legacy backup rules exclude every supported app-data domain', () => {
    for (const domain of ['file', 'database', 'sharedpref', 'external', 'root']) {
      expect(legacyRules).toContain('<exclude domain="' + domain + '" path="."');
    }
  });

  test('Android 12+ rules exclude app data from cloud backup and device transfer', () => {
    expect(modernRules).toContain('<cloud-backup>');
    expect(modernRules).toContain('<device-transfer>');
    for (const domain of ['file', 'database', 'sharedpref', 'external', 'root', 'device_file', 'device_database', 'device_sharedpref', 'device_root']) {
      const exclusion = '<exclude domain="' + domain + '" path="."';
      expect(modernRules.split(exclusion).length - 1).toBe(2);
    }
  });

  test('the in-app policy distinguishes local saves from user-directed Drive backup', () => {
    expect(policy).toContain('Android automatic cloud backup is disabled for the app');
    expect(policy).toContain('only when you tap the backup button');
  });
});
