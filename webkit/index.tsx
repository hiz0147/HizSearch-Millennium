export default async function WebkitMain() {
    const HIZ_URL = 'https://hizsearch.pages.dev';
    const BTN_ID = 'hizsearch-btn';

    function getAppId() {
        const match = window.location.pathname.match(/\/app\/(\d+)/)
            || window.location.href.match(/\/app\/(\d+)/);
        return match ? match[1] : null;
    }

    function openHiz(appId) {
        window.location.href = `${HIZ_URL}/?q=${appId}`;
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
        document.querySelectorAll('[data-rfd-draggable-id^="WishlistItem-"][data-hiz]')
            .forEach((row) => row.removeAttribute('data-hiz'));
    }

    let wishlistTimer = null;
    let wishlistObserver: MutationObserver | null = null;

    function scanWishlist() {
        const rows = document.querySelectorAll('[data-rfd-draggable-id^="WishlistItem-"]');
        rows.forEach((row) => {
            if (row.hasAttribute('data-hiz')) return;
            const appId = getWishlistAppId(row);
            if (!appId) return;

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
            row.setAttribute('data-hiz', '');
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