# 开发态运行：npm install + vite 开发服务器（不做 vite build）
FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 8300

ENV NODE_ENV=development

# 运行时传入：docker run -e DASHSCOPE_API_KEY=sk-xxx -p 8300:8300 ...
CMD ["npm", "run", "dev"]
