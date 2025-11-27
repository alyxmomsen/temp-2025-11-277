const { readFileSync } = require("fs");

function IndexRouteHandler(req , res) {
    
    const params = req.params;

    if (params === undefined) {
        // handle that params is undefined
    }

    console.log({params});

    const indexHTML = readFileSync('./view/templates/index.html' , 'utf-8');

    res.end(indexHTML);
    return;
}

module.exports = IndexRouteHandler;