const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { app, shell } = require('electron');

const GITHUB_REPO = 'nakv1/ghost-ai';
const REPO_URL = `https://github.com/${GITHUB_REPO}`;
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const UPDATES_TEMP_DIRNAME = 'ghost-ai-updates';

function getUpdatesTempDir() {
  return path.join(app.getPath('temp'), UPDATES_TEMP_DIRNAME);
}

function cleanupOldUpdateFiles() {
  try {
    const tempDir = getUpdatesTempDir();
    if (!fs.existsSync(tempDir)) return { cleaned: 0 };
    let cleaned = 0;
    const entries = fs.readdirSync(tempDir);
    for (const name of entries) {
      const full = path.join(tempDir, name);
      try {
        const stat = fs.statSync(full);
        if (stat.isFile()) {
          fs.unlinkSync(full);
          cleaned++;
        }
      } catch {
        // Файл может быть временно занят - пропустим до следующего запуска
      }
    }
    return { cleaned };
  } catch {
    return { cleaned: 0 };
  }
}

function buildRelaunchCmdContent(installerPath, appExePath) {
  const safeInst = String(installerPath).replace(/"/g, '');
  const safeApp = String(appExePath).replace(/"/g, '');
  return [
    '@echo off',
    'chcp 65001 >nul',
    'timeout /t 2 /nobreak >nul',
    `start "" /wait "${safeInst}" /S`,
    'timeout /t 1 /nobreak >nul',
    `if exist "${safeApp}" start "" "${safeApp}"`,
    'del "%~f0" >nul 2>&1'
  ].join('\r\n') + '\r\n';
}

function normalizeVersion(v) {
  return String(v || '0.0.0').trim().replace(/^v/i, '').split('-')[0];
}

function compareVersions(a, b) {
  const pa = normalizeVersion(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = normalizeVersion(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function pickInstallerAsset(assets) {
  if (!Array.isArray(assets) || !assets.length) return null;
  const exes = assets.filter((a) => a && /\.exe$/i.test(a.name || '') && a.browser_download_url);
  if (!exes.length) return null;
  return (
    exes.find((a) => /setup/i.test(a.name)) ||
    exes.find((a) => !/portable/i.test(a.name)) ||
    exes[0]
  );
}

async function checkForUpdates(currentVersion) {
  const cur = normalizeVersion(currentVersion || app.getVersion());
  const res = await fetch(RELEASES_API_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': `GhostAI/${cur}`
    }
  });

  if (res.status === 404) {
    return {
      ok: true,
      hasUpdate: false,
      noReleasesYet: true,
      currentVersion: cur,
      latestVersion: cur,
      repoUrl: REPO_URL,
      releaseUrl: `${REPO_URL}/releases`
    };
  }

  if (!res.ok) {
    throw new Error(`GitHub API (${res.status}): не удалось проверить обновления`);
  }

  const data = await res.json();
  const latest = normalizeVersion(data.tag_name || data.name || cur);
  const hasUpdate = compareVersions(latest, cur) > 0;
  const asset = pickInstallerAsset(data.assets);

  return {
    ok: true,
    hasUpdate,
    currentVersion: cur,
    latestVersion: latest,
    notes: String(data.body || '').trim(),
    publishedAt: data.published_at || '',
    releaseUrl: data.html_url || `${REPO_URL}/releases`,
    repoUrl: REPO_URL,
    asset: asset
      ? {
          name: asset.name,
          url: asset.browser_download_url,
          size: Number(asset.size) || 0
        }
      : null
  };
}

async function downloadAndInstallUpdate(asset, onProgress, onBeforeLaunch) {
  if (!asset || !asset.url) {
    throw new Error('В релизе не найден установочный .exe файл.');
  }

  const safeName = String(asset.name || 'GhostAI-Setup.exe').replace(/[^a-zA-Z0-9._-]/g, '_');
  const tempDir = getUpdatesTempDir();
  fs.mkdirSync(tempDir, { recursive: true });
  const destPath = path.join(tempDir, safeName);
  const partPath = `${destPath}.part`;

  const res = await fetch(asset.url, {
    headers: { 'User-Agent': `GhostAI/${app.getVersion()}` }
  });
  if (!res.ok || !res.body) {
    throw new Error(`Ошибка загрузки обновления (${res.status})`);
  }

  const totalBytes = Number(res.headers.get('content-length')) || Number(asset.size) || 0;
  let downloaded = 0;
  const out = fs.createWriteStream(partPath);
  const reader = res.body.getReader();

  try {
    let lastEmit = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      downloaded += value.byteLength;
      if (!out.write(Buffer.from(value))) {
        await new Promise((r) => out.once('drain', r));
      }
      const now = Date.now();
      if (now - lastEmit >= 120) {
        lastEmit = now;
        const percent = totalBytes > 0 ? Math.min(99, Math.round((downloaded / totalBytes) * 100)) : 0;
        if (onProgress) {
          onProgress({
            stage: 'downloading',
            percent,
            downloadedMB: Number((downloaded / (1024 * 1024)).toFixed(1)),
            totalMB: Number((totalBytes / (1024 * 1024)).toFixed(1))
          });
        }
      }
    }
    await new Promise((resolve, reject) => {
      out.end((err) => (err ? reject(err) : resolve()));
    });
  } catch (err) {
    try { out.destroy(); } catch {}
    try { fs.unlinkSync(partPath); } catch {}
    throw err;
  }

  if (downloaded < 512 * 1024) {
    try { fs.unlinkSync(partPath); } catch {}
    throw new Error('Загруженный файл обновления повреждён или слишком мал.');
  }

  try { if (fs.existsSync(destPath)) fs.unlinkSync(destPath); } catch {}
  fs.renameSync(partPath, destPath);

  if (onProgress) {
    onProgress({
      stage: 'installing',
      percent: 100,
      downloadedMB: Number((downloaded / (1024 * 1024)).toFixed(1)),
      totalMB: Number((downloaded / (1024 * 1024)).toFixed(1))
    });
  }

  if (typeof onBeforeLaunch === 'function') {
    await onBeforeLaunch();
  }

  const isSetup = /setup/i.test(safeName);
  if (app.isPackaged && isSetup && !process.env.PORTABLE_EXECUTABLE_FILE) {
    // Ждём закрытия старого Ghost AI, ставим обновление тихо (/S) и автоматически запускаем новую версию
    const relaunchScript = path.join(tempDir, 'relaunch-after-update.cmd');
    fs.writeFileSync(relaunchScript, buildRelaunchCmdContent(destPath, process.execPath), 'utf-8');
    const child = spawn('cmd.exe', ['/d', '/c', relaunchScript], {
      detached: true,
      windowsHide: true,
      stdio: 'ignore'
    });
    child.unref();
  } else {
    await shell.openPath(destPath);
  }

  return { ok: true, destPath };
}

module.exports = {
  GITHUB_REPO,
  REPO_URL,
  normalizeVersion,
  compareVersions,
  pickInstallerAsset,
  cleanupOldUpdateFiles,
  buildRelaunchCmdContent,
  checkForUpdates,
  downloadAndInstallUpdate
};
