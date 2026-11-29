const fs = require('fs');
const html = fs.readFileSync('existing_site.html', 'utf8');

// Extract links
const linkRegex = /href=["']([^"']+)["']/g;
const links = [];
let match;
while ((match = linkRegex.exec(html)) !== null) {
  links.push(match[1]);
}
console.log('=== UNIQUE LINKS ===');
console.log([...new Set(links)]);

// Look for About section / text
console.log('\n=== HEADINGS ===');
const hRegex = /<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi;
let hMatch;
while ((hMatch = hRegex.exec(html)) !== null) {
  const clean = hMatch[1].replace(/<[^>]+>/g, '').trim();
  if (clean) console.log(clean);
}

// Search for Contact information: phone, email, address
console.log('\n=== POTENTIAL CONTACT INFO ===');
const emails = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
console.log('Emails:', [...new Set(emails)]);

const phones = html.match(/(\+?\d[\d\s-]{8,}\d)/g) || [];
console.log('Phones:', [...new Set(phones)]);

// Search for chunks mentioning "about", "contact", "acharya", "karthik"
console.log('\n=== PARAGRAPHS / CHUNKS ===');
const pRegex = /<p[^>]*>(.*?)<\/p>/gi;
let pMatch;
while ((pMatch = pRegex.exec(html)) !== null) {
  const clean = pMatch[1].replace(/<[^>]+>/g, '').trim();
  if (clean.length > 30) {
    console.log('- ' + clean);
  }
}
