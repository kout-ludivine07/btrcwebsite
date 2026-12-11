/* ================================================
   BTRC - Projects Page
   Renders project cards from the BTRCStore. All text and links
   are escaped before use. Category buttons come from the data;
   with more than 8 projects it also adds search and "Show more"
   (see js/list-tools.js).
   ================================================ */
document.addEventListener('DOMContentLoaded', async function () {
    var grid = document.getElementById('projects-grid');
    if (!grid) return;
    var esc = BTRCStore.esc;

    var projects = await BTRCStore.getCollection('projects');
    if (projects.length === 0) {
        grid.innerHTML = '<p class="empty-state">No projects available yet. Check back soon.</p>';
        return;
    }

    function catOf(p) { return String(p.category || '').trim(); }

    function buildCard(p) {
        var name = p.name || 'Project';
        var catLabel = p.categoryLabel || p.category || 'Project';
        var img = p.image
            ? '<img src="' + esc(BTRCStore.safeUrl(p.image, '')) + '" alt="' + esc(name) + '" loading="lazy">'
            : '<span>' + esc(name) + '</span>';

        // No details link means no button (instead of a disabled "No Details" button)
        var link = BTRCStore.safeUrl(p.detailsLink, '');
        var detailsBtn = '';
        if (link) {
            var external = /^https?:/i.test(link);
            detailsBtn = '<a href="' + esc(link) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : '') +
                         ' class="btn btn-outline">View Details</a>';
        }

        return '<div class="project-card" data-category="' + esc(catOf(p)) + '">' +
            '<div class="project-image">' + img + '<span class="project-tag">' + esc(catLabel) + '</span></div>' +
            '<div class="project-info"><h3>' + esc(name) + '</h3><p>' + esc(p.description || '') + '</p>' + detailsBtn + '</div>' +
            '</div>';
    }

    BTRCList.mount({
        grid: grid,
        items: projects,
        buildCard: buildCard,
        categoryOf: catOf,
        categoryLabel: function (p) { return p.categoryLabel || p.category; },
        searchText: function (p) { return (p.name || '') + ' ' + (p.description || '') + ' ' + (p.categoryLabel || p.category || ''); },
        chipsContainer: document.getElementById('filter-buttons'),
        chipClass: 'filter-btn',
        activeClass: 'active',
        chipsAlways: true,
        noun: { one: 'project', many: 'projects' },
        searchLabel: 'Search projects',
        emptyMessage: 'No projects match. Try another word or category.',
        afterRender: function (g, animate) {
            if (!animate) return;
            g.querySelectorAll('.project-card').forEach(function (card, i) {
                card.style.opacity = '0';
                card.style.transform = 'translateY(20px)';
                setTimeout(function () {
                    card.style.transition = 'all 0.4s ease';
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, i * 50);
            });
        }
    });
});
