import { getCapacitorPlugin } from "./android-capacitor.mjs";

const OWNER = "CadenceaOfficial";
const REPOSITORY = "Cadencea-Artificial-Intelligence";
const LATEST_RELEASE_URL = `https://api.github.com/repos/${OWNER}/${REPOSITORY}/releases/latest`;
const APK_ASSET_NAME = "Cadei.apk";
const APK_MIME_TYPE = "application/vnd.android.package-archive";

const capacitor = window.Capacitor;
const isAndroidApp = capacitor?.getPlatform?.() === "android";
const updateBanner = document.getElementById("androidUpdateBanner");
const updateTitle = document.getElementById("androidUpdateTitle");
const updateStatus = document.getElementById("androidUpdateStatus");
const installButton = document.getElementById("androidUpdateInstall");
const laterButton = document.getElementById("androidUpdateLater");
const checkButton = document.getElementById("checkAndroidUpdates");
const menuStatus = document.getElementById("androidUpdateMenuStatus");

let installedVersion = null;
let availableRelease = null;
let checking = false;
let downloading = false;

function setMenuStatus(message) {
    if (!menuStatus) return;
    menuStatus.textContent = message;
    menuStatus.hidden = !message;
}

function setBannerStatus(message) {
    if (updateStatus) updateStatus.textContent = message;
}

function parseVersion(value) {
    const match = String(value || "").trim().match(/^[vV]?(\d+(?:\.\d+){0,3})(?:[-+].*)?$/);
    if (!match) return null;
    return match[1].split(".").map(part => Number(part));
}

function compareVersions(left, right) {
    const a = parseVersion(left);
    const b = parseVersion(right);
    if (!a || !b) return null;
    const count = Math.max(a.length, b.length);
    for (let index = 0; index < count; index += 1) {
        const difference = (a[index] || 0) - (b[index] || 0);
        if (difference !== 0) return Math.sign(difference);
    }
    return 0;
}

function getApkAsset(release) {
    const asset = release?.assets?.find(item => item?.name === APK_ASSET_NAME);
    if (!asset || !Number.isSafeInteger(asset.size) || asset.size < 1_000_000 || asset.size > 100_000_000) {
        throw new Error("This release does not contain a valid Cadei APK.");
    }

    const url = new URL(asset.browser_download_url || "");
    const expectedPrefix = `/${OWNER}/${REPOSITORY}/releases/download/`;
    if (url.protocol !== "https:" || url.hostname !== "github.com"
        || !url.pathname.startsWith(expectedPrefix)
        || decodeURIComponent(url.pathname.split("/").pop() || "") !== APK_ASSET_NAME) {
        throw new Error("The APK download link is not a valid link for this project.");
    }
    return asset;
}

async function readLatestReleaseData() {
    const headers = { Accept: "application/vnd.github+json" };
    if (isAndroidApp) {
        const http = await getCapacitorPlugin("CapacitorHttp");
        const response = await http.get({
            url: LATEST_RELEASE_URL,
            headers: {
                ...headers,
                "Cache-Control": "no-cache",
                Pragma: "no-cache",
                "User-Agent": "Cadei-Android-App"
            },
            connectTimeout: 10_000,
            readTimeout: 15_000
        });
        if (response.status < 200 || response.status >= 300) {
            throw Object.assign(new Error(`GitHub returned HTTP ${response.status}.`), { status: response.status });
        }
        return typeof response.data === "string" ? JSON.parse(response.data) : response.data;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);
    try {
        const response = await fetch(LATEST_RELEASE_URL, {
            headers,
            cache: "no-store",
            signal: controller.signal
        });
        if (!response.ok) throw Object.assign(new Error(`GitHub returned HTTP ${response.status}.`), { status: response.status });
        return await response.json();
    } finally {
        window.clearTimeout(timeout);
    }
}

function getUpdateCheckFailureMessage(error) {
    const status = Number(error?.status || 0);
    if (status === 403) return "GitHub is temporarily limiting update checks. Try again in a few minutes.";
    if (status === 404) return "GitHub could not find the app’s release information.";
    if (status >= 500) return `GitHub’s update service returned HTTP ${status}. Try again later.`;

    const details = `${error?.code || ""} ${error?.name || ""} ${error?.message || error || ""}`;
    if (/UnknownHost|Unable to resolve|ENOTFOUND|ERR_NAME_NOT_RESOLVED/i.test(details)) {
        return "Android could not resolve github.com. Check DNS, VPN, or private-DNS settings.";
    }
    if (/timeout|timed out|AbortError/i.test(details)) {
        return "GitHub did not respond before the update check timed out. Try again.";
    }
    const code = String(error?.code || error?.name || "request failed").slice(0, 48);
    return `Update check failed (${code}). Tap to try again.`;
}

