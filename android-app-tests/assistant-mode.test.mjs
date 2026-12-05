import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const root = path.resolve(new URL("..", import.meta.url).pathname);

test("assistant-boot enables assistant-mode from query parameter or native bridge", async () => {
    const source = await readFile(path.join(root, "assistant-boot.js"), "utf8");

    const runBoot = (search, nativeBridge = undefined) => {
        const classes = new Set();
        const context = {
            window: {
                location: { search },
                CadeiAssistantEnv: nativeBridge
            },
            document: {
                documentElement: {
                    classList: {
                        add(name) { classes.add(name); }
                    }
                }
            },
            URLSearchParams
        };
        vm.runInNewContext(source, context);
        return classes;
    };

    assert.equal(runBoot("").has("assistant-mode"), false);
    assert.equal(runBoot("?mode=assistant").has("assistant-mode"), true);
    assert.equal(runBoot("", { isAssistantMode: () => true }).has("assistant-mode"), true);
});

test("Android manifest and XML declare default assistant services and overlay activity", async () => {
    const manifest = await readFile(path.join(root, "android/app/src/main/AndroidManifest.xml"), "utf8");
    const voiceXml = await readFile(path.join(root, "android/app/src/main/res/xml/voice_interaction_service.xml"), "utf8");

    assert.match(manifest, /android:name="\.AssistActivity"/);
    assert.match(manifest, /android:action android:name="android\.intent\.action\.ASSIST"|action android:name="android\.intent\.action\.ASSIST"/);
    assert.match(manifest, /android:name="\.CadeiVoiceInteractionService"/);
    assert.match(manifest, /android:name="\.CadeiVoiceInteractionSessionService"/);
    assert.match(manifest, /android:name="\.CadeiRecognitionService"/);
    assert.match(manifest, /android:permission="android\.permission\.BIND_VOICE_INTERACTION"/);
    assert.match(voiceXml, /android:supportsAssist="true"/);
    assert.match(voiceXml, /android:sessionService="com\.cadencea\.ai\.CadeiVoiceInteractionSessionService"/);
});

test("web build and service worker include assistant-boot.js", async () => {
    const buildScript = await readFile(path.join(root, "scripts/build-web.mjs"), "utf8");
    const sw = await readFile(path.join(root, "service-worker.js"), "utf8");

    assert.match(buildScript, /"assistant-boot\.js"/);
    assert.match(sw, /assistant-boot\.js/);
});
