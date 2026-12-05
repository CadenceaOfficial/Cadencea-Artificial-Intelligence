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
    assert.match(manifest, /android:name="\.CadeiVoiceInteractionService"/);
    assert.match(manifest, /android:name="\.CadeiVoiceInteractionSessionService"/);
    assert.match(manifest, /android:name="\.CadeiRecognitionService"/);
    assert.match(manifest, /android:permission="android\.permission\.BIND_VOICE_INTERACTION"/);
    assert.match(manifest, /android:name="\.AssistActivity"[\s\S]*?android:exported="false"/);
    assert.match(manifest, /android:allowBackup="false"/);
    assert.doesNotMatch(manifest, /android:showWhenLocked="true"|android:turnScreenOn="true"/);
    assert.match(voiceXml, /android:supportsAssist="false"/);
    assert.match(voiceXml, /android:supportsLaunchVoiceAssistFromKeyguard="false"/);
    assert.match(voiceXml, /android:sessionService="com\.cadencea\.ai\.CadeiVoiceInteractionSessionService"/);

    const session = await readFile(path.join(root, "android/app/src/main/java/com/cadencea/ai/CadeiVoiceInteractionSession.java"), "utf8");
    assert.match(session, /Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.O/);
    assert.match(session, /startAssistantActivity\(intent\)/);
    assert.match(session, /startVoiceActivity\(intent\)/);
});

test("web build and service worker include assistant-boot.js", async () => {
    const html = await readFile(path.join(root, "index.html"), "utf8");
    const appScript = await readFile(path.join(root, "script.js"), "utf8");
    const css = await readFile(path.join(root, "style.css"), "utf8");
    const buildScript = await readFile(path.join(root, "scripts/build-web.mjs"), "utf8");
    const sw = await readFile(path.join(root, "service-worker.js"), "utf8");

    assert.match(html, /class="effect-definitions" width="0" height="0"/);
    assert.match(html, /style\.css\?v=50/);
    assert.match(sw, /cadencea-ai-shell-v50/);
    assert.match(buildScript, /"assistant-boot\.js"/);
    assert.match(sw, /assistant-boot\.js/);
    assert.match(appScript, /if \(chat && !activeChatId\) startNewChat\(\);\s*\n\s*onAuthStateChanged/);
    assert.match(appScript, /let authStateKnown = false/);
    assert.match(appScript, /if \(!authStateKnown\)[\s\S]{0,200}setGoogleLoginStatus\(/);
    assert.match(appScript, /Guest mode — no signed-in account found; chats won’t be saved\./);
    assert.match(css, /#chat \.empty-chat-state\s*\{[^}]*margin:\s*auto !important;/);
});
