/**
 * Class Wallpaper Agent - Windows 服务安装/卸载脚本
 *
 * 使用 node-windows 将守护进程注册为 Windows 系统服务，
 * 使其可在开机时自动启动、后台静默运行。
 *
 * 用法：
 *   npm run install-service    安装服务
 *   npm run uninstall-service  卸载服务
 */

const path = require('path');
const Service = require('node-windows').Service;

const scriptPath = path.resolve(__dirname, 'src/index.js');

/**
 * 创建服务配置
 */
function createServiceConfig() {
  return new Service({
    name: 'ClassWallpaperAgent',
    description: '班级壁纸自动更换守护进程 - 定时从服务端获取壁纸并更换 Windows 桌面壁纸',
    script: scriptPath,
    nodeOptions: ['--harmony'],
    // 日志目录
    logpath: path.resolve(__dirname, 'logs'),
    // 服务自动重启
    maxRetries: 3,
    wait: 5,
    // 以 LocalSystem 账号运行（有权限更换壁纸）
    // 如果希望指定用户，设置 user/domain/password
  });
}

/**
 * 安装服务
 */
function installService() {
  const svc = createServiceConfig();

  console.log('========================================');
  console.log('  Class Wallpaper Agent - 服务安装');
  console.log('========================================');
  console.log(`  脚本路径: ${scriptPath}`);
  console.log('========================================');

  svc.on('install', () => {
    console.log('[成功] 服务已安装');
    console.log(`  服务名称: ${svc.name}`);
    console.log('  启动方式: 自动');

    // 安装完成后启动服务
    svc.start();
  });

  svc.on('alreadyinstalled', () => {
    console.log('[提示] 服务已安装，如需重新安装请先卸载');
    console.log('  npm run uninstall-service');
  });

  svc.on('start', () => {
    console.log('[成功] 服务已启动');
    process.exit(0);
  });

  svc.on('error', (err) => {
    console.error(`[失败] 服务操作失败: ${err.message}`);
    process.exit(1);
  });

  svc.install();
}

/**
 * 卸载服务
 */
function uninstallService() {
  const svc = createServiceConfig();

  console.log('========================================');
  console.log('  Class Wallpaper Agent - 服务卸载');
  console.log('========================================');

  svc.on('uninstall', () => {
    console.log('[成功] 服务已卸载');
    process.exit(0);
  });

  svc.on('alreadyuninstalled', () => {
    console.log('[提示] 服务尚未安装');
    process.exit(0);
  });

  svc.on('error', (err) => {
    console.error(`[失败] 服务操作失败: ${err.message}`);
    process.exit(1);
  });

  svc.uninstall();
}

// 根据命令行参数执行
const action = process.argv[2];

switch (action) {
  case 'install':
    installService();
    break;
  case 'uninstall':
    uninstallService();
    break;
  default:
    console.log('用法: node install.js <install|uninstall>');
    console.log('  npm run install-service    安装为 Windows 服务');
    console.log('  npm run uninstall-service  卸载 Windows 服务');
    process.exit(1);
}
