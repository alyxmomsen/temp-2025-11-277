class Router {


    handleRequest(req , res) {
        
        const { method , url: rawUrl , headers } = req;

        const url = rawUrl.replace(/\?[^\/]*$/g, '');

        if (
            this._routes.has(method.toUpperCase()) === false
        ) {
            res.writeHead(404 , 'not found');
            res.end('not found page');
            return;
        }

        const methodRoutes = this._routes.get(method);

        for (const [template , routeBundle] of methodRoutes) {

            if (routeBundle.regex.test(url)) {

                const params = {};

                const match = routeBundle.regex.exec(url);

                routeBundle.keys.forEach((key, i) => {
                    
                    const value = match[i + 1];
                    
                    params[key] = value;

                });
                
                req.params = params;
                routeBundle.handler(req, res);
                return;

            }

        }

        res.writeHead(404 , 'not found');
        res.end('not found page');
        return;
    }
    
    get(template , handler) {
        

        this._addRoute(template , 'GET' , handler);
    }

    _addRoute(rawURL , method , handler) {
        
        if (this._routes.has(method) === false) {

            this._routes.set(method.toUpperCase(), new Map);
            
        }
        
        const routeBundle = this._compilePattern(rawURL);

        const {keys , original , regex} = routeBundle;

        this._routes.get(method.toUpperCase()).set(original, {
            
            keys,
            regex,
            handler,

        });
        

    }

    _compilePattern(rawURL) {
        const keys = [];
        const regexTemplate = rawURL
            .replace(/\/$/, '')
            .replace(/:([^\/]+)/g, (_, key) => {
            
            keys.push(key);
            return '([^\/]+)'

        });

        return {

            regex: new RegExp(`^${regexTemplate}(?:/)?$`), // слеш в конце
            keys,
            original: rawURL,
            
        }
    }


    constructor() {
        
        this._routes = new Map();

        ['GET', "POST"].forEach(method => {
            this._routes.set(method , new Map);
        });
    }
}

module.exports = Router;