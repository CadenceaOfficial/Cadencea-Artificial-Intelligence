import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

const root = path.resolve(new URL("..", import.meta.url).pathname);
const webRoot = path.join(root, "www");
const nativeCalls = [];
const eventHandlers = new Map();
const scheduledTasks = [];

const latestRelease = {
    tag_name: "v1.5.0",
    draft: false,
    prerelease: false,
    assets: [{
        name: "Cadei.apk",
        size: 2_000_000,
        browser_download_url: "https://github.com/CadenceaOfficial/Cadencea-Artificial-Intelligence/releases/download/v1.5.0/Cadei.apk"
    }]
};

let releaseResponse = { status: 200, data: latestRelease };
let webFetchCalls = 0;

globalThis.window = globalThis;
globalThis.androidBridge = { postMessage() {} };
globalThis.Capacitor = {
    getPlatform: () => "android",
    PluginHeaders: [
        { name: "FirebaseAuthentication", methods: ["signInWithGoogle", "signOut"].map(name => ({ name, rtype: "promise" })) },
        { name: "App", methods: [{ name: "getInfo", rtype: "promise" }] },
        { name: "CapacitorHttp", methods: [{ name: "get", rtype: "promise" }] },
        { name: "Filesystem", methods: ["deleteFile", "addListener", "downloadFile", "stat", "getUri"].map(name => ({ name, rtype: "promise" })) },
        { name: "FileOpener", methods: [{ name: "openFile", rtype: "promise" }] }
    ],
    nativePromise(pluginName, methodName, options) {
        nativeCalls.push({ pluginName, methodName, options });
        if (pluginName === "FirebaseAuthentication" && methodName === "signInWithGoogle") {
            return Promise.resolve({ credential: { idToken: "test-token-only" } });
        }
        if (pluginName === "App" && methodName === "getInfo") {
            return Promise.resolve({ version: "1.4.0" });
        }
        if (pluginName === "CapacitorHttp" && methodName === "get") {
            return Promise.resolve(releaseResponse);
        }
        return Promise.resolve({});
    },
    nativeCallback(pluginName, methodName, options, callback) {
        nativeCalls.push({ pluginName, methodName, options });
        callback?.({ success: true });
    }
};

const { getCapacitorPlugin } = await import(pathToFileURL(path.join(webRoot, "android-capacitor.mjs")));

function mockElement(id) {
    return {
        id,
        hidden: true,
        disabled: false,
        textContent: "",
        listeners: {},
        addEventListener(name, handler) {
            this.listeners[name] = handler;
            eventHandlers.set(`${id}:${name}`, handler);
        }
    };
}

test("loads Capacitor core and forwards Google sign-in to the native plugin", async () => {
    assert.equal(typeof globalThis.Capacitor.registerPlugin, "undefined");

    const authentication = await getCapacitorPlugin("FirebaseAuthentication");
    await authentication.signInWithGoogle({ skipNativeAuth: true, useCredentialManager: true });

    assert.equal(typeof globalThis.Capacitor.registerPlugin, "function");
    assert.ok(nativeCalls.some(call =>
        call.pluginName === "FirebaseAuthentication"
        && call.methodName === "signInWithGoogle"
        && call.options.skipNativeAuth === true
    ));
});

test("Android update check uses native HTTP and displays a newer release", async () => {
    const ids = [
        "androidUpdateBanner", "androidUpdateTitle", "androidUpdateStatus",
        "androidUpdateInstall", "androidUpdateLater", "checkAndroidUpdates",
        "androidUpdateMenuStatus"
    ];
    const elements = Object.fromEntries(ids.map(id => [id, mockElement(id)]));
    globalThis.document = { getElementById: id => elements[id] || null };
    const originalSetTimeout = globalThis.setTimeout;
    const originalFetch = globalThis.fetch;
    globalThis.setTimeout = (callback, milliseconds) => {
        scheduledTasks.push({ callback, milliseconds });
        return scheduledTasks.length;
    };
    globalThis.fetch = async () => {
        webFetchCalls += 1;
        throw new Error("Android should use the native HTTP plugin");
    };

    let source = await readFile(path.join(root, "android-updates.js"), "utf8");
    source = source.replace(/^import \{ getCapacitorPlugin \} from "\.\/android-capacitor\.mjs";\s*/m, "");
    assert.notEqual(source, "", "update checker source should be present");
    try {
        vm.runInNewContext(source, {
            window: globalThis,
            document: globalThis.document,
            getCapacitorPlugin,
            console,
            URL,
            AbortController,
            fetch: globalThis.fetch
        });
    } finally {
        globalThis.setTimeout = originalSetTimeout;
        globalThis.fetch = originalFetch;
    }

    assert.equal(scheduledTasks.length, 1);
    await scheduledTasks[0].callback();

    assert.equal(elements.androidUpdateBanner.hidden, false);
    assert.equal(elements.androidUpdateTitle.textContent, "Cadei v1.5.0 is available");
    assert.match(elements.androidUpdateStatus.textContent, /version 1\.4\.0/i);
    assert.equal(webFetchCalls, 0);
    assert.ok(nativeCalls.some(call =>
        call.pluginName === "CapacitorHttp"
        && call.methodName === "get"
        && call.options.url === "https://api.github.com/repos/CadenceaOfficial/Cadencea-Artificial-Intelligence/releases/latest"
    ));
});

test("update failures show the HTTP cause instead of a connection guess", async () => {
    releaseResponse = { status: 403, data: { message: "rate limit" } };
    const check = eventHandlers.get("checkAndroidUpdates:click");
    assert.equal(typeof check, "function");
    await check();

    const status = globalThis.document.getElementById("androidUpdateMenuStatus");
    assert.match(status.textContent, /limiting update checks/i);
});

test("Google sign-in paths all use the tested native plugin adapter", async () => {
    const source = await readFile(path.join(root, "script.js"), "utf8");
    assert.match(source, /getCapacitorPlugin\("FirebaseAuthentication"\)/g);
    assert.doesNotMatch(source, /window\.Capacitor\.registerPlugin\(/);
});
