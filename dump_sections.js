const fs = require('fs');
const html = fs.readFileSync('existing_site.html', 'utf8');

const aboutMatch = html.match(/<section[^>]*id=["']about["'][^>]*>([\s\S]*?)<\/section>/i);
if (aboutMatch) {
  console.log('--- RAW ABOUT SECTION ---');
  console.log(aboutMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
}

const contactMatch = html.match(/<section[^>]*id=["']contact["'][^>]*>([\s\S]*?)<\/section>/i);
if (contactMatch) {
  console.log('--- RAW CONTACT SECTION ---');
  console.log(contactMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
}

// Check navbar in existing site
const navMatch = html.match(/<nav[^>]*>([\s\S]*?)<\/nav>/i);
if (navMatch) {
  console.log('--- RAW NAVBAR ---');
  console.log(navMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
}
