const fs = require('node:fs');

const files = [
  'weather-dashboard/index.html',
  'world-clock/index.html'
];

let failed = false;
for (const file of files) {
  if (!fs.existsSync(file)) {
    console.error(`Missing: ${file}`);
    failed = true;
  } else {
    const source = fs.readFileSync(file, 'utf8');
    if (!source.includes('<!doctype html>') || !source.includes('</html>')) {
      console.error(`Invalid HTML: ${file}`);
      failed = true;
    } else {
      console.log(`PASS: ${file}`);
    }
  }
}

if (failed) process.exit(1);
console.log('ALL WEATHER/CLOCK FILE CHECKS PASSED');
