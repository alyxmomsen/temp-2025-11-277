const { createReadStream, statSync } = require("fs");

function VideoAPIHandler (req , res) {

    const {params , headers , url , methosd } = req;

    // video_id
    const filePath = `./../data/video_${params.video_id}.mp4`;

    const fileSize = statSync(filePath).size;

    const rangeHeader = headers.range;

    if (rangeHeader === undefined) {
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
    createReadStream(filePath, {
        start, 
        end ,
    }).pipe(res);

    return;
}

module.exports = VideoAPIHandler;