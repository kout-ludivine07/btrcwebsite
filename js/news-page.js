/* ================================================
   BTRC - News Page
   Renders news cards, newest first. The newest story is shown as a
   large "Latest" card. All text and links are escaped before use.
   With more than 8 stories it adds search, category chips and
   "Show more" (see js/list-tools.js). "Read More" only appears
   when the story has a link.
   ================================================ */
document.addEventListener('DOMContentLoaded', async function () {
    var grid = document.getElementById('news-grid');
    if (!grid) return;
    var esc = BTRCStore.esc;

    var news = await BTRCStore.getCollection('news');
    if (news.length === 0) {
        grid.innerHTML = '<p class="empty-state">No news available yet. Check back soon.</p>';
        return;
    }

    // Newest first; stories with a missing or invalid date go last
    function when(n) { var t = Date.parse(n.date); return isNaN(t) ? -Infinity : t; }
    news = news.slice().sort(function (a, b) {
        var x = when(a), y = when(b);
        return x === y ? 0 : (y > x ? 1 : -1);
    });

    function catOf(n) { return String(n.category || '').trim(); }

    function buildCard(n, ctx) {
        var title = n.title || 'News';
        var img = n.image
            ? '<img src="' + esc(BTRCStore.safeUrl(n.image, '')) + '" alt="' + esc(title) + '" loading="lazy">'
            : '<span>' + esc(title) + '</span>';

        var link = BTRCStore.safeUrl(n.link, '');
        var readBtn = '';
        if (link) {
            var external = /^https?:/i.test(link);
            readBtn = '<a href="' + esc(link) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') +
                      ' class="btn btn-outline">Read More</a>';
        }

        var latest = !ctx.filtering && ctx.index === 0 && ctx.total >= 3;
        var author = n.author
            ? '<span><svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' + esc(n.author) + '</span>'
            : '';

        return '<div class="post-card reveal' + (latest ? ' post-card-featured' : '') + '">' +
            '<div class="post-image">' + img + (catOf(n) ? '<span class="post-category">' + esc(catOf(n)) + '</span>' : '') + '</div>' +
            '<div class="post-content">' +
            '<div class="post-meta"><span>' +
            '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
            esc(BTRCStore.formatDate(n.date)) + '</span>' + author + '</div>' +
            (latest ? '<span class="px-badge">Latest</span>' : '') +
            '<h3>' + esc(title) + '</h3><p>' + esc(n.summary || '') + '</p>' + readBtn +
            '</div></div>';
    }

    BTRCList.mount({
        grid: grid,
        items: news,
        buildCard: buildCard,
        categoryOf: catOf,
        searchText: function (n) { return (n.title || '') + ' ' + (n.summary || '') + ' ' + catOf(n) + ' ' + (n.author || ''); },
        noun: { one: 'story', many: 'stories' },
        searchLabel: 'Search news',
        emptyMessage: 'No stories match. Try another word or category.',
        afterRender: function (g, animate) {
            g.querySelectorAll('.reveal').forEach(function (el, i) {
                if (animate) setTimeout(function () { el.classList.add('active'); }, i * 100);
                else el.classList.add('active');
            });
        }
    });
});
