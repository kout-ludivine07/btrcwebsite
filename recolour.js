/* ================================================
   BTRC - Brand recolour (green main, yellow accent, blue secondary,
   white and black neutrals). Run once from the project root:
        node recolour.js
   Undo with:  git restore css/
   ================================================ */
const fs = require('fs');
const path = require('path');

const CSS = path.join(__dirname, 'css');
const MARK = '/* ===== BTRC brand additions ===== */';

const TOKENS = `/* Colors - BTRC brand: green main, yellow accent, blue secondary, black and white neutrals */
    --primary: #14633B;
    --primary-dark: #0D4A2B;
    --primary-light: #1C8250;
    --secondary: #ffffff;
    --neutral: #F3F8F5;
    --neutral-dark: #DDE8E1;
    --neutral-medium: #94a3b8;
    --accent: #1B7F4D;
    --accent-light: #1C8250;
    --accent-dark: #135F3A;
    --text-dark: #111111;
    --text-medium: #404040;
    --text-light: #595959;
    --success: #10b981;
    --error: #ef4444;
    --warning: #f59e0b;

    /* Brand extras: yellow = the one main action, blue = tags, links and focus */
    --white: #ffffff;
    --black: #111111;
    --brand-yellow: #F5B800;
    --brand-yellow-dark: #DDA300;
    --brand-blue: #3BA3E6;
    --brand-blue-dark: #1B6CA8;
    `;

const ADDITIONS = `
${MARK}
/* Main call to action: yellow with dark text (readable on the green hero) */
.hero .btn-primary,
.btn-yellow {
    background: var(--brand-yellow);
    border-color: var(--brand-yellow);
    color: var(--black);
}
.hero .btn-primary:hover,
.btn-yellow:hover {
    background: var(--brand-yellow-dark);
    border-color: var(--brand-yellow-dark);
    color: var(--black);
    box-shadow: 0 4px 14px 0 rgba(245, 184, 0, 0.4);
}

/* Tags and badges on images: blue with white text */
.news-category,
.post-category,
.project-tag,
.program-detail-badge {
    background: var(--brand-blue-dark);
    color: var(--white);
}

/* Yellow underline bars under headings */
.section-header h2::after,
.featured-projects .section-header h2::after,
.dashboard .section-header h2::after,
.footer-column h4::after {
    background: var(--brand-yellow);
}

/* Visible keyboard focus in brand blue */
a:focus-visible,
button:focus-visible {
    outline: 3px solid var(--brand-blue);
    outline-offset: 2px;
}
`;

// old indigo rgba -> brand rgba (any alpha)
const RGBA = [
  [/rgba\(\s*79\s*,\s*70\s*,\s*229\s*,/g, 'rgba(20, 99, 59,'],     // primary green
  [/rgba\(\s*99\s*,\s*102\s*,\s*241\s*,/g, 'rgba(28, 130, 80,'],   // light green
  [/rgba\(\s*129\s*,\s*140\s*,\s*248\s*,/g, 'rgba(59, 163, 230,']  // sky blue
];

function edit(file, fn) {
  const full = path.join(CSS, file);
  if (!fs.existsSync(full)) { console.log('skip ' + file + ' (not found)'); return; }
  const raw = fs.readFileSync(full, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const out = fn(raw.replace(/\r\n/g, '\n'), file);
  fs.writeFileSync(full, out.replace(/\n/g, eol));
}

function recolourRgba(text, file) {
  let n = 0;
  RGBA.forEach(([re, to]) => { text = text.replace(re, () => { n++; return to; }); });
  console.log(file + ': ' + n + ' indigo glow/shadow values recoloured');
  return text;
}

edit('style.css', (text, file) => {
  if (text.includes(MARK)) { console.log('Already recoloured - nothing changed.'); process.exit(0); }
  const re = /\/\* Colors - Vivid Indigo Palette \*\/[\s\S]*?(?=\n\s*\/\* Typography \*\/)/;
  if (!re.test(text)) throw new Error('Could not find the colour block in css/style.css - nothing changed.');
  text = text.replace(re, () => TOKENS);
  text = recolourRgba(text, file);
  if (!text.includes(MARK)) text = text.replace(/\s*$/, '\n') + ADDITIONS;
  return text;
});
edit('animations.css', recolourRgba);
edit('responsive.css', recolourRgba);
edit('admin.css', recolourRgba);

// leftover check
const left = new Set();
fs.readdirSync(CSS).filter(f => f.endsWith('.css')).forEach(f => {
  const t = fs.readFileSync(path.join(CSS, f), 'utf8');
  (t.match(/#[0-9a-fA-F]{6}\b/g) || []).forEach(h => left.add(f + ' ' + h.toUpperCase()));
});
console.log('\nHex colours still written directly in the CSS (review any that look indigo or purple):');
console.log([...left].filter(x => !/#(14633B|0D4A2B|1C8250|FFFFFF|F3F8F5|DDE8E1|94A3B8|1B7F4D|135F3A|111111|404040|595959|10B981|EF4444|F59E0B|3BA3E6|1B6CA8|F5B800|DDA300)/.test(x)).join('\n') || '(none)');
console.log('\nDone. Open each page, then commit.');
