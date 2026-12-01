import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";

const MODE_KEY = "ade-custom-export-mode";
const SUBDIR_KEY = "ade-custom-export-subdir";
export const EXPORT_LOCATION_MODES = ["documents", "external", "share"];

export function sanitizeSubdir(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\\/gu, "/")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f:*?"<>|]/gu, "")
    .split("/")
    .map(p => p.trim())
    .filter(p => p && p !== "." && p !== "..")
    .join("/")
    .slice(0, 64);
}

export function sanitizeNativeFilename(filename) {
  // eslint-disable-next-line no-control-regex
  return String(filename || "AD Save.txt").replace(/#/gu, "No.").replace(/[\u0000-\u001f:*?"<>|\\/]/gu, "_").trim() || "AD Save.txt";
}

export const FileExportConfig = {
  get isNative() {
    return Capacitor.isNativePlatform();
  },
  getMode() {
    const saved = localStorage.getItem(MODE_KEY);
    return EXPORT_LOCATION_MODES.includes(saved) ? saved : "documents";
  },
  setMode(mode) {
    const next = EXPORT_LOCATION_MODES.includes(mode) ? mode : "documents";
    localStorage.setItem(MODE_KEY, next);
    return next;
  },
  cycleMode() {
    const curr = this.getMode();
    return this.setMode(EXPORT_LOCATION_MODES[(EXPORT_LOCATION_MODES.indexOf(curr) + 1) % EXPORT_LOCATION_MODES.length]);
  },
  getSubdir() {
    const saved = localStorage.getItem(SUBDIR_KEY);
    return saved === null ? "ADEChinese" : sanitizeSubdir(saved);
  },
  setSubdir(raw) {
    const clean = sanitizeSubdir(raw);
    localStorage.setItem(SUBDIR_KEY, clean);
    return clean;
  },
  getModeLabel(mode = this.getMode()) {
    return { documents: "公共文档目录", external: "应用专属目录", share: "系统分享 / 另存为" }[mode] || "公共文档目录";
  },
  getDisplayPath(mode = this.getMode(), subdir = this.getSubdir()) {
    if (mode === "share") return "导出时弹出系统分享/保存菜单";
    const s = sanitizeSubdir(subdir);
    const suffix = s ? `${s}/` : "";
    return mode === "external" ? `Android/data/com.antimatterdimensions.chinese/files/${suffix}` : `Documents/${suffix}`;
  }
};

async function shareViaCache(filename, text, title) {
  const res = await Filesystem.writeFile({
    path: `exports/${filename}`,
    data: text,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true
  });
  try {
    await Share.share({ title: title || "导出存档", dialogTitle: title || "选择存档保存位置或分享方式", files: [res.uri] });
    GameUI.notify.info("已调起系统分享/保存存档文件");
  } catch (err) {
    if (/cancel/iu.test(String(err?.message || err))) {
      GameUI.notify.info("已取消分享/保存存档文件");
      return;
    }
    throw err;
  }
}

export async function exportTextFile(filename, text, options = {}) {
  if (!Capacitor.isNativePlatform()) {
    const pom = document.createElement("a");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    pom.href = url;
    pom.download = filename;
    pom.style.display = "none";
    document.body.appendChild(pom);
    pom.click();
    document.body.removeChild(pom);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    GameUI.notify.info(options.successWebMessage || "成功将文件下载到你的设备上");
    return;
  }

  const safeName = sanitizeNativeFilename(filename);
  const mode = FileExportConfig.getMode();
  const subdir = FileExportConfig.getSubdir();
  if (mode === "share") {
    try {
      await shareViaCache(safeName, text, options.title);
    } catch (err) {
      GameUI.notify.error(`分享/保存文件失败：${err?.message || err}`, 8000);
    }
    return;
  }

  const directory = mode === "documents" ? Directory.Documents : Directory.External;
  if (directory === Directory.Documents) {
    const status = await Filesystem.checkPermissions().catch(() => null);
    if (status?.publicStorage !== "granted") await Filesystem.requestPermissions().catch(() => null);
  }
  try {
    await Filesystem.writeFile({
      path: subdir ? `${subdir}/${safeName}` : safeName,
      data: text,
      directory,
      encoding: Encoding.UTF8,
      recursive: true
    });
    GameUI.notify.info(`存档已导出至：${FileExportConfig.getDisplayPath(mode, subdir)}${safeName}`, 8000);
  } catch (writeErr) {
    try {
      GameUI.notify.info("直接写入目录失败，尝试调用系统分享/保存...", 4000);
      await shareViaCache(safeName, text, options.title);
    } catch (shareErr) {
      GameUI.notify.error(`导出文件失败：${writeErr?.message || shareErr?.message || writeErr}`, 8000);
    }
  }
}
