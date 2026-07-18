/**
 * Class Wallpaper Agent - 壁纸更换执行器
 * 调用系统命令更换 Windows 桌面壁纸
 */

const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const { logger } = require('./logger');

/**
 * Windows 系统壁纸更换 —— 通过 PowerShell 调用系统 API
 * 优点：无需额外工具，纯系统命令，稳定可靠
 *
 * @param {string} imageUrl - 壁纸图片的 URL 或本地路径
 * @param {string} [saveDir] - 图片缓存目录，默认临时目录
 * @returns {Promise<Object>} { success, error }
 */
async function setWallpaper(imageUrl, saveDir) {
  // 确定缓存目录
  const cacheDir = saveDir || path.resolve(__dirname, '../cache');
  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }

  // 从 URL 提取文件名
  const fileName = `wallpaper-${Date.now()}.jpg`;
  const localPath = path.join(cacheDir, fileName);

  try {
    // 步骤 1：下载壁纸到本地缓存
    logger.info(`正在下载壁纸: ${imageUrl}`);
    await downloadFile(imageUrl, localPath);
    logger.info(`壁纸已下载到: ${localPath}`);

    // 步骤 2：调用 PowerShell 更换壁纸
    const psScript = `
      Add-Type -TypeDefinition @"
      using System;
      using System.Runtime.InteropServices;
      public class Wallpaper {
        [DllImport("user32.dll", CharSet = CharSet.Auto)]
        public static extern int SystemParametersInfo(
          int uAction, int uParam, string lpvParam, int fuWinIni);
      }
"@
      [Wallpaper]::SystemParametersInfo(20, 0, '${localPath.replace(/\\/g, '\\\\')}', 2)
    `;

    logger.info('正在执行壁纸更换...');
    await executePowerShell(psScript);
    logger.info('壁纸更换成功！');

    return { success: true, localPath };
  } catch (err) {
    logger.error(`壁纸更换失败: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * 下载文件
 * @param {string} url - 文件 URL
 * @param {string} dest - 本地保存路径
 * @returns {Promise<void>}
 */
function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    // 判断是 HTTP URL 还是本地文件
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const http = url.startsWith('https') ? require('https') : require('http');
      const file = fs.createWriteStream(dest);

      http.get(url, (response) => {
        // 处理重定向
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          file.close();
          fs.unlinkSync(dest);
          return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
        }

        if (response.statusCode !== 200) {
          file.close();
          fs.unlinkSync(dest);
          return reject(new Error(`下载失败，状态码: ${response.statusCode}`));
        }

        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      }).on('error', (err) => {
        file.close();
        fs.unlinkSync(dest);
        reject(err);
      });
    } else if (fs.existsSync(url)) {
      // 本地文件，直接复制
      fs.copyFileSync(url, dest);
      resolve();
    } else {
      reject(new Error(`文件不存在: ${url}`));
    }
  });
}

/**
 * 执行 PowerShell 命令
 * @param {string} script - PowerShell 脚本内容
 * @returns {Promise<string>} 命令输出
 */
function executePowerShell(script) {
  return new Promise((resolve, reject) => {
    const command = `powershell -NoProfile -Command "${script.replace(/"/g, '\\"')}"`;
    exec(command, { timeout: 30000 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr || error.message));
      } else {
        resolve(stdout);
      }
    });
  });
}

module.exports = { setWallpaper };
