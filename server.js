
const http = require('http');
const Router = require('./model/routing/router');
const IndexRouteHandler = require('./model/routing/handlers/index.handler');
const VideoAPIHandler = require('./model/routing/handlers/api/src/video.handler');


const router = new Router();
const server = http.createServer((req, res) => {

    router.handleRequest(req , res);
    // res.end('ding dong');
});

router.get('/', IndexRouteHandler);
router.get('/home', IndexRouteHandler);
router.get('/home/:template_id', IndexRouteHandler);

// router.get('/api/video', VideoAPIHandler);
router.get('/api/video/:video_id', VideoAPIHandler);

router.get('/foo/bar', (req, res) => {
    
    res.end('ta da da');

});

router.get('/foo/:id', (req, res) => {

    console.log({ params: req.params });
    
    res.end('parametred');
});



const port = 3333;
const host = 'localhost';
server.listen(port, host, () => {
    console.log({ port, host });
    
    console.log(router._routes);
});