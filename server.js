const http = require('http');


const http = require('http');


const server = http.createServer((req, res) => { });


const port = 3333;
const host = 'localhost';
server.listen(port, host, () => {
    console.log({port , host});
});