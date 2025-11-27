# Vanilla Node.js Video Streaming Server

Полностью без зависимостей (0 npm-пакетов) HTTP-сервер с:
- Собственным роутером с поддержкой параметров `:id`
- Поддержкой Range-запросов для видео (работает в `<video controls>`)
- Чистый Node.js 18+, без Express, Koa, Fastify

Запуск:
```bash
git clone https://github.com/tvoy-nick/vanilla-video-streamer.git
cd vanilla-video-streamer
node server.js

Открой → http://localhost:3333
Функции:

/ → главная страница
/api/video/:id → стриминг видео с поддержкой перемотки
/public/styles/main → статика

Технологии:

Node.js http
Собственный роутер (< 100 строк)
Range requests (RFC 7233)
Zero dependencies

Автор: @tvoy-nick