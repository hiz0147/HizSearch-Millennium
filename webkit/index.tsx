export default async function WebkitMain() {
    const HIZ_URL = 'https://hizsearch.pages.dev';
    const BTN_ID = 'hizsearch-btn';
    const APPID_ATTR = 'data-hiz-appid';

    function getAppId() {
        const match = window.location.pathname.match(/\/app\/(\d+)/)
            || window.location.href.match(/\/app\/(\d+)/);
        return match ? match[1] : null;
    }

    function hizUrl(appId: string) {
        return `${HIZ_URL}/?q=${appId}`;
    }

    function openHiz(appId: string) {
        window.location.href = hizUrl(appId);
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
        const appId = getAppId();
        if (!appId) return;

        const existing = document.getElementById(BTN_ID);
        if (existing) {
            // Steam can swap which app the page shows without a reload, which
            // would otherwise strand a button pointing at the previous game.
            if (existing.getAttribute(APPID_ATTR) === appId) return;
            existing.remove();
        }

        const target = findTarget();
        if (!target) return;

        const btn = document.createElement('a');
        btn.id = BTN_ID;
        btn.className = 'btnv6_blue_hoverfade btn_medium';
        // A real href lets middle-click and ctrl-click open a new tab; the
        // handler below still sends a plain left click to the same tab.
        btn.href = hizUrl(appId);
        btn.title = 'Open in HizSearch';
        btn.setAttribute(APPID_ATTR, appId);
        btn.style.cssText = 'display:inline-flex!important;align-items:center!important;margin-right:6px!important;';

        const span = document.createElement('span');
        span.textContent = 'HizSearch';
        btn.appendChild(span);

        btn.addEventListener('click', (e) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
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

    const MENU_ATTR = 'data-hiz-menu';
    let pendingAppId: string | null = null;
    let menuTimer = null;

    function addMenuOption(tip: Element) {
        if (tip.querySelector('[' + MENU_ATTR + ']')) return;

        const opt = document.createElement('div');
        opt.className = 'option';
        opt.setAttribute(MENU_ATTR, '');
        opt.textContent = 'HizSearch';
        opt.style.cursor = 'pointer';
        opt.addEventListener('click', () => {
            if (pendingAppId) openHiz(pendingAppId);
            try {
                const t: any = tip;
                if (t.hidePopover) t.hidePopover();
            } catch (_) {}
        });
        tip.appendChild(opt);
    }

    function injectMenuOption() {
        document.querySelectorAll('.ds_options_tooltip').forEach(addMenuOption);
    }

    function initCapsuleMenu() {
        document.addEventListener('click', (e) => {
            const el = e.target as Element | null;
            const cap = el ? el.closest('[data-ds-appid]') : null;
            if (cap) pendingAppId = cap.getAttribute('data-ds-appid');
        }, true);

        const menuObserver = new MutationObserver(() => {
            clearTimeout(menuTimer);
            menuTimer = setTimeout(injectMenuOption, 50);
        });
        if (document.body) {
            menuObserver.observe(document.body, { childList: true, subtree: true });
        }
        injectMenuOption();
    }

    if (location.hostname === 'store.steampowered.com') initCapsuleMenu();

    function getWishlistAppId(row: Element) {
        const drag = row.getAttribute('data-rfd-draggable-id') || '';
        const m = drag.match(/^WishlistItem-(\d+)-/);
        if (m) return m[1];
        const link = row.querySelector('a[href*="/app/"]');
        if (link) {
            const m2 = (link.getAttribute('href') || '').match(/\/app\/(\d+)/);
            if (m2) return m2[1];
        }
        return null;
    }

    function findActionPriceLink(row: Element) {
        const links = Array.from(row.querySelectorAll('a[href*="/app/"]'));
        for (let i = links.length - 1; i >= 0; i--) {
            const link = links[i];
            if (link.querySelector('img')) continue;
            if (link.parentElement && link.parentElement.querySelector('button')) return link;
        }
        return null;
    }

    function getNonImageAppLink(row: Element) {
        const links = Array.from(row.querySelectorAll('a[href*="/app/"]'));
        for (let i = 0; i < links.length; i++) {
            if (!links[i].querySelector('img')) return links[i];
        }
        return null;
    }

    function buildWishlistButton(appId: string) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hizsearch-btn';
        btn.setAttribute(APPID_ATTR, appId);
        btn.style.cssText =
            'cursor:pointer;' +
            'padding:0 21px;height:32px;' +
            'background:#67C1F5CC;color:#fff;' +
            'border-radius:2px;text-align:center;' +
            'font-family:"Motiva Sans",sans-serif;' +
            'font-size:14px;display:inline-flex;align-items:center;gap:4px;' +
            'line-height:32px;border:0;position:relative;' +
            'flex-shrink:0;margin:0 3px 0 0;' +
            'transition:all 0.2s ease;' +
            'user-select:none;';

        const label = document.createElement('span');
        label.textContent = 'HizSearch';
        btn.appendChild(label);

        btn.addEventListener('mouseenter', () => {
            btn.style.background = 'linear-gradient(-60deg, #417a9b 5%, #67c1f5 95%)';
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.background = '#67C1F5CC';
        });
        btn.addEventListener('click', () => {
            openHiz(appId);
        });

        return btn;
    }

    function cleanWishlist() {
        document.querySelectorAll('.hizsearch-btn').forEach((btn) => btn.remove());
    }

    let wishlistTimer = null;
    let wishlistObserver: MutationObserver | null = null;

    function scanWishlist() {
        const rows = document.querySelectorAll('[data-rfd-draggable-id^="WishlistItem-"]');
        rows.forEach((row) => {
            const appId = getWishlistAppId(row);
            if (!appId) return;

            // The wishlist is virtualised: React recycles row elements and
            // rebuilds their children. A marker on the row outlives both, so it
            // left rows either permanently button-less or showing a button for
            // whichever game the row held previously. Key off the button.
            const existing = row.querySelector('.hizsearch-btn');
            if (existing) {
                if (existing.getAttribute(APPID_ATTR) === appId) return;
                existing.remove();
            }

            const priceLink = findActionPriceLink(row);
            const btn = buildWishlistButton(appId);
            if (priceLink) {
                const box = priceLink.parentElement;
                if (box?.parentElement) box.parentElement.insertBefore(btn, box);
            } else {
                const titleLink = getNonImageAppLink(row);
                if (!titleLink) return;
                titleLink.parentElement?.insertBefore(btn, titleLink.nextSibling);
            }
        });
    }

    function renderWishlist() {
        cleanWishlist();
        scanWishlist();

        if (wishlistObserver) wishlistObserver.disconnect();
        wishlistObserver = new MutationObserver(() => {
            clearTimeout(wishlistTimer);
            wishlistTimer = setTimeout(scanWishlist, 100);
        });
        if (document.body) {
            wishlistObserver.observe(document.body, { childList: true, subtree: true });
        }
    }

    if (location.hostname === 'store.steampowered.com' && /\/wishlist\//.test(location.pathname)) {
        renderWishlist();
    }
}