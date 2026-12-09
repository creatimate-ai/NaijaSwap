/**
 * Builds a clean, frontend-only `www/` directory for Capacitor mobile builds.
 * Explicitly excludes server code, secrets (.env), tests, functions, and node_modules.
 */
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const WWW_DIR = path.join(ROOT_DIR, 'www');

const EXCLUDED_HTML = new Set([
  'admin-remote.html'
]);

const FRONTEND_DIRS = ['assets', 'css', 'js'];
const FRONTEND_FILES = ['site.webmanifest'];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      if (entry.startsWith('.')) continue;
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
    return 0;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return 1;
}

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      total += countFiles(full);
    } else {
      total += 1;
    }
  }
  return total;
}

function main() {
  fs.rmSync(WWW_DIR, { recursive: true, force: true });
  fs.mkdirSync(WWW_DIR, { recursive: true });

  let htmlCount = 0;
  for (const entry of fs.readdirSync(ROOT_DIR)) {
    if (!entry.toLowerCase().endsWith('.html')) continue;
    if (EXCLUDED_HTML.has(entry.toLowerCase())) continue;
    const src = path.join(ROOT_DIR, entry);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, path.join(WWW_DIR, entry));
      htmlCount += 1;
    }
  }

  for (const dirName of FRONTEND_DIRS) {
    const srcDir = path.join(ROOT_DIR, dirName);
    if (fs.existsSync(srcDir)) {
      copyRecursive(srcDir, path.join(WWW_DIR, dirName));
    }
  }

  for (const fileName of FRONTEND_FILES) {
    const srcFile = path.join(ROOT_DIR, fileName);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(WWW_DIR, fileName));
    }
  }

  // Optional native runtime config injection (e.g. NAIJASWAP_API_URL if specified at build time)
  const apiUrl = String(process.env.NAIJASWAP_API_URL || '').trim().replace(/\/$/, '');
  if (apiUrl) {
    const configScript = `window.NAIJASWAP_API_URL = ${JSON.stringify(apiUrl)};\n`;
    fs.writeFileSync(path.join(WWW_DIR, 'js', 'mobile-runtime-config.js'), configScript, 'utf8');
  }

  const totalFiles = countFiles(WWW_DIR);
  console.log(`[mobile:prepare] Prepared www/ with ${totalFiles} frontend files (${htmlCount} HTML pages).`);
}

main();
