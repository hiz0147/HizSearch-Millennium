interface SteamClientSystem {
    OpenInDefaultBrowser(url: string): void;
}

interface Window {
    SteamClient?: {
        System?: SteamClientSystem;
    };
}
