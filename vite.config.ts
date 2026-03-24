import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.DASHSCOPE_API_KEY': JSON.stringify(env.DASHSCOPE_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 8300,
      // Zeabur / 反向代理域名需在白名单，否则出现 “Blocked request. This host is not allowed”
      allowedHosts: ['soulcomment.preview.aliyun-zeabur.cn'],
      // IPv6 全地址；多数系统上同时为 IPv4/IPv6 双栈（非仅 0.0.0.0 的纯 IPv4）
      host: '::',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
    preview: {
      port: 8300,
      host: '::',
      allowedHosts: ['soulcomment.preview.aliyun-zeabur.cn'],
    },
  };
});
