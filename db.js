// db.js
require('dotenv').config();
const { Pool } = require('pg');

// Конфигурация пула берется из переменных окружения
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_DATABASE,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// Проверка подключения (опционально)
pool.on('connect', () => {
  console.log('✅ Подключено к PostgreSQL!');
});

pool.on('error', (err) => {
  console.error('❌ Неожиданная ошибка в пуле PostgreSQL', err);
  process.exit(-1); // Завершить процесс при критической ошибке
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};

async function checkConnection() {
  let client;
  try {
    // Получаем клиент из пула для выполнения тестового запроса
    client = await pool.connect(); 
    const result = await client.query('SELECT NOW()');
    console.log('🎉 Успешное подключение к БД!');
    console.log('Текущее время в БД:', result.rows[0].now);
  } catch (err) {
    console.error('❌ Ошибка подключения к PostgreSQL:', err.message);
  } finally {
    if (client) {
      client.release(); // Возвращаем клиента в пул
    }
  }
}

// Вызовите функцию и завершите процесс, чтобы увидеть результат
checkConnection().then(() => pool.end());