const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { default: PQueue } = require('p-queue');

const app = express();

const queue = new PQueue({ 
  concurrency: 1, 
  intervalCap: 40, 
  interval: 60000 
});

const nvidiaProxy = createProxyMiddleware({
  target: 'https://integrate.api.nvidia.com',
  changeOrigin: true,
  onProxyReq: (proxyReq, req, res) => {
    // 🔑 ماتنساش تحط الـ API Key بتاعك هنا
    proxyReq.setHeader('Authorization', `Bearer ${process.env.NVIDIA_API_KEY}`);
  }
});

// 👇 هنا التعديل: خلينا المسار '/' عشان نمنع Express إنه يمسح الـ '/v1' من الرابط 👇
app.use('/', async (req, res, next) => {
  await queue.add(() => new Promise((resolve) => {
    res.on('finish', resolve);
    res.on('close', resolve);
    nvidiaProxy(req, res, next);
  }));
});

app.listen(4000, () => {
  console.log('✅ Proxy is running on http://localhost:4000');
});