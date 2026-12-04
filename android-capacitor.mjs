let coreRuntimePromise;
const nativePluginFacades = new Map();

async function loadCoreRuntime() {
    coreRuntimePromise ??= import("./capacitor-core.mjs");
    return coreRuntimePromise;
}

/**
 * The Android bridge injects Capacitor's native transport, but not the
 * JavaScript registerPlugin helper. Load the matching core runtime locally
 * before asking it to construct a native plugin proxy.
 */
export async function getCapacitorPlugin(pluginName) {
    if (nativePluginFacades.has(pluginName)) return nativePluginFacades.get(pluginName);

    let capacitor = globalThis.window?.Capacitor;
    if (!capacitor) {
        throw new Error("The Capacitor Android bridge is not available.");
    }

    let plugin;
    if (pluginName === "CapacitorHttp") {
        // CapacitorHttp is exported with its web fallback by @capacitor/core.
        // Re-registering it by name would produce a duplicate proxy warning.
        const core = await loadCoreRuntime();
        plugin = core.CapacitorHttp;
        capacitor = globalThis.window?.Capacitor;
    } else if (typeof capacitor.registerPlugin !== "function") {
        if (capacitor.getPlatform?.() !== "android") {
            throw new Error("Native Capacitor plugins are only available in the Android app.");
        }

        await loadCoreRuntime();
        capacitor = globalThis.window?.Capacitor;
    }

    if (typeof capacitor?.registerPlugin !== "function") {
        throw new Error("The Capacitor core runtime could not be initialized.");
    }

    if (typeof capacitor.isPluginAvailable === "function" && !capacitor.isPluginAvailable(pluginName)) {
        throw new Error(`The Android app does not include the ${pluginName} feature.`);
    }

    plugin ??= capacitor.registerPlugin(pluginName);
    // Capacitor's lazy plugin proxy treats unknown property reads as method
    // calls. Hide `then` so the async loader does not mistake it for a Promise.
    const facade = new Proxy({}, {
        get(_target, property) {
            if (property === "then") return undefined;
            const value = plugin[property];
            return typeof value === "function"
                ? (...args) => value.apply(plugin, args)
                : value;
        }
    });
    nativePluginFacades.set(pluginName, facade);
    return facade;
}
