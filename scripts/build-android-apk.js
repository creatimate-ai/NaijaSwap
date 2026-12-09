/**
 * Builds the NaijaSwap Android Debug APK via Gradle and copies it to dist/NaijaSwap-debug.apk.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const ANDROID_DIR = path.join(ROOT_DIR, 'android');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function resolveAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : '',
    process.env.HOME ? path.join(process.env.HOME, 'Android', 'Sdk') : ''
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return '';
}

function ensureLocalProperties(sdkDir) {
  if (!sdkDir) return;
  const escaped = sdkDir.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
  const localPropsPath = path.join(ANDROID_DIR, 'local.properties');
  fs.writeFileSync(localPropsPath, `sdk.dir=${escaped}\n`, 'utf8');
}

function main() {
  if (!fs.existsSync(ANDROID_DIR)) {
    console.error('[mobile:apk] android/ directory does not exist. Run `npx cap add android` first.');
    process.exit(1);
  }

  const sdkDir = resolveAndroidSdk();
  if (!sdkDir) {
    console.error('[mobile:apk] Android SDK not found. Set ANDROID_HOME or install Android SDK.');
    process.exit(1);
  }

  ensureLocalProperties(sdkDir);

  const isWin = process.platform === 'win32';
  const gradlew = isWin ? 'gradlew.bat' : './gradlew';
  const env = {
    ...process.env,
    ANDROID_HOME: sdkDir,
    ANDROID_SDK_ROOT: sdkDir
  };

  console.log(`[mobile:apk] Building Debug APK with SDK at ${sdkDir}...`);
  const result = spawnSync(gradlew, ['assembleDebug'], {
    cwd: ANDROID_DIR,
    env,
    stdio: 'inherit',
    shell: isWin
  });

  if (result.status !== 0) {
    console.error(`[mobile:apk] Gradle build failed with exit code ${result.status}`);
    process.exit(result.status || 1);
  }

  const builtApk = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  if (!fs.existsSync(builtApk)) {
    console.error(`[mobile:apk] Expected APK not found at ${builtApk}`);
    process.exit(1);
  }

  fs.mkdirSync(DIST_DIR, { recursive: true });
  const targetApk = path.join(DIST_DIR, 'NaijaSwap-debug.apk');
  fs.copyFileSync(builtApk, targetApk);
  const sizeMb = (fs.statSync(targetApk).size / (1024 * 1024)).toFixed(2);
  console.log(`[mobile:apk] Success! APK ready at ${targetApk} (${sizeMb} MB)`);
}

main();
