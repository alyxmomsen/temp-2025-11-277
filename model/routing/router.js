class Router {

    _parsePattern(pattern) {
        
        const regexPattern = pattern.replace(/:([^\/]+)/g, () => {
            
        });

    }

    constructor() {
        
        this._routes = {
            'GET': new Map(),
            'POST': new Map(),
        }

    }
}