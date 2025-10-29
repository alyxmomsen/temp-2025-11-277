// server.js

const { readFile, readFileSync } = require('fs');
const http = require('http'); // 1. Импортируем встроенный модуль http

// ----------------------------------------- //
// #test                                     //
// const { foo } = require('./module');      // 
// #debug                                    //
// foo();                                    //
// ----------------------------------------- //

// 2. Определяем настройки хоста и порта
const HOSTNAME = '127.0.0.1'; // Локальный IP-адрес (localhost)
const PORT = 3000; // Выбранный порт

/**
 * 3. Функция-обработчик для всех входящих запросов.
 * Она принимает два объекта:
 * - req (IncomingMessage): Объект запроса, содержит информацию о запросе (URL, метод, заголовки и т.д.)
 * - res (ServerResponse): Объект ответа, используется для отправки данных клиенту
 */
const requestListener = (req, res) => {
    // Деструктурируем метод и URL из объекта запроса
    const { method, url } = req;

    console.log(`Получен запрос: ${method} ${url}`); // Логирование запросов

    // Устанавливаем общий заголовок для успешного ответа (JSON)
    // res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Type', 'text/html');
    
    if (url === '/foo' && method === "GET") {
        

        console.log('we have alternate request: FOO');

        const p = new Promise((res , rej) => {

            // setTimeout(() => {res('the world is gone roll me')} , 4000);
            setTimeout(() => {rej('some body was told me')} , 5000);
        });

        p.then(() => {
            console.log('promise is resolved');
        }).catch(() => {
            console.log('promise has rejected');
        }).finally(() => {
            console.log('finnaly');
        });

        setTimeout(() => {
            console.log('before');
            res.end('hello there');
            console.log('after');
        } , 3000);

        // res.end('foo');
    }
    else if (url === '/style.css' && method === 'GET') {

    }
    else if (url === '/') {

        const file = readFileSync('./templates/index.html' , {encoding:'utf8'});

        // console.log(file);

        // Главная страница
        res.writeHead(200); // Устанавливаем статус-код 200 (OK)
        // res.end(JSON.stringify({
        //     message: 'Добро пожаловать на главную страницу!',
        //     status: 'ok',
        //     service: 'Pure Node.js HTTP Server'
        // }));
        res.end(file);
    } else if (url === '/api/users' && method === 'GET') {
        // Эндпоинт для получения списка пользователей (имитация)
        const users = [
            { id: 1, name: 'Алиса' },
            { id: 2, name: 'Боб' }
        ];

        res.writeHead(200);
        res.end(JSON.stringify(users));
    } else if (url === '/api/users' && method === 'POST') {
        // Эндпоинт для создания пользователя (имитация)
        let body = '';
        
        // Обработка потока данных из запроса (для больших POST/PUT запросов)
        req.on('data', chunk => {
            body += chunk.toString(); // Преобразуем буфер в строку
        });

        req.on('end', () => {
            try {
                const newUser = JSON.parse(body);
                // В реальном приложении здесь была бы логика сохранения в базу данных
                newUser.id = Date.now(); // Присваиваем временный ID

                res.writeHead(201); // Статус-код 201 (Created)
                res.end(JSON.stringify({
                    message: 'Пользователь успешно создан',
                    user: newUser
                }));
            } catch (error) {
                // Если не удалось распарсить JSON
                res.writeHead(400); // Статус-код 400 (Bad Request)
                res.end(JSON.stringify({ error: 'Некорректный JSON в теле запроса' }));
            }
        });
        
    } else if (url === '/api/foo/bar' , method === 'POST') {

        req.on('data', chunk => {
            console.log(chunk);
        });
        req.on('end', () => {
            
        } );


    } else {
        // Неизвестный маршрут
        res.setHeader('content-type' , 'application/json');
        res.writeHead(404); // Статус-код 404 (Not Found)
        res.end(JSON.stringify({ error: 'Страница не найдена' }));
    }
};

// 4. Создаем HTTP-сервер, передавая ему нашу функцию-обработчик
const server = http.createServer(requestListener);

// 5. Запускаем сервер на прослушивание указанного порта и хоста
server.listen(PORT, HOSTNAME, () => {
    console.log(`Сервер запущен и доступен по адресу: http://${HOSTNAME}:${PORT}/`);
    console.log('Для остановки сервера нажмите Ctrl+C');
});