/* ================================================
   BTRC - ONE-TIME migration (run once, then delete this file)
   Splits the 7 public pages into:
     layout/head.html, layout/header.html, layout/footer.html
     src/<page>.html   (page-specific content only)
   Then run: node build.js
   ================================================ */
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PAGES = ['index', 'about', 'research', 'projects', 'programs', 'news', 'contact'];
const rd = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8').replace(/\r\n/g, '\n');
const wr = (name, text) => {
  fs.mkdirSync(path.dirname(path.join(ROOT, name)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, name), text);
};

if (fs.existsSync(path.join(ROOT, 'src'))) {
  console.error('src/ already exists - migration was already run. Stopping.');
  process.exit(1);
}

const NAV_RE = /(?:[ \t]*<!--[^>]*Navigation[^>]*-->\s*)?<nav class="navbar">[\s\S]*?<\/nav>/;
const FOOT_RE = /(?:[ \t]*<!--[^>]*Footer[^>]*-->\s*)?<footer class="footer">[\s\S]*?<\/footer>/;

// ---- 1. shared parts, taken from pages that have clean markup ----
const research = rd('research.html');
const projects = rd('projects.html');

let head = research.match(/<head>[\s\S]*?<\/head>/)[0]
  .replace(/<title>[\s\S]*?<\/title>/, '<title>{{title}}</title>')
  .replace(/(<meta name="description" content=")[^"]*(")/, '$1{{description}}$2');

let header = research.match(NAV_RE)[0].replace(/ class="active"/g, '');
PAGES.forEach((p) => {
  header = header.split('<a href="' + p + '.html">').join('<a href="' + p + '.html"{{active:' + p + '}}>');
});

let footer = projects.match(FOOT_RE)[0].replace(/&copy;\s*\d{4}/, '&copy; {{year}}');

wr('layout/head.html', head + '\n');
wr('layout/header.html', header.replace(/^\s*\n/, '') + '\n');
wr('layout/footer.html', footer.replace(/^\s*\n/, '') + '\n');

// ---- 2. page sources ----
PAGES.forEach((p) => {
  let text = rd(p + '.html');
  text = text.replace(/^[\s\S]*?(?=<!DOCTYPE)/i, ''); // removes stray text before <!DOCTYPE (e.g. the "d" in index.html)
  let title, description, middle, tail;

  const hasStructure = /<head>/.test(text) && NAV_RE.test(text) && FOOT_RE.test(text);
  if (hasStructure || /<head>/.test(text)) {
    title = (text.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
    description = (text.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  }

  if (hasStructure) {
    const navEnd = text.search(NAV_RE) + text.match(NAV_RE)[0].length;
    const footMatch = text.match(FOOT_RE);
    const footStart = text.search(FOOT_RE);
    middle = text.slice(navEnd, footStart).replace(/^\n+/, '').replace(/\s+$/, '') + '\n\n';
    tail = text.slice(footStart + footMatch[0].length).replace(/^\n+/, '');
  } else {
    // page lost its head/nav/footer (about.html): keep the content, rebuild the wrapper
    console.warn('! ' + p + '.html has no head/nav/footer - wrapping its content with the shared layout.');
    title = title || 'About Us | Bamenda Technological Research Center';
    description = description || 'Learn about the mission, vision and team behind BTRC.';
    const cut = text.search(/[ \t]*<!--\s*JavaScript Files\s*-->|<script/);
    middle = text.slice(0, cut).replace(/^\s+/, '').replace(/\s+$/, '') + '\n\n';
    tail = text.slice(cut).replace(/^\n+/, '');
  }

  const source =
    '<!DOCTYPE html>\n<html lang="en">\n' +
    '{{> head title="' + title + '" description="' + description + '"}}\n<body>\n' +
    '{{> header}}\n\n' + middle +
    '{{> footer}}\n\n' + tail;
  wr('src/' + p + '.html', source);
  console.log('src/' + p + '.html');
});

console.log('\nMigration done. Next: node build.js');
