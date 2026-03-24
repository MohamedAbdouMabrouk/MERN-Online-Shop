const fs = require('fs');

exports.deleteFile = (filePath) => {
    if (!fs.existsSync(filePath)) {
        console.warn('File does not exist, skipping deletion.');
        return;
    }
    fs.unlink(filePath, (err) => {
        if(err)
        {
            throw err;
        }
    })
}