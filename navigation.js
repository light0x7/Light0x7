(() => {
    const main = document.querySelector('.page-shell');
    const pageViews = Array.from(document.querySelectorAll('[data-page-view]'));
    const pageLinks = Array.from(document.querySelectorAll('.bottom-nav [data-page]'));
    const projectIndex = document.querySelector('[data-project-index]');
    const projectDetails = Array.from(document.querySelectorAll('[data-project-detail]'));
    const projectBackButtons = Array.from(document.querySelectorAll('[data-project-back]'));

    if (!main || pageViews.length === 0 || pageLinks.length === 0) {
        return;
    }

    let activePage = '';
    let activeProject = '';

    const animateIn = (element, enabled) => {
        element.classList.remove('is-entering');
        if (!enabled) {
            return;
        }

        window.requestAnimationFrame(() => {
            element.classList.add('is-entering');
            window.setTimeout(() => element.classList.remove('is-entering'), 260);
        });
    };

    const setPage = (pageId, options) => {
        const settings = options || {};
        const nextPage = pageViews.find((page) => page.dataset.pageView === pageId);
        if (!nextPage) {
            return false;
        }

        activePage = pageId;
        activeProject = '';
        main.classList.remove('project-wide');
        if (projectIndex) {
            projectIndex.hidden = false;
        }
        projectDetails.forEach((detail) => {
            detail.hidden = true;
            detail.classList.remove('is-entering');
        });
        pageViews.forEach((page) => {
            page.hidden = page !== nextPage;
            page.classList.remove('is-entering');
        });
        pageLinks.forEach((link) => {
            if (link.dataset.page === pageId) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });

        const heading = nextPage.querySelector('h1');
        document.title = pageId === 'home'
            ? 'Light — Overview'
            : `Light — ${heading ? heading.textContent.trim() : pageId}`;
        animateIn(nextPage, settings.animate !== false);

        if (settings.updateHistory) {
            window.history.pushState(null, '', `#${pageId}`);
        }
        if (settings.scroll !== false) {
            window.scrollTo(0, 0);
        }
        return true;
    };

    const showProject = (projectId, options) => {
        const settings = options || {};
        const detail = projectDetails.find((item) => item.dataset.projectDetail === projectId);
        if (!detail || !setPage('projects', { animate: false, scroll: false })) {
            return false;
        }

        activeProject = projectId;
        const heading = detail.querySelector('h2');
        document.title = `Light — ${heading ? heading.textContent.trim() : 'Project'}`;
        if (projectIndex) {
            projectIndex.hidden = true;
        }
        detail.hidden = false;
        main.classList.add('project-wide');
        animateIn(detail, settings.animate !== false);
        if (settings.updateHistory) {
            window.history.pushState(null, '', `#projects/${projectId}`);
        }
        window.scrollTo(0, 0);
        return true;
    };

    const showProjectIndex = (options) => {
        const settings = options || {};
        if (activePage !== 'projects') {
            return setPage('projects', settings);
        }

        activeProject = '';
        document.title = 'Light — Projects';
        main.classList.remove('project-wide');
        if (projectIndex) {
            projectIndex.hidden = false;
            animateIn(projectIndex, settings.animate !== false);
        }
        projectDetails.forEach((detail) => {
            detail.hidden = true;
            detail.classList.remove('is-entering');
        });
        if (settings.updateHistory) {
            window.history.pushState(null, '', '#projects');
        }
        window.scrollTo(0, 0);
        return true;
    };

    projectBackButtons.forEach((button) => {
        button.addEventListener('click', (event) => {
            event.preventDefault();
            showProjectIndex({ updateHistory: true });
        });
    });

    const renderLocation = () => {
        const match = window.location.hash.match(/^#(home|projects|experience|hackathons|blogs)(?:\/([a-z0-9-]+))?$/i);
        if (!match) {
            setPage('home', { animate: false, scroll: false });
            return;
        }

        const pageId = match[1].toLowerCase();
        if (pageId === 'projects' && match[2]) {
            if (!showProject(match[2].toLowerCase(), { animate: false })) {
                setPage('projects', { animate: false, scroll: false });
            }
            return;
        }

        setPage(pageId, { animate: false, scroll: false });
    };

    document.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) {
            return;
        }

        const pageLink = event.target.closest('.bottom-nav [data-page]');
        if (pageLink) {
            event.preventDefault();
            setPage(pageLink.dataset.page, { updateHistory: true });
            return;
        }

        const projectLink = event.target.closest('[data-project-open]');
        if (projectLink) {
            showProject(projectLink.dataset.projectOpen, { updateHistory: true });
            return;
        }

    });

    window.addEventListener('popstate', renderLocation);
    window.addEventListener('hashchange', renderLocation);
    renderLocation();
})();
