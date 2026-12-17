import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '../..');
const manifest = readFileSync(
  resolve(root, 'android/app/src/main/AndroidManifest.xml'),
  'utf8',
);
const policy = readFileSync(
  resolve(root, 'src/data/privacyPolicy.ts'),
  'utf8',
);

describe('Android save backup privacy contract', () => {
  test('Android automatic app-data backup is disabled', () => {
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).not.toContain('android:allowBackup="true"');
  });

  test('the in-app policy distinguishes local saves from user-directed Drive backup', () => {
    expect(policy).toContain('Android automatic cloud backup is disabled for the app');
    expect(policy).toContain('only when you tap the backup button');
  });
});
