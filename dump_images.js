const fs = require('fs');
const html = fs.readFileSync('existing_site.html', 'utf8');
const regex = /<img[^>]+src=["']([^"']+)["']/g;
const imgList = [];
let m;
while ((m = regex.exec(html)) !== null) {
  imgList.push(m[1]);
}
console.log('Images found:', [...new Set(imgList)]);
