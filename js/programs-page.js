/* ================================================
   BTRC - Programs Page
   - Renders program cards (all text and links are escaped).
   - With more than 8 programs it adds a search box, category chips
     and a "Show more" button. 
   - Optional fields on a program (set in data/db.json for now):
       category: "Training"      
       featured: true            
   - "Apply Now" opens the program's applyLink; plain links to the
     contact page open the contact form with the program pre-filled.
   ================================================ */
(function () {
    var THRESHOLD = 2; 
    var PAGE = 3; 

    function esc(value) { return BTRCStore.esc(value); }
    function categoryOf(p) { return (p.category && String(p.category).trim()) || ''; }
    function isFeatured(p) { return p.featured === true || p.featured === 'true'; }
    function sumField(list, field) {
        return list.reduce(function (total, p) {
            var n = parseInt(p[field], 10);
            return total + (isNaN(n) || n < 0 ? 0 : n);
        }, 0);
    }
    
    function setStat(id, value) {
        var el = document.getElementById(id);
        if (!el) return;
        el.setAttribute('data-target', value);
        var section = document.querySelector('.stats');
        if (section && section.getBoundingClientRect().top < window.innerHeight - 100) {
            el.textContent = value;
        }
    }

    function getCategories(list) {
        var seen = {}, out = [], any = false;
        list.forEach(function (p) {
            if (categoryOf(p)) any = true;
            var c = categoryOf(p) || 'Other';
            if (!seen[c]) { seen[c] = true; out.push(c); }
        });
        return (any && out.length > 1) ? out : [];
    }
    function plain(text) {
        return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function filterPrograms(list, state) {
        var words = plain(state.query).split(/\s+/).filter(Boolean);
        return list.filter(function (p) {
            if (state.category !== 'All' && (categoryOf(p) || 'Other') !== state.category) return false;
            if (!words.length) return true;
            var text = plain((p.name || '') + ' ' + (p.description || '') + ' ' + categoryOf(p));
            return words.every(function (w) {return text.indexOf(w) > -1;});
        });
    }

    function sortPrograms(list, filtering) {
        if (filtering) return list.slice();
        return list
            .map(function (p, i) { return { p: p, i: i }; })
            .sort(function (a, b) { return (isFeatured(b.p) ? 1 : 0) - (isFeatured(a.p) ? 1 : 0) || a.i - b.i; })
            .map(function (x) { return x.p; });
    }

    function buildCard(p) {
        var name = p.name || 'Program';
        var img = p.image
            ? '<img src="' + esc(BTRCStore.safeUrl(p.image, '')) + '" alt="' + esc(name) + '" loading="lazy">'
            : '<span>' + esc(name) + '</span>';

        var link = BTRCStore.safeUrl(p.applyLink, 'contact.html');
        var external = /^https?:/i.test(link);
        if (!external && /^contact\.html$/i.test(link)) {
            link += '?type=' + (/intern/i.test(name) ? 'internship' : 'programs') +
                    '&program=' + encodeURIComponent(name);
        }
        var attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        var badge = isFeatured(p) ? '<span class="px-badge">Featured</span>' : '';

        return '<div class="program-detail-card reveal">' +
            '<div class="program-detail-image">' + img + '</div>' +
            '<div class="program-detail-content">' + badge +
            '<h3>' + esc(name) + '</h3>' +
            '<p>' + esc(p.description || '') + '</p>' +
            '<a href="' + esc(link) + '"' + attrs + ' class="btn btn-primary">Apply Now</a>' +
            '</div></div>';
    }

    window.BTRCPrograms = { filterPrograms: filterPrograms, sortPrograms: sortPrograms, getCategories: getCategories, buildCard: buildCard, THRESHOLD: THRESHOLD, PAGE: PAGE };

    document.addEventListener('DOMContentLoaded', async function () {
        var grid = document.getElementById('programs-grid');
        if (!grid) return;

        var all = await BTRCStore.getCollection('programs');
        var projects = await BTRCStore.getCollection('projects');

        setStat('stat-programs', all.length);
        setStat('stat-participants', sumField(all, 'participants'));
        setStat('stat-sessions', sumField(all, 'sessions'));
        setStat('stat-projects', projects.length);

        if (all.length === 0) {
            grid.innerHTML = '<p class="empty-state">No programs available yet. Check back soon.</p>';
            return;
        }

        var useControls = all.length > THRESHOLD;
        var state = { query: '', category: 'All', shown: useControls ? PAGE : all.length };
        var search, chips, count, more;

        if (useControls) {
            var cats = getCategories(all);
            var chipHtml = cats.length
                ? '<div class="px-chips" id="px-chips" role="group" aria-label="Filter by category">' +
                  ['All'].concat(cats).map(function (c) {
                      return '<button type="button" class="px-chip" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + '</button>';
                  }).join('') + '</div>'
                : '';
            grid.insertAdjacentHTML('beforebegin',
                '<div class="px-controls">' +
                '<label class="px-search"><span class="px-sr">Search programs</span>' +
                '<input type="search" id="px-search" placeholder="Search programs" autocomplete="off"></label>' +
                chipHtml + '<p class="px-count" id="px-count" aria-live="polite"></p></div>');
            grid.insertAdjacentHTML('afterend',
                '<div class="px-more-wrap"><button type="button" class="btn btn-outline" id="px-more"></button></div>');
            search = document.getElementById('px-search');
            chips = document.getElementById('px-chips');
            count = document.getElementById('px-count');
            more = document.getElementById('px-more');
        }

        function render(animate) {
            var filtering = state.query.trim() !== '' || state.category !== 'All';
            var list = sortPrograms(filterPrograms(all, state), filtering);
            var visible = list.slice(0, state.shown);

            grid.innerHTML = visible.length
                ? visible.map(buildCard).join('')
                : '<p class="empty-state">No programs match your search. Try another word or clear the filter.</p>';

            grid.querySelectorAll('.reveal').forEach(function (el, i) {
                if (animate) setTimeout(function () { el.classList.add('active'); }, i * 100);
                else el.classList.add('active');
            });

            if (!useControls) return;
            count.textContent = 'Showing ' + visible.length + ' of ' + list.length + ' programs';
            if (chips) {
                chips.querySelectorAll('.px-chip').forEach(function (b) {
                    b.setAttribute('aria-pressed', b.getAttribute('data-cat') === state.category ? 'true' : 'false');
                });
            }
            var left = list.length - visible.length;
            more.style.display = left > 0 ? '' : 'none';
            more.textContent = 'Show ' + Math.min(PAGE, left) + ' more';
        }

        if (useControls) {
            search.addEventListener('input', function () { state.query = search.value; state.shown = PAGE; render(false); });
            if (chips) {
                chips.addEventListener('click', function (e) {
                    var b = e.target.closest ? e.target.closest('[data-cat]') : null;
                    if (!b) return;
                    state.category = b.getAttribute('data-cat');
                    state.shown = PAGE;
                    render(false);
                });
            }
            more.addEventListener('click', function () { state.shown += PAGE; render(false); });
        }

        render(true);
    });
})();
