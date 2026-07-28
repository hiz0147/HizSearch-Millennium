export default async function WebkitMain() {
    const HIZ_URL = 'https://hizsearch.pages.dev';
    const BTN_ID = 'hizsearch-btn';

    function getAppId() {
        const match = window.location.pathname.match(/\/app\/(\d+)/)
            || window.location.href.match(/\/app\/(\d+)/);
        return match ? match[1] : null;
    }

    function openHiz(appId) {
        const url = `${HIZ_URL}/?q=${appId}`;
        try {
            if (window.SteamClient?.System?.OpenInDefaultBrowser) {
                window.SteamClient.System.OpenInDefaultBrowser(url);
                return;
            }
        } catch (_) {}
        window.location.href = `steam://openurl_external/${url}`;
    }

    function findTarget() {
        const otherSite = document.querySelector('.apphub_OtherSiteInfo');
        if (otherSite) return { parent: otherSite, before: otherSite.firstChild };

        const hubLink = document.querySelector('a.btnv6_blue_hoverfade[href*="steamcommunity.com/app/"]')
            || Array.from(document.querySelectorAll('a.btnv6_blue_hoverfade')).find(
                (a) => /community hub/i.test(a.textContent || '')
            );
        if (hubLink?.parentElement) {
            return { parent: hubLink.parentElement, before: hubLink };
        }

        const queue = document.querySelector('#queueActionsCtn, .queue_actions_ctn');
        if (queue) return { parent: queue, before: queue.firstChild };

        return null;
    }

    function injectButton() {
        if (document.getElementById(BTN_ID)) return;

        const appId = getAppId();
        if (!appId) return;

        const target = findTarget();
        if (!target) return;

        const btn = document.createElement('a');
        btn.id = BTN_ID;
        btn.className = 'btnv6_blue_hoverfade btn_medium';
        btn.href = '#';
        btn.title = 'Open in HizSearch';
        btn.style.cssText = 'display:inline-flex!important;align-items:center!important;margin-right:6px!important;';

        const span = document.createElement('span');
        span.textContent = 'HizSearch';
        btn.appendChild(span);

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openHiz(appId);
        });

        target.parent.insertBefore(btn, target.before);
    }

    let debounceTimer = null;
    function scheduleInject() {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(injectButton, 100);
    }

    const observer = new MutationObserver(scheduleInject);
    if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectButton);
    } else {
        injectButton();
    }
}