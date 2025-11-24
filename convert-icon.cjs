const fs = require('fs');
const pngToIco = require('png-to-ico');

pngToIco.default('public/icon-256.png')
    .then(buf => {
        fs.writeFileSync('public/icon.ico', buf);
        console.log('Icon converted successfully to icon.ico');
    })
    .catch(console.error);