async function fetchLatestRelease() {
    const release = await readLatestReleaseData();
    if (release?.draft || release?.prerelease || !parseVersion(release?.tag_name)) {
        throw new Error("The latest release does not have a stable app version.");
    }
    const asset = getApkAsset(release);
    return { release, asset };
}

async function checkForUpdate({ manual = false } = {}) {
    if (!isAndroidApp || checking || downloading) return;
    checking = true;
    if (checkButton) checkButton.disabled = true;
    if (manual) setMenuStatus("Checking for updates…");

    try {
        if (!installedVersion) {
            const app = await getCapacitorPlugin("App");
            const info = await app.getInfo();
            installedVersion = info.version;
        }

        const { release, asset } = await fetchLatestRelease();
        const comparison = compareVersions(release.tag_name, installedVersion);
        if (comparison === null) throw new Error("The installed app version could not be compared.");

        if (comparison > 0) {
            availableRelease = { release, asset };
            updateBanner.hidden = false;
            updateTitle.textContent = `Cadei ${release.tag_name} is available`;
            setBannerStatus(`You have version ${installedVersion}. Android will ask you to confirm the install.`);
            setMenuStatus(`Version ${release.tag_name} is ready to install.`);
        } else {
            availableRelease = null;
            updateBanner.hidden = true;
            setMenuStatus(manual ? `Cadei ${installedVersion} is up to date (latest GitHub release: ${release.tag_name}).` : "");
        }
    } catch (error) {
        console.warn("Cadei update check failed.", error);
        setMenuStatus(getUpdateCheckFailureMessage(error));
    } finally {
        checking = false;
        if (checkButton) checkButton.disabled = false;
    }
}

async function downloadAndInstallUpdate() {
    if (!isAndroidApp || !availableRelease || downloading) return;
    downloading = true;
    installButton.disabled = true;
    if (checkButton) checkButton.disabled = true;
    installButton.textContent = "Downloading…";

    let progressListener;
    try {
        const filesystem = await getCapacitorPlugin("Filesystem");
        const fileOpener = await getCapacitorPlugin("FileOpener");
        const path = "Cadei-update.apk";
        const { asset } = availableRelease;

        try {
            await filesystem.deleteFile({ path, directory: "CACHE" });
        } catch {
            // There may not be an earlier update file in the app cache.
        }

        progressListener = await filesystem.addListener("progress", progress => {
            if (progress.url !== asset.browser_download_url) return;
            const total = progress.contentLength || asset.size;
            if (!total) return;
            const percent = Math.min(100, Math.floor((progress.bytes / total) * 100));
            setBannerStatus(`Downloading update… ${percent}%`);
        });

        setBannerStatus("Downloading the update…");
        await filesystem.downloadFile({
            url: asset.browser_download_url,
            path,
            directory: "CACHE",
            progress: true
        });

        const file = await filesystem.stat({ path, directory: "CACHE" });
        if (file.size !== asset.size) {
            throw new Error("The downloaded file did not match the published APK size.");
        }

        const { uri } = await filesystem.getUri({ path, directory: "CACHE" });
        setBannerStatus("Opening Android’s installer. Confirm the update there to finish.");
        await fileOpener.openFile({ path: uri, mimeType: APK_MIME_TYPE });
        setBannerStatus("Android’s installer is open. Confirm the update to finish.");
        setMenuStatus("Android’s installer is open. Confirm the update to finish.");
    } catch (error) {
        console.error("Cadei update could not be installed.", error);
        setBannerStatus("The update could not be opened. Check Android’s install permission and try again.");
        setMenuStatus("The update could not be opened. Check Android’s install permission and try again.");
    } finally {
        await progressListener?.remove?.();
        downloading = false;
        installButton.disabled = false;
        installButton.textContent = "Try again";
        if (checkButton) checkButton.disabled = false;
    }
}

if (isAndroidApp) {
    if (checkButton) checkButton.hidden = false;
    checkButton?.addEventListener("click", () => checkForUpdate({ manual: true }));
    installButton?.addEventListener("click", downloadAndInstallUpdate);
    laterButton?.addEventListener("click", () => { updateBanner.hidden = true; });
    window.setTimeout(() => checkForUpdate(), 1_200);
}
