/* ================================================
   BTRC - Shared list helper (js/list-tools.js)
   Adds search, category chips and "Show more" to a grid of cards.
   Used by the Projects and News pages.
     - Search and "Show more" appear only when there are more than
       `threshold` items (default 8).
     - Category chips appear when there are 2+ categories (always
       when chipsAlways is true, otherwise only above the threshold).
   Search ignores capitals and accents, and every word typed must
   appear somewhere in the item's text (any order).
   ================================================ */
(function () {
    // Lower-case and remove accents, so "developpement" finds "Développement"
    function plain(text) {
        return String(text == null ? '' : text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    var ALL = '__all__';

    function mount(o) {
        var esc = BTRCStore.esc;
        var items = o.items || [];
        var grid = o.grid;
        var threshold = o.threshold == null ? 8 : o.threshold;
        var pageSize = o.pageSize || 6;
        var big = items.length > threshold;
        var noun = o.noun || { one: 'item', many: 'items' };
        var state = { query: '', category: ALL, shown: big ? pageSize : items.length };

        function catOf(it) { return o.categoryOf ? o.categoryOf(it) : ''; }

        // Categories in order of first appearance
        var cats = [], labels = {};
        items.forEach(function (it) {
            var c = catOf(it);
            if (c && !Object.prototype.hasOwnProperty.call(labels, c)) {
                labels[c] = o.categoryLabel ? o.categoryLabel(it) : c;
                cats.push(c);
            }
        });

        var chipBox = o.chipsContainer || null;
        var useChips = cats.length > 1 && (big || (o.chipsAlways && (chipBox || big)));
        var chipClass = o.chipClass || 'px-chip';
        var search, count, more, chipsEl;

        if (big) {
            var label = o.searchLabel || 'Search';
            grid.insertAdjacentHTML('beforebegin',
                '<div class="px-controls">' +
                '<label class="px-search"><span class="px-sr">' + esc(label) + '</span>' +
                '<input type="search" id="px-search" placeholder="' + esc(label) + '" autocomplete="off"></label>' +
                (useChips && !chipBox ? '<div class="px-chips" id="px-chips" role="group" aria-label="Filter by category"></div>' : '') +
                '<p class="px-count" id="px-count" aria-live="polite"></p></div>');
            grid.insertAdjacentHTML('afterend',
                '<div class="px-more-wrap"><button type="button" class="btn btn-outline" id="px-more"></button></div>');
            search = document.getElementById('px-search');
            count = document.getElementById('px-count');
            more = document.getElementById('px-more');
        }

        if (useChips) {
            chipsEl = chipBox || document.getElementById('px-chips');
            chipsEl.innerHTML = [[ALL, 'All']].concat(cats.map(function (c) { return [c, labels[c]]; }))
                .map(function (pair) {
                    return '<button type="button" class="' + esc(chipClass) + '" data-cat="' + esc(pair[0]) +
                           '" aria-pressed="false">' + esc(pair[1]) + '</button>';
                }).join('');
        }

        function render(animate) {
            var filtering = state.query.trim() !== '' || state.category !== ALL;
            var words = plain(state.query).split(/\s+/).filter(Boolean);
            var list = items.filter(function (it) {
                if (state.category !== ALL && catOf(it) !== state.category) return false;
                if (!words.length) return true;
                var text = plain(o.searchText(it));
                return words.every(function (w) { return text.indexOf(w) > -1; });
            });
            if (o.sort) list = o.sort(list, filtering);
            var visible = list.slice(0, state.shown);

            grid.innerHTML = visible.length
                ? visible.map(function (it, i) {
                    return o.buildCard(it, { index: i, filtering: filtering, total: items.length });
                }).join('')
                : '<p class="empty-state">' + esc(o.emptyMessage || 'Nothing found.') + '</p>';
            if (o.afterRender) o.afterRender(grid, animate);

            if (chipsEl) {
                chipsEl.querySelectorAll('[data-cat]').forEach(function (b) {
                    var on = b.getAttribute('data-cat') === state.category;
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                    if (o.activeClass) b.classList.toggle(o.activeClass, on);
                });
            }
            if (!big) return;
            count.textContent = 'Showing ' + visible.length + ' of ' + list.length + ' ' + (list.length === 1 ? noun.one : noun.many);
            var left = list.length - visible.length;
            more.style.display = left > 0 ? '' : 'none';
            more.textContent = 'Show ' + Math.min(pageSize, left) + ' more';
        }

        if (search) search.addEventListener('input', function () { state.query = search.value; state.shown = pageSize; render(false); });
        if (more) more.addEventListener('click', function () { state.shown += pageSize; render(false); });
        if (chipsEl) {
            chipsEl.addEventListener('click', function (e) {
                var b = e.target.closest ? e.target.closest('[data-cat]') : null;
                if (!b) return;
                state.category = b.getAttribute('data-cat');
                state.shown = big ? pageSize : items.length;
                render(false);
            });
        }
        render(true);
    }

    window.BTRCList = { mount: mount, plain: plain };
})();
