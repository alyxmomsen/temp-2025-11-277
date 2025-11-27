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

Автор: git@github.com:alyxmomsen

### Откуда я брал вдохновение
Когда я изучал, как правильно реализовать роутер с параметрами и хорошей производительностью, я сохранил для себя референсный пример от DeepSeek Codestral — он лежит в `references/inspiration-router-from-deepseek.js`.

Я **не копировал его построчно**, а:
- разобрал, как он работает
- написал свой вариант с нуля
- упростил под свои задачи
- добавил стриминг видео с Range

Мой роутер — полностью авторский, но я не скрываю, что учился на сильных примерах. Как и все нормальные разработчики