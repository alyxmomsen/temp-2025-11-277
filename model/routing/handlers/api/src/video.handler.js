const { createReadStream, statSync, readdirSync } = require("fs");

function VideoAPIHandler (req , res) {

    const {params , headers , url , methosd } = req;

    // video_id
    let filePath = `./../data/video_${params.video_id === undefined ? 1 : params.video_id}.mp4`;
    console.log('start' ,{filePath , params});
    
    let fileSize = Infinity;
    
    try {
        
        fileSize = statSync(filePath)?.size;
    
    }
    catch (statsync_error) {
        console.log({filePath});
        console.log(statsync_error);

        const alterFile = getAlterVideo();
        if (alterFile === null) {
            res.writeHead(500, 'server internal error');
            res.end();
            return;
        }

        filePath = alterFile;
        fileSize = statSync(filePath).size;
    }



    const rangeHeader = headers.range;

    if (
        rangeHeader === undefined
        || fileSize === Infinity
        || fileSize === undefined
    ) {
        console.log({rangeHeader});
        res.writeHead(400, 'bad request');
        res.end();
        return;
    }

    const rangeParts = rangeHeader.replace('bytes=', '').split('-');
    
    const start = Number.parseInt(rangeParts[0]);
    const end = rangeParts[1] ? Number.parseInt(rangeParts[1]) : fileSize - 1;

    const chunkSize = end - start + 1;

    res.writeHead(206, 'partial content', {
        'content-type': 'video/mp4',
        'content-length': `${chunkSize}`,
        'content-range': `bytes ${start}-${end}/${fileSize}`,
        'accept-ranges': 'bytes',
    });

    try {
        
        createReadStream(filePath, {
            start, 
            end ,
        }).pipe(res);
        return;
    }
    catch (createReadStreamError) {

        console.log(createReadStreamError);
        res.writeHead(400, 'bad request');
        res.end();
        return;
    }
    // finally {

    // }
}

function getAlterVideo(path = './../data', mimes = ['.mp4']) {
    

    console.log('get alter video');
    
    const dir = readdirSync(path);

    for (const file of dir) {
        
        const stats = statSync(path + '/' + file);

        if (stats.isFile()) {
            
            for (const mime of mimes) {

                if (file.endsWith(mime)) {
                    
                    console.log({alter:path + '/' + file});
                    return path + '/' + file;
                }
            }

        }
        
    }
    
    console.log({dir});
    return null;
}

module.exports = VideoAPIHandler;