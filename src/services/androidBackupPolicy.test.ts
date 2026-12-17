import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '../..');
const manifest = readFileSync(
  resolve(root, 'android/app/src/main/AndroidManifest.xml'),
  'utf8',
);
const legacyRules = readFileSync(\n  resolve(root, 'android/app/src/main/res/xml/backup_rules.xml'),\n  'utf8',\n);\nconst modernRules = readFileSync(\n  resolve(root, 'android/app/src/main/res/xml/data_extraction_rules.xml'),\n  'utf8',\n);\nconst policy = readFileSync(
  resolve(root, 'src/data/privacyPolicy.ts'),
  'utf8',
);

describe('Android save backup privacy contract', () => {
  test('Android automatic app-data backup is disabled', () => {
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).not.toContain('android:allowBackup="true"');\n    expect(manifest).toContain('android:fullBackupContent="@xml/backup_rules"');\n    expect(manifest).toContain('android:dataExtractionRules="@xml/data_extraction_rules"');
  });

  test('legacy and Android 12+ rules exclude app data from cloud backup and device transfer', () => {\n    for (const domain of ['file', 'database', 'sharedpref', 'external', 'root']) {\n      expect(legacyRules).toContain('<exclude domain="' + domain + '" path="."');\n    }\n    expect(modernRules).toContain('<cloud-backup>');\n    expect(modernRules).toContain('<device-transfer>');\n    for (const domain of ['file', 'database', 'sharedpref', 'external', 'root', 'device_file', 'device_database', 'device_sharedpref', 'device_root']) {\n      const exclusion = '<exclude domain="' + domain + '" path="."';\n      expect(modernRules.split(exclusion).length - 1).toBe(2);\n    }\n  });\n\n  test('the in-app policy distinguishes local saves from user-directed Drive backup', () => {
    expect(policy).toContain('Android automatic cloud backup is disabled for the app');
    expect(policy).toContain('only when you tap the backup button');
  });
});
