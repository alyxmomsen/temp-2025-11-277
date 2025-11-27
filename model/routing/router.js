class Router {

    

    get(template , handler) {
        


        
    }


    constructor() {
        
        this._routes = new Map();

        ['GET', "POST"].forEach(method => {
            this._routes.set(method , new Map);
        });
    }
}