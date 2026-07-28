export default async function WebkitMain() {
    console.log('[HizSearch] Webkit module started.');

    const HIZ_URL = 'https://hizsearch.pages.dev';
    const ROOT_ID = 'hizsearch-root';
    const STYLE_ID = 'hizsearch-style';
    const SETTINGS_ID = 'hizsearch-settings';
    const SETTINGS_STYLE_ID = 'hizsearch-settings-style';
    const STORAGE_KEY = 'hizsearch_settings';
    const FS = '-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif';

    const PLACE_OPTIONS = [
        { id: 'floating-right', label: 'Floating Right' },
        { id: 'floating-left', label: 'Floating Left' },
        { id: 'other-site-info', label: 'Community Hub area' },
        { id: 'left-of-cart', label: 'Left of Add to Cart' },
        { id: 'below-dev-pub', label: 'Below Developer/Publisher' }
    ];

    const SITE_PLACES = [
        { id: 'other-site-info', selector: '.apphub_OtherSiteInfo', method: 'append' },
        { id: 'left-of-cart', selector: '.game_purchase_action', method: 'prependWrap', wrapperClass: 'game_purchase_action_bg' },
        { id: 'below-dev-pub', selector: '.glance_ctn_responsive_left', method: 'append' }
    ];

    let lastHref = window.location.href;
    let lastRenderKey = '';

    function getAppId() {
        const match = window.location.pathname.match(/\/app\/(\d+)/)
            || window.location.href.match(/\/app\/(\d+)/);
        return match ? match[1] : null;
    }

    function loadSettings() {
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            return {
                place_store: parsed.place_store || 'other-site-info',
                showIcon: parsed.showIcon !== false,
                newTab: parsed.newTab !== false
            };
        } catch (_) {
            return {
                place_store: 'other-site-info',
                showIcon: true,
                newTab: true
            };
        }
    }

    function saveSettings(next) {
        const merged = { ...loadSettings(), ...next };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
    }

    function openHiz(appId, newTab) {
        const url = `${HIZ_URL}/?q=${appId}`;
        if (!newTab) {
            window.location.href = url;
            return;
        }

        try {
            if (window.SteamClient?.System?.OpenInDefaultBrowser) {
                window.SteamClient.System.OpenInDefaultBrowser(url);
                return;
            }
        } catch (_) {
            // Fall back to Steam external URL handler below.
        }
        window.location.href = `steam://openurl_external/${url}`;
    }

    function getPlace(placeId) {
        return SITE_PLACES.find((place) => place.id === placeId) || null;
    }

    function clean() {
        const root = document.getElementById(ROOT_ID);
        if (root) {
            const parent = root.parentNode;
            root.remove();
            if (parent?.nodeType === 1 && parent.getAttribute('data-hizwrap') === '') {
                parent.remove();
            }
        }

        const style = document.getElementById(STYLE_ID);
        if (style) style.remove();
    }

    function closeSettings() {
        const settings = document.getElementById(SETTINGS_ID);
        if (settings) settings.remove();
    }

    function ensureSettingsStyles() {
        if (document.getElementById(SETTINGS_STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = SETTINGS_STYLE_ID;
        style.textContent = [
            '#hizsearch-settings{all:initial;position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);}',
            '#hizsearch-settings .hiz-panel{all:initial;display:block;background:#111;padding:14px;width:240px;border-radius:8px;font-family:' + FS + ';font-size:13px;color:#e5e7eb;}',
            '#hizsearch-settings h1{font-family:' + FS + ';font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#6b7280;margin:0 0 10px;}',
            '#hizsearch-settings .hiz-section{font-family:' + FS + ';font-weight:400;color:#e5e7eb;margin-bottom:10px;}',
            '#hizsearch-settings .hiz-section:last-child{margin-bottom:0;}',
            '#hizsearch-settings label{font-family:' + FS + ';font-weight:400;color:#e5e7eb;display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:6px;cursor:pointer;}',
            '#hizsearch-settings input{font-family:' + FS + ';font-weight:400;color:#e5e7eb;}',
            '#hizsearch-settings input[type="radio"],#hizsearch-settings input[type="checkbox"]{accent-color:#10b981;margin:0;flex-shrink:0;}',
            '#hizsearch-settings .hiz-place-label{font-family:' + FS + ';font-size:10px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;padding:4px 10px;}',
            '#hizsearch-settings hr{border:none;border-top:1px solid rgba(255,255,255,0.08);margin:8px 0;}',
            '#hizsearch-settings .hiz-close{font-family:' + FS + ';width:100%;padding:7px;border-radius:6px;background:#1a1a2e;color:#e5e7eb;border:1px solid rgba(255,255,255,0.1);font-size:13px;cursor:pointer;text-align:center;}'
        ].join('');
        document.head.appendChild(style);
    }

    function openSettings() {
        const existing = document.getElementById(SETTINGS_ID);
        if (existing) {
            existing.remove();
            return;
        }

        ensureSettingsStyles();
        const settings = loadSettings();
        const overlay = document.createElement('div');
        overlay.id = SETTINGS_ID;
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) overlay.remove();
        });

        const panel = document.createElement('div');
        panel.className = 'hiz-panel';
        panel.innerHTML = [
            '<h1>HizSearch Settings</h1>',
            '<div class="hiz-section" style="font-size:10px;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;padding:0 10px 6px;">Steam Store</div>',
            '<div class="hiz-section" id="hiz-places"></div>',
            '<hr>',
            '<div class="hiz-section"><label><input type="checkbox" id="hiz-show-icon"' + (settings.showIcon ? ' checked' : '') + '> Show icon</label></div>',
            '<div class="hiz-section"><label><input type="checkbox" id="hiz-new-tab"' + (settings.newTab ? ' checked' : '') + '> Open in external browser</label></div>',
            '<hr>',
            '<div class="hiz-section"><button class="hiz-close" id="hiz-close-btn">Close</button></div>'
        ].join('');

        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        const placesDiv = document.getElementById('hiz-places');
        const radiosHtml = [
            '<div class="hiz-place-label">Places</div>',
            ...PLACE_OPTIONS.map((place) => '<label><input type="radio" name="hiz-place" value="' + place.id + '"' + (place.id === settings.place_store ? ' checked' : '') + '> ' + place.label + '</label>')
        ].join('');
        placesDiv.innerHTML = radiosHtml;

        placesDiv.querySelectorAll('input[name="hiz-place"]').forEach((radio) => {
            radio.addEventListener('change', () => {
                if (!radio.checked) return;
                saveSettings({ place_store: radio.value });
                renderFromSettings(true);
            });
        });

        document.getElementById('hiz-show-icon').addEventListener('change', (event) => {
            saveSettings({ showIcon: event.target.checked });
            renderFromSettings(true);
        });

        document.getElementById('hiz-new-tab').addEventListener('change', (event) => {
            saveSettings({ newTab: event.target.checked });
            renderFromSettings(true);
        });

        document.getElementById('hiz-close-btn').addEventListener('click', closeSettings);
    }

    function buildActionButton(appId, showIcon, newTab, placeId) {
        const nativePlace = placeId === 'other-site-info' || placeId === 'below-dev-pub';
        const button = document.createElement(nativePlace ? 'a' : 'div');
        button.id = 'hizsearch-action';
        button.title = 'Open HizSearch';

        if (nativePlace) {
            button.className = 'btnv6_blue_hoverfade btn_medium';
            button.href = '#';

            const span = document.createElement('span');
            if (showIcon) {
                const icon = document.createElement('img');
                icon.src = `${HIZ_URL}/favicon-32x32.png`;
                icon.alt = '';
                icon.style.cssText = 'width:16px;height:16px;vertical-align:middle;margin-right:6px;';
                span.appendChild(icon);
            }
            span.appendChild(document.createTextNode('HizSearch'));
            button.appendChild(span);

            button.addEventListener('click', (event) => {
                event.preventDefault();
                openHiz(appId, newTab);
            });
            return button;
        }

        button.style.cssText = [
            'cursor:pointer',
            'padding:0 13px',
            'height:32px',
            'background:#67C1F5CC',
            'color:#fff',
            'border-radius:2px',
            'text-align:center',
            'font-family:"Motiva Sans",sans-serif',
            'font-size:14px',
            'display:inline-flex',
            'align-items:center',
            'gap:4px',
            'line-height:32px',
            'border:0',
            'position:relative',
            'transition:all 0.2s ease',
            'user-select:none'
        ].join(';') + ';';

        if (showIcon) {
            const icon = document.createElement('img');
            icon.src = `${HIZ_URL}/favicon-32x32.png`;
            icon.alt = '';
            icon.style.cssText = 'width:12px;height:12px;flex-shrink:0;';
            button.appendChild(icon);
        }

        const label = document.createElement('span');
        label.textContent = 'HizSearch';
        button.appendChild(label);

        button.addEventListener('mouseenter', () => {
            button.style.background = 'linear-gradient(-60deg, #417a9b 5%, #67c1f5 95%)';
        });
        button.addEventListener('mouseleave', () => {
            button.style.background = '#67C1F5CC';
        });
        button.addEventListener('click', () => openHiz(appId, newTab));

        return button;
    }

    function buildSettingsButton(nativePlace) {
        const button = document.createElement(nativePlace ? 'a' : 'div');
        button.id = 'hizsearch-settings-btn';
        button.title = 'Configure HizSearch';

        if (nativePlace) {
            button.className = 'btnv6_blue_hoverfade btn_medium';
            button.href = '#';
            const span = document.createElement('span');
            span.textContent = 'Settings';
            button.appendChild(span);
        } else {
            button.style.cssText = [
                'cursor:pointer',
                'padding:0 10px',
                'height:32px',
                'background:rgba(0,0,0,0.35)',
                'color:#c7d5e0',
                'border-radius:2px',
                'text-align:center',
                'font-family:"Motiva Sans",sans-serif',
                'font-size:13px',
                'display:inline-flex',
                'align-items:center',
                'line-height:32px',
                'border:1px solid rgba(255,255,255,0.08)',
                'user-select:none'
            ].join(';') + ';';
            button.textContent = 'Settings';
        }

        button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            openSettings();
        });

        return button;
    }

    function buildInlineGroup(appId, settings, placeId) {
        const root = document.createElement('div');
        root.id = ROOT_ID;
        root.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;';

        const nativePlace = placeId === 'other-site-info' || placeId === 'below-dev-pub';
        root.appendChild(buildActionButton(appId, settings.showIcon, settings.newTab, placeId));
        root.appendChild(buildSettingsButton(nativePlace));
        return root;
    }

    function injectAtPlace(node, place) {
        const target = document.querySelector(place.selector);
        if (!target) return false;

        let nextNode = node;
        if (place.method === 'prependWrap') {
            const wrapper = document.createElement('div');
            if (place.wrapperClass) wrapper.className = place.wrapperClass;
            wrapper.setAttribute('data-hizwrap', '');
            wrapper.style.cssText = 'background:none;border:none;box-shadow:none;';
            wrapper.appendChild(node);
            nextNode = wrapper;
        }

        if (place.method === 'append') {
            target.appendChild(nextNode);
            return true;
        }

        target.insertBefore(nextNode, target.firstChild);
        return true;
    }

    function renderFloating(appId, settings) {
        clean();

        const root = document.createElement('div');
        root.id = ROOT_ID;
        const isRight = settings.place_store === 'floating-right';

        const action = document.createElement('div');
        action.id = 'hizsearch-action';
        if (settings.showIcon) {
            const icon = document.createElement('img');
            icon.src = `${HIZ_URL}/favicon-32x32.png`;
            icon.alt = '';
            icon.className = 'hiz-icon';
            action.appendChild(icon);
        }
        const label = document.createElement('span');
        label.textContent = 'Search on Hiz';
        action.appendChild(label);
        action.addEventListener('click', () => openHiz(appId, settings.newTab));

        const settingsButton = document.createElement('div');
        settingsButton.id = 'hizsearch-settings-btn';
        settingsButton.textContent = 'Settings';
        settingsButton.addEventListener('click', (event) => {
            event.stopPropagation();
            openSettings();
        });

        root.appendChild(action);
        root.appendChild(settingsButton);

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = [
            '#hizsearch-root{position:fixed;bottom:20px;' + (isRight ? 'right:20px;' : 'left:20px;') + 'z-index:999999;display:flex;align-items:center;gap:8px;}',
            '#hizsearch-action,#hizsearch-settings-btn{display:flex;align-items:center;gap:8px;padding:10px 18px;background:rgba(0,0,0,0.3);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.6);font-family:"JetBrains Mono","Consolas",monospace;font-size:0.7rem;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;user-select:none;transition:all 0.25s ease;}',
            '#hizsearch-action:hover,#hizsearch-settings-btn:hover{border-color:rgba(16,185,129,0.4);color:#10b981;background:rgba(16,185,129,0.05);transform:translateY(-2px);box-shadow:0 10px 20px -10px rgba(16,185,129,0.15);}',
            '#hizsearch-action:active,#hizsearch-settings-btn:active{transform:translateY(0);}',
            settings.showIcon ? '#hizsearch-action .hiz-icon{width:18px;height:18px;flex-shrink:0;}' : ''
        ].join('');

        document.head.appendChild(style);
        document.body.appendChild(root);
        return true;
    }

    function renderInline(appId, settings) {
        clean();

        const place = getPlace(settings.place_store) || SITE_PLACES[0];
        const group = buildInlineGroup(appId, settings, place.id);
        return injectAtPlace(group, place);
    }

    function renderFromSettings(force) {
        const appId = getAppId();
        if (!appId) {
            clean();
            return;
        }

        const settings = loadSettings();
        const renderKey = [appId, settings.place_store, settings.showIcon, settings.newTab].join('|');
        if (!force && document.getElementById(ROOT_ID) && renderKey === lastRenderKey) {
            return;
        }

        let rendered = false;
        if (settings.place_store.startsWith('floating-')) {
            rendered = renderFloating(appId, settings);
        } else {
            rendered = renderInline(appId, settings);
        }

        if (rendered) {
            lastRenderKey = renderKey;
            console.log('[HizSearch] Rendered placement', settings.place_store);
        }
    }

    function tick() {
        if (window.location.href !== lastHref) {
            lastHref = window.location.href;
            lastRenderKey = '';
            closeSettings();
            clean();
        }
        renderFromSettings(false);
    }

    const interval = setInterval(tick, 500);
    const observer = new MutationObserver(() => tick());
    if (document.documentElement) {
        observer.observe(document.documentElement, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => tick());
    } else {
        tick();
    }

    setTimeout(() => clearInterval(interval), 60000);
}
