// =======================================
// CADENCEA AI
// Complete Script.js
// Firebase + Gemini + Chat + Images
// =======================================

import {
    db,
    auth,
    googleProvider,
    appCheck
} from "./firebase.js";
import { getCapacitorPlugin } from "./android-capacitor.mjs";

import {
    onAuthStateChanged,
    signInWithPopup,
    signInWithCredential,
    GoogleAuthProvider,
    signOut
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";

import {
    collection,
    doc,
    setDoc,
    writeBatch,
    updateDoc,
    serverTimestamp,
    getDocs
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

import { getToken as getFirebaseAppCheckToken } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app-check.js";


// =======================================
// CONFIGURATION
// =======================================

const USE_LOCAL_BACKEND = new URLSearchParams(window.location.search)
    .get("backend") === "local";
const BACKEND_URL = USE_LOCAL_BACKEND
    ? "http://127.0.0.1:8787"
    : "https://cadence-ai-backend.cadenceaofficial-ai.workers.dev";


// =======================================
// HTML ELEMENTS
// =======================================

const chat = document.getElementById("chat");
const input = document.getElementById("prompt");
const send = document.getElementById("send");
const taskMode = document.getElementById("taskMode");
const taskSuggestionBanner = document.getElementById("taskSuggestionBanner");
const taskSuggestionText = document.getElementById("taskSuggestionText");
const acceptTaskSuggestion = document.getElementById("acceptTaskSuggestion");
const dismissTaskSuggestion = document.getElementById("dismissTaskSuggestion");
const stopResponseButton = document.getElementById("stopResponse");
const sidebar = document.getElementById("sidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const temporaryChatToggle = document.getElementById("temporaryChatToggle");
const sidebarProfileToggle = document.getElementById("sidebarProfileToggle");
const profileMenu = document.getElementById("profileMenu");
const activeChatHeading = document.getElementById("activeChatHeading");
const chatSyncStatus = document.getElementById("chatSyncStatus");
const sidebarAvatar = document.getElementById("sidebarAvatar");
const sidebarAvatarFallback = document.getElementById("sidebarAvatarFallback");
const sidebarUserName = document.getElementById("sidebarUserName");
const sidebarUserEmail = document.getElementById("sidebarUserEmail");
const newChatButton = document.getElementById("newChatButton");
const chatSearchInput = document.getElementById("chatSearch");
const chatList = document.getElementById("chatList");
const storageUsedLabel = document.getElementById("storageUsedLabel");
const imageDailyUsage = document.getElementById("imageDailyUsage");
const documentDailyUsage = document.getElementById("documentDailyUsage");
const aiDailyUsage = document.getElementById("aiDailyUsage");
const imageUploadUsageStatus = document.getElementById("imageUploadUsageStatus");
const documentUploadUsageStatus = document.getElementById("documentUploadUsageStatus");
const selectChatsButton = document.getElementById("selectChatsButton");
const chatSelectionToolbar = document.getElementById("chatSelectionToolbar");
const selectAllChatsCheckbox = document.getElementById("selectAllChats");
const deleteSelectedChatsButton = document.getElementById("deleteSelectedChats");
const settingsButton = document.getElementById("settingsButton");
const settingsPanel = document.getElementById("settingsPanel");
const logoutButton = document.getElementById("logoutButton");
const switchAccountButton = document.getElementById("switchAccountButton");
const themeToggle = document.getElementById("themeToggle");
const userSettingsFields = document.getElementById("userSettingsFields");
const userSettingsGuestNote = document.getElementById("userSettingsGuestNote");
const profileNameInput = document.getElementById("profileName");
const profileAboutInput = document.getElementById("profileAbout");
const customInstructionsInput = document.getElementById("customInstructions");
const saveUserSettingsButton = document.getElementById("saveUserSettings");

const googleLogin = document.getElementById("googleLogin");
const googleLoginStatus = document.getElementById("googleLoginStatus");
const loginNotice = document.getElementById("loginNotice");
const loginPromptButton = document.getElementById("loginPromptButton");
const IS_ASSISTANT_MODE = document.documentElement.classList.contains("assistant-mode");
const assistantBackdrop = document.getElementById("assistantBackdrop");
const assistantAccountBadge = document.getElementById("assistantAccountBadge");
const assistantExpandButton = document.getElementById("assistantExpandButton");
const assistantCloseButton = document.getElementById("assistantCloseButton");
const defaultAssistantButton = document.getElementById("defaultAssistantButton");
const defaultAssistantNote = document.getElementById("defaultAssistantNote");

if (loginNotice?.firstChild?.nodeType === Node.TEXT_NODE) {
    loginNotice.firstChild.textContent = "Checking your account… ";
}
if (assistantAccountBadge) assistantAccountBadge.textContent = "Checking account…";

const imageUpload = document.getElementById("imageUpload");
const audioUpload = document.getElementById("audioUpload");
const imagePreview = document.getElementById("imagePreview");
const reportDialog = document.getElementById("reportDialog");
const reportForm = document.getElementById("reportForm");
const reportDetails = document.getElementById("reportDetails");
const reportResponsePreview = document.getElementById("reportResponsePreview");
const closeReportDialogButton = document.getElementById("closeReportDialog");

const attachBtn = document.getElementById("attach");

const attachMenu = document.getElementById("attachMenu");

const pickImage = document.getElementById("pickImage");
const pickCamera = document.getElementById("pickCamera");
const pickDocument = document.getElementById("pickDocument");
const pickAudio = document.getElementById("pickAudio");

const cameraUpload = document.getElementById("cameraUpload");
const documentUpload = document.getElementById("documentUpload");


// =======================================
// GLOBAL VARIABLES
// =======================================

let currentUserId = null;
let authStateKnown = false;
let greetingRotationIndex = 0;
let googleLoginInProgress = false;
let currentUserName = "You";
let userPreferences = { name: "", about: "", instructions: "" };
let selectedImage = null;
let selectedDocument = null;
let selectedAudio = null;
let pendingTaskSuggestion = null;
let dailyUsage = null;
let dailyUsageUserId = null;
let chatAutoScrollFrame = null;
let pauseChatAutoScroll = false;
let reportResponseText = "";
let isSending = false;
let isVoiceTranscribing = false;
let activeRequestController = null;
let voiceHoldTimer = null;
let voiceCaptureSession = null;
let suppressNextSendClick = false;
let suppressVoiceClickTimer = null;
const VOICE_HOLD_THRESHOLD_MS = 420;
const MAX_VOICE_RECORDING_MS = 60_000;
const MAX_VOICE_RECORDING_BYTES = 4 * 1024 * 1024;
let activeChatId = null;
let chatSessions = [];
let chatHistoryReady = false;
let loadedChatHistoryFor = null;
let chatHistoryLoadPromise = null;
let chatHistoryLoadUserId = null;
let chatHistoryLoadIssue = false;
let chatHistoryIssueCode = "";
let sendWaveTimer = null;
const messagesByChatId = new Map();
const temporaryChatIds = new Set();
const startedConversationChatIds = new Set();
const pendingChatWrites = new Map();
const DEVICE_IMAGE_DB_NAME = "cadei-device-images";
const DEVICE_IMAGE_DB_VERSION = 2;
const DEVICE_IMAGE_STORE_NAME = "images";
const DEVICE_CHAT_STORE_NAME = "chat-messages";
const DEVICE_IMAGE_CONSENT_KEY = "cadei-device-image-storage-consent-v1";
let deviceImageDbPromise = null;
const deviceImageObjectUrls = new Set();
let chatSelectionMode = false;
let isDeletingChats = false;
const selectedChatIds = new Set();
const MAX_PROMPT_LENGTH = 500_000;
const MAX_CHAT_MEMORY_CHARS = 16_000;
const DAILY_USAGE_LIMITS = Object.freeze({ requests: 50, images: 2, documents: 2 });
const USER_SETTINGS_KEY_PREFIX = "cadeia.user-settings.v1:";
const LEGACY_CHAT_ID = "legacy";
const CHAT_MESSAGE_MARKER = "--message--";
const MOBILE_TABLET_MEDIA_QUERY = "(max-width: 1024px), (hover: none), (pointer: coarse)";
const SIDEBAR_MOBILE_QUERY = MOBILE_TABLET_MEDIA_QUERY;
const THEME_STORAGE_KEY = "cadei.color-theme.v2";

function applyColorTheme(theme, savePreference = false) {
    const isDark = theme !== "light";
    document.body.classList.toggle("dark", isDark);
    if (themeToggle) {
        themeToggle.innerHTML = `<span aria-hidden="true">${isDark ? "☼" : "◐"}</span> Switch to ${isDark ? "light" : "dark"} mode`;
        themeToggle.setAttribute("aria-pressed", String(isDark));
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#20201F" : "#FFFFFF");
    if (savePreference) {
        try {
            localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
        } catch (error) {
            console.warn("Theme preference could not be saved on this device.");
        }
    }
}

function isTemporaryChat(chatId = activeChatId) {
    return Boolean(chatId && temporaryChatIds.has(chatId));
}

function updateTemporaryChatToggle() {
    if (!temporaryChatToggle) return;
    const emptyChat = Boolean(activeChatId)
        && (messagesByChatId.get(activeChatId) || []).length === 0
        && !startedConversationChatIds.has(activeChatId);
    const selected = isTemporaryChat();
    temporaryChatToggle.hidden = !emptyChat;
    temporaryChatToggle.classList.toggle("is-selected", selected);
    temporaryChatToggle.setAttribute("aria-pressed", String(selected));
    temporaryChatToggle.setAttribute("aria-label", selected ? "Temporary chat is on. Tap to turn it off" : "Start a temporary chat");
    temporaryChatToggle.title = selected ? "Temporary chat is on" : "Temporary chat";
    const label = temporaryChatToggle.querySelector("span");
    if (label) label.textContent = selected ? "Temporary on" : "Temporary";
}

function resizePrompt() {
    if (!input) return;
    input.style.height = "auto";
    const styles = getComputedStyle(input);
    const minimumHeight = Number.parseFloat(styles.minHeight) || 38;
    const maximumHeight = Math.min(Number.parseFloat(styles.maxHeight) || 300, window.innerHeight * 0.4);
    const contentHeight = input.value ? input.scrollHeight : minimumHeight;
    const nextHeight = Math.max(minimumHeight, Math.min(contentHeight, maximumHeight));
    input.style.height = `${nextHeight}px`;
    input.style.overflowY = input.scrollHeight > maximumHeight ? "auto" : "hidden";
    updateTemporaryChatToggle();
}

let savedTheme = null;
try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
} catch (error) {
    savedTheme = null;
}
applyColorTheme(savedTheme === "light" ? "light" : "dark");

function formatBytes(value) {
    if (value < 1) return "0 B";
    if (value < 1024) return value + " B";
    if (value < 1024 * 1024) return (value / 1024).toFixed(1) + " KB";
    return (value / (1024 * 1024)).toFixed(1) + " MB";
}

function stripDeviceImageMarkers(text) {
    return String(text || "").replace(/\[\[CADEI_IMAGE:([a-f0-9-]+)\]\]/gi, "").trim();
}

function deviceImageIdsInText(text) {
    const ids = [];
    for (const match of String(text || "").matchAll(/\[\[CADEI_IMAGE:([a-f0-9-]+)\]\]/gi)) {
        ids.push(match[1]);
    }
    return ids;
}

function requestDeviceImageStorageConsent() {
    if (!currentUserId) return Promise.resolve(false);
    try {
        if (localStorage.getItem(DEVICE_IMAGE_CONSENT_KEY) === "granted") {
            return Promise.resolve(true);
        }
    } catch {
        // Continue with an in-session attachment if local storage is unavailable.
    }

    let accepted = false;
    try {
        accepted = window.confirm(
            "Save images on this device? Cadei will keep a copy in this browser’s private site storage so it can reappear when you reopen a signed-in chat. Images do not sync to other devices. Clearing browser or site data may delete them."
        );
    } catch {
        return Promise.resolve(false);
    }
    if (!accepted) return Promise.resolve(false);

    try {
        localStorage.setItem(DEVICE_IMAGE_CONSENT_KEY, "granted");
    } catch {
        // IndexedDB can still work even when localStorage is disabled.
    }

    let persistenceRequest;
    try {
        persistenceRequest = navigator.storage?.persist?.();
    } catch {
        return Promise.resolve(true);
    }
    return Promise.resolve(persistenceRequest)
        .then(() => true)
        .catch(() => true);
}

function openDeviceImageDatabase() {
    if (!window.indexedDB) return Promise.reject(new Error("Device storage is unavailable."));
    if (deviceImageDbPromise) return deviceImageDbPromise;

    deviceImageDbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DEVICE_IMAGE_DB_NAME, DEVICE_IMAGE_DB_VERSION);
        request.onupgradeneeded = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains(DEVICE_IMAGE_STORE_NAME)) {
                database.createObjectStore(DEVICE_IMAGE_STORE_NAME, { keyPath: "id" });
            }
            if (!database.objectStoreNames.contains(DEVICE_CHAT_STORE_NAME)) {
                database.createObjectStore(DEVICE_CHAT_STORE_NAME, { keyPath: "id" });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Could not open device image storage."));
        request.onblocked = () => reject(new Error("Device image storage is busy in another tab."));
    }).catch(error => {
        deviceImageDbPromise = null;
        throw error;
    });

    return deviceImageDbPromise;
}

function deviceChatCacheRecord(userId, chatId, message, synced) {
    return {
        id: JSON.stringify([userId, message.id]),
        userId,
        chatId,
        messageId: message.id,
        text: String(message.text || ""),
        sender: message.sender === "ai" ? "ai" : "user",
        time: timestampMillis(message.time) || Date.now(),
        chatTitle: typeof message.chatTitle === "string" ? message.chatTitle : null,
        pinned: message.pinned === true,
        synced: Boolean(synced)
    };
}

function saveDeviceChatCacheMessage(userId, chatId, message, synced) {
    if (!window.indexedDB || !userId || !chatId || !message?.id) {
        return Promise.reject(new Error("Signed-in chat storage is unavailable."));
    }
    const record = deviceChatCacheRecord(userId, chatId, message, synced);
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_CHAT_STORE_NAME, "readwrite");
        transaction.objectStore(DEVICE_CHAT_STORE_NAME).put(record);
        transaction.oncomplete = () => resolve(record);
        transaction.onerror = () => reject(transaction.error || new Error("The chat could not be cached on this device."));
        transaction.onabort = () => reject(transaction.error || new Error("The local chat save was interrupted."));
    }));
}

function readDeviceChatCache(userId) {
    if (!window.indexedDB || !userId) return Promise.resolve([]);
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_CHAT_STORE_NAME, "readonly");
        const request = transaction.objectStore(DEVICE_CHAT_STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result.filter(record => record.userId === userId));
        request.onerror = () => reject(request.error || new Error("Saved chats could not be read from this device."));
    }));
}

function replaceDeviceChatCacheForUser(userId, records) {
    if (!window.indexedDB || !userId) return Promise.resolve();
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_CHAT_STORE_NAME, "readwrite");
        const store = transaction.objectStore(DEVICE_CHAT_STORE_NAME);
        const request = store.openCursor();
        request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) {
                if (cursor.value.userId === userId) cursor.delete();
                cursor.continue();
                return;
            }
            records.forEach(record => store.put(record));
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error("The chat cache could not be refreshed."));
        transaction.onabort = () => reject(transaction.error || new Error("The chat cache refresh was interrupted."));
    }));
}

function deleteDeviceChatCacheMessages(userId, messageIds) {
    if (!window.indexedDB || !userId || !messageIds.length) return Promise.resolve();
    const ids = new Set(messageIds);
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_CHAT_STORE_NAME, "readwrite");
        const request = transaction.objectStore(DEVICE_CHAT_STORE_NAME).openCursor();
        request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            if (cursor.value.userId === userId && ids.has(cursor.value.messageId)) cursor.delete();
            cursor.continue();
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error("Deleted message copies could not be removed from this device."));
        transaction.onabort = () => reject(transaction.error || new Error("Local message cleanup was interrupted."));
    }));
}

function deleteDeviceChatCacheForChats(userId, chatIds) {
    if (!window.indexedDB || !userId || !chatIds.length) return Promise.resolve();
    const ids = new Set(chatIds);
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_CHAT_STORE_NAME, "readwrite");
        const request = transaction.objectStore(DEVICE_CHAT_STORE_NAME).openCursor();
        request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            if (cursor.value.userId === userId && ids.has(cursor.value.chatId)) cursor.delete();
            cursor.continue();
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error("Deleted chat copies could not be removed from this device."));
        transaction.onabort = () => reject(transaction.error || new Error("Local chat cleanup was interrupted."));
    }));
}

async function imageSourceToBlob(source) {
    if (source instanceof Blob) return source;
    if (typeof source !== "string" || !source) throw new Error("The image data is unavailable.");
    if (/^data:/i.test(source)) {
        const response = await fetch(source);
        if (!response.ok) throw new Error("The image data could not be read.");
        return response.blob();
    }
    const response = await fetch(source, { credentials: "omit" });
    if (!response.ok) throw new Error("The image could not be downloaded for local storage.");
    return response.blob();
}

function saveDeviceImageRecord(record) {
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_IMAGE_STORE_NAME, "readwrite");
        transaction.objectStore(DEVICE_IMAGE_STORE_NAME).put(record);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error("The image could not be saved."));
        transaction.onabort = () => reject(transaction.error || new Error("The image save was interrupted."));
    }));
}

function readDeviceImageRecord(id) {
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_IMAGE_STORE_NAME, "readonly");
        const request = transaction.objectStore(DEVICE_IMAGE_STORE_NAME).get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error("The saved image could not be read."));
    }));
}

function deleteDeviceImagesForChats(chatIds) {
    const ids = new Set(chatIds.map(String));
    return openDeviceImageDatabase().then(database => new Promise((resolve, reject) => {
        const transaction = database.transaction(DEVICE_IMAGE_STORE_NAME, "readwrite");
        const cursorRequest = transaction.objectStore(DEVICE_IMAGE_STORE_NAME).openCursor();
        cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            if (ids.has(String(cursor.value?.chatId || ""))) cursor.delete();
            cursor.continue();
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error || new Error("Local images could not be removed."));
        transaction.onabort = () => reject(transaction.error || new Error("Local image cleanup was interrupted."));
    }));
}

async function persistChatImage(source, { chatId, kind, fileName = "image" } = {}) {
    if (!currentUserId || !source) return null;
    try {
        const blob = await imageSourceToBlob(source);
        const id = crypto.randomUUID();
        await saveDeviceImageRecord({
            id,
            blob,
            mimeType: blob.type || "image/jpeg",
            fileName: String(fileName || "image").slice(0, 160),
            kind: kind === "generated" ? "generated" : "uploaded",
            chatId: String(chatId || "").slice(0, 160),
            createdAt: Date.now()
        });
        return id;
    } catch (error) {
        console.warn("This image could not be saved on the device.", error);
        return null;
    }
}

function createDeviceImageUrl(blob) {
    const url = URL.createObjectURL(blob);
    deviceImageObjectUrls.add(url);
    return url;
}

function releaseDeviceImageUrls() {
    deviceImageObjectUrls.forEach(url => URL.revokeObjectURL(url));
    deviceImageObjectUrls.clear();
}

function appendSavedImageToHistory(message, id, generated) {
    const frame = document.createElement("div");
    frame.className = generated ? "generated-image-frame" : "saved-chat-image-frame";
    message.appendChild(frame);

    readDeviceImageRecord(id).then(record => {
        if (!message.isConnected) return;
        if (!record?.blob) {
            const unavailable = document.createElement("small");
            unavailable.className = "generated-image-note saved-image-unavailable";
            unavailable.textContent = "This image is saved on the device where it was added and is not available in this browser.";
            frame.replaceChildren(unavailable);
            return;
        }

        const imageUrl = createDeviceImageUrl(record.blob);
        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = generated ? "Image generated by Cadei AI" : "Image attached to chat";
        image.className = generated ? "generated-chat-image" : "chat-image";
        frame.appendChild(image);

        if (generated) {
            const downloadButton = document.createElement("a");
            downloadButton.href = imageUrl;
            downloadButton.download = record.fileName || "cadei-image.jpg";
            downloadButton.className = "generated-image-download";
            downloadButton.setAttribute("aria-label", "Download generated image");
            downloadButton.title = "Download image";
            downloadButton.innerHTML = `
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                    <path d="M10 2.75v9m0 0 3.5-3.5M10 11.75 6.5 8.25M3.5 13.25v3h13v-3" />
                </svg>
                <span>Download</span>
            `;
            frame.appendChild(downloadButton);
            const savedNote = document.createElement("small");
            savedNote.className = "generated-image-note";
            savedNote.textContent = "Saved in this browser on this device.";
            message.appendChild(savedNote);
        }
    }).catch(error => {
        console.warn("A saved chat image could not be restored.", error);
        if (message.isConnected) {
            const unavailable = document.createElement("small");
            unavailable.className = "generated-image-note saved-image-unavailable";
            unavailable.textContent = "This image could not be loaded from this device’s browser storage.";
            frame.replaceChildren(unavailable);
        }
    });
}

function calculateStoredChatBytes() {
    const encoder = new TextEncoder();
    let byteCount = 0;
    messagesByChatId.forEach(messages => {
        messages.forEach(message => {
            byteCount += encoder.encode(message.text || "").byteLength;
            if (message.chatTitle) byteCount += encoder.encode(message.chatTitle).byteLength;
        });
    });
    return byteCount;
}

function updateStorageUsageMeter() {
    const usedBytes = calculateStoredChatBytes();
    if (storageUsedLabel) storageUsedLabel.textContent = formatBytes(usedBytes) + " estimated";
}

function applyDailyUsage(result, userId = currentUserId) {
    if (userId !== currentUserId) return;
    if (!result?.usage || typeof result.usage !== "object") return;
    dailyUsage = {
        usage: result.usage,
        limits: result.limits || DAILY_USAGE_LIMITS,
        day: result.day || null
    };
    dailyUsageUserId = userId;
    renderDailyUsage();
}

function getCurrentDailyUsage() {
    return dailyUsageUserId === currentUserId ? dailyUsage : null;
}

function renderDailyUsage() {
    const currentUsage = getCurrentDailyUsage();
    const usage = currentUsage?.usage;
    const limits = currentUsage?.limits || DAILY_USAGE_LIMITS;
    const count = key => Number.isSafeInteger(usage?.[key]) ? usage[key] : null;
    const formatCount = (key, label) => {
        const used = count(key);
        return used === null ? label + " —/" + limits[key] : label + " " + used + "/" + limits[key];
    };

    if (imageDailyUsage) {
        const used = count("images");
        imageDailyUsage.textContent = count("images") !== null && count("images") >= limits.images
            ? "Images limit reached"
            : formatCount("images", "Images");
    }
    if (documentDailyUsage) {
        documentDailyUsage.textContent = count("documents") !== null && count("documents") >= limits.documents
            ? "Documents limit reached"
            : formatCount("documents", "Documents");
    }
    if (aiDailyUsage) {
        const used = count("requests");
        aiDailyUsage.textContent = used !== null && used >= limits.requests
            ? "AI limit reached"
            : formatCount("requests", "AI requests");
    }

    const updateUploadStatus = (element, key, label) => {
        if (!element) return;
        const used = count(key);
        element.textContent = used !== null && used >= limits[key]
            ? "Daily " + label + " limit reached. Try again tomorrow."
            : used === null
                ? "Today: —/" + limits[key] + " used."
                : label + ": " + used + "/" + limits[key] + " used today.";
    };
    updateUploadStatus(imageUploadUsageStatus, "images", "image upload");
    updateUploadStatus(documentUploadUsageStatus, "documents", "document upload");

    const imagesOverLimit = count("images") !== null && count("images") >= limits.images;
    const documentsOverLimit = count("documents") !== null && count("documents") >= limits.documents;
    if (pickImage) pickImage.disabled = imagesOverLimit;
    if (pickCamera) pickCamera.disabled = imagesOverLimit;
    if (pickDocument) pickDocument.disabled = documentsOverLimit;
    if (send) {
        send.disabled = isSending || isDeletingChats;
        send.title = "Send message";
    }
}

async function refreshDailyUsage() {
    const user = auth.currentUser;
    const userId = user?.uid;
    if (userId !== currentUserId) {
        dailyUsage = null;
        dailyUsageUserId = null;
        renderDailyUsage();
        return;
    }

    let token;
    if (user) {
        try {
            token = await user.getIdToken();
        } catch (error) {
            console.warn("Daily usage status could not be loaded.");
            return;
        }
    }

    try {
        const headers = { "Content-Type": "application/json" };
        if (token) headers.Authorization = "Bearer " + token;
        const response = await fetch(BACKEND_URL, {
            method: "POST",
            headers,
            body: JSON.stringify({ action: "usage" })
        });
        if (!response.ok) throw new Error("Daily usage could not be loaded.");
        const data = await response.json();
        if (currentUserId === userId && (auth.currentUser?.uid || null) === userId) {
            applyDailyUsage(data.usage, userId);
        }
    } catch (error) {
        console.warn("Daily usage status could not be loaded.");
        if (currentUserId === userId && (auth.currentUser?.uid || null) === userId) {
            dailyUsage = null;
            dailyUsageUserId = null;
            renderDailyUsage();
        }
    }
}

function userSettingsStorageKey(userId) {
    return USER_SETTINGS_KEY_PREFIX + userId;
}

function loadUserPreferences(userId) {
    userPreferences = { name: "", about: "", instructions: "" };
    if (userId) {
        try {
            const saved = JSON.parse(localStorage.getItem(userSettingsStorageKey(userId)) || "null");
            if (saved && typeof saved === "object") {
                userPreferences = {
                    name: typeof saved.name === "string" ? saved.name.slice(0, 120) : "",
                    about: typeof saved.about === "string" ? saved.about.slice(0, 3000) : "",
                    instructions: typeof saved.instructions === "string" ? saved.instructions.slice(0, 4000) : ""
                };
            }
        } catch (error) {
            console.warn("Account settings could not be loaded from this device.");
        }
    }

    if (profileNameInput) profileNameInput.value = userPreferences.name;
    if (profileAboutInput) profileAboutInput.value = userPreferences.about;
    if (customInstructionsInput) customInstructionsInput.value = userPreferences.instructions;
    if (userSettingsFields) userSettingsFields.hidden = !userId;
    if (userSettingsGuestNote) userSettingsGuestNote.hidden = Boolean(userId);
}

function saveUserPreferences() {
    if (!currentUserId) return;
    userPreferences = {
        name: (profileNameInput?.value || "").trim().slice(0, 120),
        about: (profileAboutInput?.value || "").trim().slice(0, 3000),
        instructions: (customInstructionsInput?.value || "").trim().slice(0, 4000)
    };
    try {
        localStorage.setItem(userSettingsStorageKey(currentUserId), JSON.stringify(userPreferences));
    } catch (error) {
        console.error("Account settings could not be saved on this device.");
        if (saveUserSettingsButton) saveUserSettingsButton.textContent = "Could not save";
        return;
    }
    updateSidebarAccount(auth.currentUser);
    if (saveUserSettingsButton) {
        saveUserSettingsButton.textContent = "Saved on this device";
        window.setTimeout(() => {
            if (saveUserSettingsButton) saveUserSettingsButton.textContent = "Save my settings";
        }, 1800);
    }
}

function updateSidebarAccount(user) {
    const displayName = user
        ? (userPreferences.name || user.displayName || user.email?.split("@")[0] || "Your account")
        : "Guest session";
    const providerPhoto = user?.providerData?.find(provider => provider.providerId === "google.com")?.photoURL;
    const photoUrl = user?.photoURL || providerPhoto || "";
    const accountLabel = userPreferences.name?.trim() || user?.displayName?.trim() || user?.email?.split("@")[0] || "You";
    currentUserName = accountLabel.split(/\s+/)[0] || "You";

    if (sidebarUserName) sidebarUserName.textContent = displayName;
    if (sidebarUserEmail) sidebarUserEmail.textContent = user?.email || "Chats are temporary";

    if (sidebarAvatar) {
        sidebarAvatar.onload = () => {
            sidebarAvatar.hidden = false;
            if (sidebarAvatarFallback) sidebarAvatarFallback.hidden = true;
        };
        sidebarAvatar.onerror = () => {
            sidebarAvatar.hidden = true;
            if (sidebarAvatarFallback) sidebarAvatarFallback.hidden = false;
        };
        sidebarAvatar.hidden = true;
        if (photoUrl) {
            sidebarAvatar.src = photoUrl;
            if (sidebarAvatar.complete && sidebarAvatar.naturalWidth) {
                sidebarAvatar.hidden = false;
                if (sidebarAvatarFallback) sidebarAvatarFallback.hidden = true;
            }
        }
        else sidebarAvatar.removeAttribute("src");
    }

    if (sidebarAvatarFallback) {
        sidebarAvatarFallback.textContent = displayName.trim().charAt(0).toUpperCase() || "U";
        sidebarAvatarFallback.hidden = Boolean(photoUrl && sidebarAvatar?.complete && sidebarAvatar.naturalWidth);
    }

    if (googleLogin) googleLogin.hidden = Boolean(user);
    if (logoutButton) logoutButton.hidden = !user;
    if (switchAccountButton) switchAccountButton.hidden = !user;
    if (loginNotice) loginNotice.hidden = Boolean(user);
    if (IS_ASSISTANT_MODE && assistantAccountBadge) {
        assistantAccountBadge.hidden = false;
        assistantAccountBadge.classList.toggle("is-guest", !user);
        assistantAccountBadge.textContent = user ? displayName : "Guest mode";
        assistantAccountBadge.title = user
            ? `Using last signed-in account (${user.email || displayName})`
            : "Guest mode active — tap to sign in";
    }
    if (loginNotice && !user) {
        const noticePrefix = loginNotice.firstChild;
        if (noticePrefix && noticePrefix.nodeType === Node.TEXT_NODE) {
            noticePrefix.textContent = IS_ASSISTANT_MODE
                ? "Guest mode — no signed-in account found; chats won’t be saved. "
                : "Guest chats aren’t saved; anonymous upload counts are kept for daily limits. ";
        }
    }

    const greeting = chat?.querySelector(".empty-chat-state strong");
    if (greeting) greeting.textContent = getTimeAwareGreeting();
}

function getTimeAwareGreeting() {
    const hour = new Date().getHours();
    const greetingName = currentUserName && currentUserName !== "You" ? currentUserName : "";
    const variants = hour >= 5 && hour < 12
        ? [
            name => name ? `Good morning, ${name}` : "Good morning",
            name => name ? `Ready for a fresh start, ${name}?` : "Ready for a fresh start?",
            name => name ? `What shall we explore, ${name}?` : "What shall we explore?",
            name => name ? `Your next idea starts here, ${name}.` : "Your next idea starts here."
        ]
        : hour >= 12 && hour < 17
            ? [
                name => name ? `Good afternoon, ${name}` : "Good afternoon",
                name => name ? `What’s on your mind, ${name}?` : "What’s on your mind?",
                name => name ? `Ready when you are, ${name}.` : "Ready when you are.",
                name => name ? `Let’s explore an idea, ${name}.` : "Let’s explore an idea."
            ]
            : hour >= 17 && hour < 21
                ? [
                    name => name ? `Good evening, ${name}` : "Good evening",
                    name => name ? `How can I help you unwind, ${name}?` : "How can I help you unwind?",
                    name => name ? `What would you like to figure out, ${name}?` : "What would you like to figure out?",
                    name => name ? `A fresh idea, ${name}?` : "A fresh idea?"
                ]
                : [
                    name => name ? `Hello, night owl ${name}` : "Hello, night owl",
                    name => name ? `Still up thinking, ${name}?` : "Still up thinking?",
                    name => name ? `What are we exploring tonight, ${name}?` : "What are we exploring tonight?",
                    name => name ? `Here for a quiet idea, ${name}.` : "Here for a quiet idea."
                ];
    const greeting = variants[greetingRotationIndex % variants.length];
    greetingRotationIndex += 1;
    return greeting(greetingName);
}

function refreshHomeGreeting() {
    if (document.visibilityState === "hidden" || !activeChatId) return;
    if ((messagesByChatId.get(activeChatId) || []).length) return;
    const greeting = chat?.querySelector(".empty-chat-state strong");
    if (greeting) greeting.textContent = getTimeAwareGreeting();
}

function closeSidebar() {
    closeProfileMenu();
    if (!window.matchMedia(SIDEBAR_MOBILE_QUERY).matches) return;
    sidebar?.classList.remove("is-open");
    document.body.classList.remove("mobile-sidebar-open");
    syncSidebarToggleState();
}

function toggleSidebar() {
    if (!sidebar) return;
    const isMobile = window.matchMedia(SIDEBAR_MOBILE_QUERY).matches;
    let isExpanded;

    if (isMobile) {
        isExpanded = sidebar.classList.toggle("is-open");
        document.body.classList.toggle("mobile-sidebar-open", isExpanded);
    } else {
        const isCollapsed = sidebar.classList.toggle("is-collapsed");
        isExpanded = !isCollapsed;
    }

    syncSidebarToggleState();
}

function syncSidebarToggleState() {
    if (!sidebarToggle || !sidebar) return;
    const isMobile = window.matchMedia(SIDEBAR_MOBILE_QUERY).matches;
    if (isMobile) sidebar.classList.remove("is-collapsed");
    const isExpanded = isMobile
        ? sidebar.classList.contains("is-open")
        : !sidebar.classList.contains("is-collapsed");
    document.body.classList.toggle("mobile-sidebar-open", isMobile && isExpanded);
    const label = isExpanded ? "Collapse sidebar" : "Open navigation";
    sidebarToggle.setAttribute("aria-expanded", String(isExpanded));
    sidebarToggle.setAttribute("aria-label", label);
    sidebarToggle.setAttribute("title", label);
}

function closeProfileMenu() {
    if (profileMenu) profileMenu.hidden = true;
    if (sidebarProfileToggle) sidebarProfileToggle.setAttribute("aria-expanded", "false");
    if (settingsPanel) settingsPanel.hidden = true;
    if (settingsButton) settingsButton.setAttribute("aria-expanded", "false");
}

function toggleProfileMenu() {
    if (!profileMenu) return;
    const isOpen = profileMenu.hidden;
    profileMenu.hidden = !isOpen;
    sidebarProfileToggle?.setAttribute("aria-expanded", String(isOpen));
}



// =======================================
// MARKDOWN + MATH
// =======================================

function renderMarkdown(text) {

    const wrapper = document.createElement("div");

    wrapper.className = "message-content";

    wrapper.innerHTML = safeMarkdownHtml(text);
    renderMathExpressions(wrapper);

    return wrapper;
}

function renderMathExpressions(element) {
    if (!window.renderMathInElement) return;

    renderMathInElement(element, {
        delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
        ],
        throwOnError: false,
        strict: "ignore"
    });
}

function normalizeAssistantMarkup(source) {
    const codeSegments = [];
    let normalized = source.replace(
        /(?:\x60{3,}[\s\S]*?\x60{3,}|~{3,}[\s\S]*?~{3,}|\x60[^\n]*?\x60)/g,
        code => {
            const placeholder = "CADENCEACODESEGMENT" + codeSegments.length + "END";
            codeSegments.push({ placeholder, code });
            return placeholder;
        }
    );

    normalized = normalized
        .replace(/\\{1,2}\[([\s\S]*?)\\{1,2}\]/g, (_match, expression) => "$$" + expression + "$$")
        .replace(/\\{1,2}\(([\s\S]*?)\\{1,2}\)/g, (_match, expression) => "$" + expression + "$")
        .replace(/^[ \t]*\\[ \t]*$/gm, "");

    const mathExpressions = [];
    normalized = normalized.replace(/\$\$[\s\S]+?\$\$|\$(?!\$)[^\n$]+\$/g, expression => {
        const placeholder = "CADENCEAMATHEXPRESSION" + mathExpressions.length + "END";
        const normalizedExpression = expression
            .replace(/\\{4}(?=\[(?:\d+(?:\.\d+)?(?:pt|em|ex))\])/g, "\\\\")
            .replace(/\\{4}(?=\r?\n)/g, "\\\\")
            .replace(/\\{2}(?=[,;:!])/g, "\\")
            .replace(/\\{1,2}_(?=\s*\{)/g, "_")
            .replace(
                /\\\\(?=(?:frac|binom|sum|prod|qquad|quad|displaystyle|textstyle|text|phantom|mathrm|operatorname|mathbb|mathcal|times|cdot|sqrt|left|right|begin|end|alpha|beta|theta|pi|le|ge|neq|infty|partial|cdots|ldots|rightarrow|sin|cos|tan|log|lim)\b)/g,
                "\\"
            );
        mathExpressions.push({ placeholder, expression: normalizedExpression });
        return placeholder;
    });

    normalized = normalized.replace(/\\([\\\x60*_{}\[\]()#+.!>|~-])/g, "$1");
    normalized = mathExpressions.reduce(
        (text, { placeholder, expression }) => text.replaceAll(placeholder, expression),
        normalized
    );
    return codeSegments.reduce(
        (text, { placeholder, code }) => text.replaceAll(placeholder, code),
        normalized
    );
}

function safeMarkdownHtml(text) {

    const source = normalizeAssistantMarkup(String(text || ""));

    if (!window.marked?.parse) {
        const escaped = document.createElement("span");
        escaped.textContent = source;
        return escaped.innerHTML.replace(/\n/g, "<br>");
    }

    const mathExpressions = [];
    const protectedSource = source.replace(/\$\$[\s\S]+?\$\$|\$(?!\$)[^\n$]+\$/g, expression => {
        const placeholder = `CADENCEAMATHEXPRESSION${mathExpressions.length}END`;
        mathExpressions.push({ placeholder, expression });
        return placeholder;
    });

    const rendered = window.marked.parse(protectedSource);
    let safeRendered;

    if (window.DOMPurify) {
        safeRendered = window.DOMPurify.sanitize(rendered);
    } else {
        const escaped = document.createElement("span");
        escaped.textContent = rendered;
        safeRendered = escaped.innerHTML;
    }

    return mathExpressions.reduce((html, { placeholder, expression }) => {
        const escapedExpression = expression
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        return html.replaceAll(placeholder, escapedExpression);
    }, safeRendered);
}


// =======================================
// COPY BUTTON
// =======================================

function createCopyButton(text) {

    const button = document.createElement("button");

    button.type = "button";
    button.className = "copy-btn";
    button.setAttribute("aria-label", "Copy response");
    button.title = "Copy response";

    button.innerHTML = `
        <img
            src="icons8-copy-96.png"
            class="copy-icon"
            alt="Copy"
        >
    `;

    button.onclick = async () => {

        try {

            await navigator.clipboard.writeText(text);

            button.innerText = "✓";

            setTimeout(() => {

                button.innerHTML = `
                    <img
                        src="icons8-copy-96.png"
                        class="copy-icon"
                        alt="Copy"
                    >
                `;

            }, 1500);

        } catch (error) {

            console.error("Copy Error:", error);

        }

    };

    return button;
}

function openReportDialog(responseText) {
    reportResponseText = String(responseText || "");
    if (reportResponsePreview) reportResponsePreview.textContent = reportResponseText;
    if (reportDetails) reportDetails.value = "";

    if (reportDialog?.showModal) {
        reportDialog.showModal();
    } else {
        reportDialog?.setAttribute("open", "");
    }
}

function createMessageActions(text) {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    actions.appendChild(createCopyButton(text));

    const shareButton = document.createElement("button");
    shareButton.type = "button";
    shareButton.className = "response-action-btn";
    shareButton.textContent = "Share";
    shareButton.setAttribute("aria-label", "Share this AI response");
    shareButton.title = "Share this response";
    shareButton.addEventListener("click", async () => {
        try {
            if (typeof navigator.share === "function") {
                await navigator.share({
                    title: "Cadei AI response",
                    text
                });
                shareButton.textContent = "Shared";
            } else if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                shareButton.textContent = "Copied";
            } else {
                window.alert("Sharing isn't available in this browser.");
                return;
            }

            window.setTimeout(() => {
                shareButton.textContent = "Share";
            }, 1600);
        } catch (error) {
            if (error?.name !== "AbortError") {
                console.warn("Response could not be shared.", error);
            }
        }
    });
    actions.appendChild(shareButton);

    const reportButton = document.createElement("button");
    reportButton.type = "button";
    reportButton.className = "response-action-btn";
    reportButton.textContent = "Report";
    reportButton.setAttribute("aria-label", "Report this AI response");
    reportButton.title = "Report this response";
    reportButton.addEventListener("click", () => openReportDialog(text));
    actions.appendChild(reportButton);

    return actions;
}

function cancelChatAutoScroll(userInterrupted = false) {
    if (chatAutoScrollFrame !== null) {
        window.cancelAnimationFrame(chatAutoScrollFrame);
        chatAutoScrollFrame = null;
    }
    if (userInterrupted) pauseChatAutoScroll = true;
}

function scrollChatToLatest() {
    if (!chat || pauseChatAutoScroll) return;

    cancelChatAutoScroll();
    const startTop = chat.scrollTop;
    const startedAt = performance.now();
    const duration = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 560;

    if (duration === 0) {
        chat.scrollTop = chat.scrollHeight;
        return;
    }

    const animate = now => {
        if (pauseChatAutoScroll) {
            chatAutoScrollFrame = null;
            return;
        }

        const progress = Math.min(1, (now - startedAt) / duration);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        const latestTop = Math.max(0, chat.scrollHeight - chat.clientHeight);
        chat.scrollTop = startTop + (latestTop - startTop) * easedProgress;

        if (progress < 1) {
            chatAutoScrollFrame = window.requestAnimationFrame(animate);
        } else {
            chatAutoScrollFrame = null;
        }
    };

    chatAutoScrollFrame = window.requestAnimationFrame(animate);
}

function triggerSendWaveEffect() {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (sendWaveTimer !== null) window.clearTimeout(sendWaveTimer);
    document.body.classList.remove("send-wave-effect");
    void document.body.offsetWidth;
    document.body.classList.add("send-wave-effect");
    sendWaveTimer = window.setTimeout(() => {
        document.body.classList.remove("send-wave-effect");
        sendWaveTimer = null;
    }, 760);
}

function focusComposerIfDesktop() {
    if (!input) return;
    if (!IS_ASSISTANT_MODE && window.matchMedia?.(MOBILE_TABLET_MEDIA_QUERY).matches) return;
    input.focus({ preventScroll: true });
}

chat?.addEventListener("wheel", () => cancelChatAutoScroll(true), { passive: true });
chat?.addEventListener("touchstart", () => cancelChatAutoScroll(true), { passive: true });
chat?.addEventListener("pointerdown", () => cancelChatAutoScroll(true), { passive: true });
chat?.addEventListener("keydown", event => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
        cancelChatAutoScroll(true);
    }
});

closeReportDialogButton?.addEventListener("click", () => {
    if (reportDialog?.close) reportDialog.close();
    else reportDialog?.removeAttribute("open");
});

reportDialog?.addEventListener("click", event => {
    if (event.target === reportDialog && reportDialog.close) reportDialog.close();
});

reportForm?.addEventListener("submit", event => {
    event.preventDefault();
    const note = reportDetails?.value.trim() || "No additional note provided.";
    const emailBody = [
        "Please review this Cadei AI response.",
        "",
        "My note:",
        note,
        "",
        "Reported AI response:",
        "-----",
        reportResponseText,
        "-----"
    ].join("\n");
    const emailUrl = "mailto:shouryasinha.ai@gmail.com"
        + "?subject=" + encodeURIComponent("Cadei AI response report")
        + "&body=" + encodeURIComponent(emailBody);

    if (reportDialog?.close) reportDialog.close();
    else reportDialog?.removeAttribute("open");
    window.location.href = emailUrl;
});

// =======================================
// ADD MESSAGE
// =======================================

function addMessage(text, type) {

    const message = document.createElement("div");

    message.className = `message ${type}`;

    message.appendChild(renderMarkdown(text));

    if (type === "ai") {

        message.appendChild(createMessageActions(text));

    }

    chat.appendChild(message);
    if (IS_ASSISTANT_MODE) document.documentElement.classList.add("assistant-has-messages");

    scrollChatToLatest();

    return message;
}


// =======================================
// RENDER COMPLETE RESPONSE
// =======================================

function typeMessage(message, text) {

    const content = message.querySelector(".message-content");

    content.innerHTML = safeMarkdownHtml(text);
    renderMathExpressions(content);

    scrollChatToLatest();

    return text;

}


// =======================================
// FIREBASE: SAVE MESSAGE
// =======================================

function chatIdFromMessageDocId(docId, data = {}) {
    if (typeof data.chatId === "string" && data.chatId.trim()) {
        return data.chatId.trim();
    }

    const markerIndex = docId.indexOf(CHAT_MESSAGE_MARKER);

    return docId.startsWith("chat-") && markerIndex > 0
        ? docId.slice(0, markerIndex)
        : LEGACY_CHAT_ID;
}

function normalizeStoredChatMessage(data) {
    const text = data.text ?? data.content ?? data.message;
    const senderValue = String(data.sender ?? data.role ?? "").trim().toLowerCase();
    const sender = ["ai", "assistant", "model", "bot", "cadence"].includes(senderValue)
        ? "ai"
        : ["user", "human"].includes(senderValue)
            ? "user"
            : null;

    if (typeof text !== "string" || !sender) return null;

    return {
        text,
        sender,
        time: data.time ?? data.timestamp ?? data.createdAt ?? 0,
        chatTitle: typeof data.chatTitle === "string" ? data.chatTitle : null,
        pinned: data.pinned === true
    };
}

function timestampMillis(value) {
    if (typeof value?.toMillis === "function") return value.toMillis();
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return value;
    if (typeof value === "string") {
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    if (Number.isFinite(value?.seconds)) return value.seconds * 1000;
    return 0;
}

function updateActiveChatHeading() {
    const activeSession = chatSessions.find(session => session.id === activeChatId);
    const hasTopic = Boolean(activeSession?.messages.length);
    const heading = hasTopic ? activeSession.title : "Cadei";

    if (activeChatHeading) activeChatHeading.textContent = heading;
    document.title = hasTopic ? `${heading} · Cadei` : "Cadei";
    updateTemporaryChatToggle();
}

function titleForChat(chatId, messages) {
    const generatedTitle = messages.find(message => typeof message.chatTitle === "string")?.chatTitle;
    if (generatedTitle) return generatedTitle;

    const firstUserMessage = messages.find(message =>
        message.sender === "user"
        && message.text
        && stripDeviceImageMarkers(message.text).replace(/\[Image\]/g, "").trim()
    );

    if (!firstUserMessage) {
        return chatId === LEGACY_CHAT_ID ? "Previous chat" : "New chat";
    }

    const title = stripDeviceImageMarkers(firstUserMessage.text)
        .replace(/\[Image\]/g, "")
        .split("\n\nExtracted text:", 1)[0]
        .replace(/\s+/g, " ")
        .trim();
    return title.length > 38 ? `${title.slice(0, 37)}…` : title;
}

function normalizeChatTitle(value) {
    return String(value || "")
        .split(/\r?\n/, 1)[0]
        .replace(/^\s*(?:chat\s+title|title)\s*[:\-]\s*/i, "")
        .replace(/^[\s"'`*_#]+|[\s"'`*_#]+$/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 44);
}

async function requestChatTitle(userMessage, assistantMessage, chatId) {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) return null;

    const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({
            action: "title",
            chatId,
            titleContext: {
                user: userMessage.slice(0, 1_600),
                assistant: assistantMessage.slice(0, 1_600)
            }
        })
    });

    const result = await response.json().catch(() => null);
    applyDailyUsage(result?.usage, currentUserId);
    if (!response.ok) return null;
    return normalizeChatTitle(result?.title);
}

async function persistGeneratedChatTitle(chatId, messageId, title, userId) {
    const normalizedTitle = normalizeChatTitle(title);
    if (!normalizedTitle || currentUserId !== userId) return;

    const messages = messagesByChatId.get(chatId) || [];
    const titleMessage = messages.find(message => message.id === messageId);
    if (!titleMessage) return;

    titleMessage.chatTitle = normalizedTitle;
    refreshChatSessions();
    renderChatList();
    if (isTemporaryChat(chatId)) return;
    void saveDeviceChatCacheMessage(userId, chatId, titleMessage, true)
        .catch(error => console.warn("The chat title could not be saved on this device.", error));

    try {
        await updateDoc(
            doc(db, "Users", userId, "Chats", messageId),
            { chatTitle: normalizedTitle }
        );
    } catch (error) {
        console.warn("AI chat title could not be saved.", error);
    }
}

function refreshChatSessions() {
    chatSessions = [...messagesByChatId.entries()]
        .filter(([, messages]) => messages.length > 0)
        .map(([id, messages]) => {
            const orderedMessages = [...messages].sort(
                (left, right) => timestampMillis(left.time) - timestampMillis(right.time)
            );
            const latestMessage = orderedMessages[orderedMessages.length - 1];

            return {
                id,
                title: titleForChat(id, orderedMessages),
                pinned: orderedMessages.some(message => message.pinned === true),
                updatedAt: timestampMillis(latestMessage?.time),
                messages: orderedMessages
            };
        })
        .sort((left, right) => Number(right.pinned) - Number(left.pinned) || right.updatedAt - left.updatedAt);
    updateActiveChatHeading();
    updateStorageUsageMeter();
}

function getRenderableChatSessions() {
    const sessions = [...chatSessions];
    if (activeChatId && !sessions.some(session => session.id === activeChatId)) {
        sessions.unshift({ id: activeChatId, title: "New chat", updatedAt: Date.now(), messages: [] });
    }
    return sessions;
}

function chatDateGroup(timestamp) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const chatDay = new Date(timestamp || Date.now());
    chatDay.setHours(0, 0, 0, 0);
    const dayDifference = Math.floor((today.getTime() - chatDay.getTime()) / 86_400_000);

    if (dayDifference <= 0) return "Today";
    if (dayDifference === 1) return "Yesterday";
    if (dayDifference <= 7) return "Previous 7 Days";
    return "Older";
}

function chatMatchesSearch(session, query) {
    if (!query) return true;
    const searchableText = [session.title, ...session.messages.map(message => message.text || "")]
        .join(" ")
        .toLocaleLowerCase();
    return searchableText.includes(query);
}

function updateChatSelectionControls(sessions = getRenderableChatSessions()) {
    const availableIds = new Set(sessions.map(session => session.id));
    selectedChatIds.forEach(chatId => {
        if (!availableIds.has(chatId)) selectedChatIds.delete(chatId);
    });

    if (sidebar) sidebar.classList.toggle("chat-selection-mode", chatSelectionMode);
    if (selectChatsButton) {
        selectChatsButton.textContent = chatSelectionMode ? "Done" : "Select";
        selectChatsButton.setAttribute("aria-pressed", String(chatSelectionMode));
        selectChatsButton.disabled = isSending || isDeletingChats;
    }
    if (chatSelectionToolbar) chatSelectionToolbar.hidden = !chatSelectionMode;

    const selectedCount = [...selectedChatIds].filter(chatId => availableIds.has(chatId)).length;
    if (deleteSelectedChatsButton) {
        deleteSelectedChatsButton.textContent = `Delete selected (${selectedCount})`;
        deleteSelectedChatsButton.disabled = selectedCount === 0 || isSending || isDeletingChats;
    }
    if (selectAllChatsCheckbox) {
        const allSelected = sessions.length > 0 && selectedCount === sessions.length;
        selectAllChatsCheckbox.checked = allSelected;
        selectAllChatsCheckbox.indeterminate = selectedCount > 0 && !allSelected;
        selectAllChatsCheckbox.disabled = sessions.length === 0 || isSending || isDeletingChats;
    }
}

function setChatSelectionMode(enabled) {
    if (isDeletingChats) return;
    chatSelectionMode = Boolean(enabled);
    if (!chatSelectionMode) selectedChatIds.clear();
    updateChatSelectionControls();
    renderChatList();
}

function updateRenderedChatSelection(chatId, checked) {
    if (checked) selectedChatIds.add(chatId);
    else selectedChatIds.delete(chatId);

    const row = [...(chatList?.querySelectorAll(".chat-list-row") || [])]
        .find(item => item.dataset.chatId === chatId);
    const button = row?.querySelector(".chat-list-item");
    if (button) button.classList.toggle("selected", checked);
    updateChatSelectionControls();
}

function chatTranscriptForSharing(session) {
    const lines = [...session.messages]
        .sort((left, right) => timestampMillis(left.time) - timestampMillis(right.time))
        .map(message => {
            const hasImage = deviceImageIdsInText(message.text).length > 0
                || /(?:^|\n)\[Image\]\s*$/.test(message.text || "");
            const content = stripDeviceImageMarkers(message.text)
                .replace(/(?:^|\n)\[Image\]\s*$/, "")
                .trim();
            const imageNote = hasImage
                ? (message.sender === "ai" ? "[Generated image attached]" : "[Image attached]")
                : "";
            const fullContent = [content, imageNote].filter(Boolean).join("\n");
            return `${message.sender === "ai" ? "Cadei" : "You"}: ${fullContent || "[Attachment]"}`;
        });

    return `${session.title}\n\n${lines.join("\n\n")}`;
}

async function shareChatSession(session) {
    const text = chatTranscriptForSharing(session);
    try {
        if (typeof navigator.share === "function") {
            await navigator.share({ title: session.title, text });
            return;
        }
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            window.alert("The full chat was copied. You can paste it into any app.");
            return;
        }

        const copyField = document.createElement("textarea");
        copyField.value = text;
        copyField.setAttribute("readonly", "");
        copyField.style.position = "fixed";
        copyField.style.opacity = "0";
        document.body.appendChild(copyField);
        copyField.select();
        const copied = document.execCommand("copy");
        copyField.remove();
        if (!copied) throw new Error("Clipboard access is unavailable.");
        window.alert("The full chat was copied. You can paste it into any app.");
    } catch (error) {
        if (error?.name !== "AbortError") {
            console.warn("Chat could not be shared.", error);
            window.alert("This chat could not be shared from this browser.");
        }
    }
}

async function setChatPinned(session, pinned) {
    if (!session.messages.length || isDeletingChats) return;
    const pinRecord = session.messages.find(message => message.sender === "user" && message.id)
        || session.messages.find(message => message.id);
    if (!pinRecord) return;

    const previousValue = session.pinned === true;
    pinRecord.pinned = Boolean(pinned);
    refreshChatSessions();
    renderChatList();

    if (!currentUserId || isTemporaryChat(session.id)) return;
    try {
        await updateDoc(doc(db, "Users", currentUserId, "Chats", pinRecord.id), {
            pinned: Boolean(pinned)
        });
        await saveDeviceChatCacheMessage(currentUserId, session.id, pinRecord, true)
            .catch(error => console.warn("The pin state could not be saved on this device.", error));
    } catch (error) {
        pinRecord.pinned = previousValue;
        refreshChatSessions();
        renderChatList();
        console.error("Chat pin state could not be saved.", error);
        window.alert("This chat’s pin could not be saved. Please try again.");
    }
}

function renderChatList() {
    if (!chatList) return;

    chatList.replaceChildren();

    const sessions = getRenderableChatSessions();
    const query = chatSearchInput?.value.trim().toLocaleLowerCase() || "";
    const visibleSessions = sessions.filter(session => chatMatchesSearch(session, query));
    const groupOrder = ["Pinned", "Today", "Yesterday", "Previous 7 Days", "Older"];
    const groups = new Map(groupOrder.map(name => [name, []]));
    visibleSessions.forEach(session => {
        groups.get(session.pinned ? "Pinned" : chatDateGroup(session.updatedAt))?.push(session);
    });

    if (!visibleSessions.length) {
        const empty = document.createElement("div");
        empty.className = "chat-list-empty";
        empty.textContent = query ? "No matching chats" : "No chats yet";
        chatList.appendChild(empty);
    }

    groupOrder.forEach(groupName => {
        const groupSessions = groups.get(groupName);
        if (!groupSessions?.length) return;

        const heading = document.createElement("div");
        heading.className = "chat-list-group-heading";
        heading.textContent = groupName;
        chatList.appendChild(heading);

        groupSessions.forEach(session => {
        const row = document.createElement("div");
        row.className = "chat-list-row";
        row.dataset.chatId = session.id;
        row.style.setProperty("--chat-row-index", String(Math.min(chatList.childElementCount, 9)));

        if (chatSelectionMode) {
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "chat-list-select";
            checkbox.checked = selectedChatIds.has(session.id);
            checkbox.disabled = isSending || isDeletingChats;
            checkbox.setAttribute("aria-label", `Select ${session.title}`);
            checkbox.addEventListener("change", () => {
                updateRenderedChatSelection(session.id, checkbox.checked);
            });
            row.appendChild(checkbox);
        }

        const button = document.createElement("button");
        button.type = "button";
        button.className = "chat-list-item";
        button.classList.toggle("active", session.id === activeChatId);
        button.classList.toggle("selected", selectedChatIds.has(session.id));
        button.disabled = isSending || isDeletingChats;
        button.setAttribute("aria-current", session.id === activeChatId ? "page" : "false");

        const title = document.createElement("span");
        title.className = "chat-list-title";
        title.textContent = session.title;
        button.appendChild(title);

        button.addEventListener("click", () => {
            if (chatSelectionMode) {
                updateRenderedChatSelection(session.id, !selectedChatIds.has(session.id));
                const checkbox = row.querySelector(".chat-list-select");
                if (checkbox) checkbox.checked = selectedChatIds.has(session.id);
                return;
            }
            openChat(session.id);
            closeSidebar();
        });

        row.appendChild(button);

        if (!chatSelectionMode && session.messages.length) {
            const menuTrigger = document.createElement("button");
            menuTrigger.type = "button";
            menuTrigger.className = "chat-row-menu-trigger";
            menuTrigger.textContent = "···";
            menuTrigger.setAttribute("aria-label", `More options for ${session.title}`);
            menuTrigger.setAttribute("aria-expanded", "false");

            const rowMenu = document.createElement("div");
            rowMenu.className = "chat-row-menu";
            rowMenu.hidden = true;

            const pinButton = document.createElement("button");
            pinButton.type = "button";
            pinButton.className = "chat-row-pin";
            pinButton.textContent = session.pinned ? "Unpin" : "Pin to top";
            pinButton.addEventListener("click", event => {
                event.stopPropagation();
                rowMenu.hidden = true;
                menuTrigger.setAttribute("aria-expanded", "false");
                setChatPinned(session, !session.pinned);
            });

            const shareButton = document.createElement("button");
            shareButton.type = "button";
            shareButton.className = "chat-row-share";
            shareButton.textContent = "Share chat";
            shareButton.addEventListener("click", event => {
                event.stopPropagation();
                rowMenu.hidden = true;
                menuTrigger.setAttribute("aria-expanded", "false");
                shareChatSession(session);
            });

            const renameButton = document.createElement("button");
            renameButton.type = "button";
            renameButton.textContent = "Rename";
            renameButton.addEventListener("click", event => {
                event.stopPropagation();
                rowMenu.hidden = true;
                menuTrigger.setAttribute("aria-expanded", "false");
                renameChatSession(session);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "chat-row-delete";
            deleteButton.textContent = "Delete";
            deleteButton.addEventListener("click", event => {
                event.stopPropagation();
                rowMenu.hidden = true;
                menuTrigger.setAttribute("aria-expanded", "false");
                deleteChatSession(session.id);
            });

            rowMenu.append(pinButton, shareButton, renameButton, deleteButton);
            menuTrigger.addEventListener("click", event => {
                event.stopPropagation();
                chatList.querySelectorAll(".chat-row-menu").forEach(menu => {
                    if (menu !== rowMenu) menu.hidden = true;
                });
                chatList.querySelectorAll(".chat-row-menu-trigger").forEach(trigger => {
                    if (trigger !== menuTrigger) trigger.setAttribute("aria-expanded", "false");
                });
                rowMenu.hidden = !rowMenu.hidden;
                menuTrigger.setAttribute("aria-expanded", String(!rowMenu.hidden));
            });
            row.append(menuTrigger, rowMenu);
        }

        chatList.appendChild(row);
        });
    });

    if (newChatButton) newChatButton.disabled = isSending || isDeletingChats;
    updateChatSelectionControls(sessions);
}

async function renameChatSession(session) {
    if (isSending || isDeletingChats || !session.messages.length) return;
    const newTitle = normalizeChatTitle(window.prompt("Rename chat", session.title));
    if (!newTitle || newTitle === session.title) return;

    const titleMessage = session.messages.find(message => message.sender === "user") || session.messages[0];
    if (!titleMessage) return;
    titleMessage.chatTitle = newTitle;
    refreshChatSessions();
    renderChatList();

    if (currentUserId && !isTemporaryChat(session.id) && titleMessage.id) {
        try {
            await updateDoc(doc(db, "Users", currentUserId, "Chats", titleMessage.id), { chatTitle: newTitle });
            await saveDeviceChatCacheMessage(currentUserId, session.id, titleMessage, true)
                .catch(error => console.warn("The renamed title could not be saved on this device.", error));
        } catch (error) {
            console.warn("Chat title could not be saved.", error);
        }
    }
}

async function deleteChatSession(chatId) {
    if (isSending || isDeletingChats) return;
    const session = getRenderableChatSessions().find(item => item.id === chatId);
    if (!session) return;
    const label = session.title || "this chat";
    if (!window.confirm(`Delete “${label}”? Its messages can't be recovered.`)) return;

    selectedChatIds.clear();
    selectedChatIds.add(chatId);
    await deleteSelectedChats({ skipConfirmation: true });
}

async function deleteSelectedChats({ skipConfirmation = false } = {}) {
    if (isSending || isDeletingChats) return;

    const chatIds = [...selectedChatIds];
    if (!chatIds.length) return;

    const chatCountLabel = chatIds.length === 1 ? "1 chat" : `${chatIds.length} chats`;
    if (!skipConfirmation && !window.confirm(`Delete ${chatCountLabel}? Their messages can't be recovered.`)) return;

    const userId = currentUserId;
    const deletedChatIds = new Set(chatIds);
    updateChatSyncStatus();
    const temporaryIds = chatIds.filter(chatId => isTemporaryChat(chatId));
    const persistentIds = chatIds.filter(chatId => !isTemporaryChat(chatId));
    const messagesForDeletedChats = new Map(persistentIds.map(chatId => [
        chatId,
        [...(messagesByChatId.get(chatId) || [])]
    ]));
    const activeChatWasDeleted = chatIds.includes(activeChatId);
    (userId ? temporaryIds : chatIds).forEach(chatId => {
        messagesByChatId.delete(chatId);
        temporaryChatIds.delete(chatId);
        startedConversationChatIds.delete(chatId);
    });
    if (!userId || !persistentIds.length) {
        selectedChatIds.clear();
        chatSelectionMode = false;
        refreshChatSessions();
        if (activeChatWasDeleted) {
            activeChatId = null;
            startNewChat();
        } else {
            renderChatList();
        }
        return;
    }

    isDeletingChats = true;
    if (send) send.disabled = true;
    renderChatList();
    const deletedMessageIds = new Set();
    let messageReferences = [];

    try {
        if (!appCheck) {
            const error = new Error("Firebase App Check could not be initialized.");
            error.code = "app-check/not-initialized";
            throw error;
        }
        await getFirebaseAppCheckToken(appCheck);
        messageReferences = persistentIds.flatMap(chatId =>
            (messagesForDeletedChats.get(chatId) || [])
                .filter(message => typeof message.id === "string" && message.id)
                .map(message => ({
                    id: message.id,
                    reference: doc(db, "Users", userId, "Chats", message.id)
                }))
        );
        for (let index = 0; index < messageReferences.length; index += 450) {
            const chunk = messageReferences.slice(index, index + 450);
            const batch = writeBatch(db);
            chunk.forEach(message => batch.delete(message.reference));
            await batch.commit();
            chunk.forEach(message => deletedMessageIds.add(message.id));
        }
    } catch (error) {
        if (currentUserId !== userId) {
            isDeletingChats = false;
            if (send) send.disabled = isSending;
            selectedChatIds.clear();
            chatSelectionMode = false;
            renderChatList();
            return;
        }
        isDeletingChats = false;
        if (send) send.disabled = isSending;
        persistentIds.forEach(chatId => {
            const messages = messagesByChatId.get(chatId) || [];
            const remaining = messages.filter(message => !deletedMessageIds.has(message.id));
            if (remaining.length === messages.length) return;
            if (remaining.length) messagesByChatId.set(chatId, remaining);
            else {
                messagesByChatId.delete(chatId);
                startedConversationChatIds.delete(chatId);
            }
        });

        await deleteDeviceChatCacheMessages(userId, [...deletedMessageIds]).catch(cacheError => {
            console.warn("Successfully deleted messages could not be removed from the local cache.", cacheError);
        });
        selectedChatIds.clear();
        persistentIds.forEach(chatId => {
            if (messagesByChatId.has(chatId)) selectedChatIds.add(chatId);
        });
        chatSelectionMode = selectedChatIds.size > 0;
        refreshChatSessions();
        if (activeChatWasDeleted && !messagesByChatId.has(activeChatId)) {
            activeChatId = null;
            startNewChat();
        } else if (persistentIds.includes(activeChatId)) {
            openChat(activeChatId);
        } else {
            renderChatList();
        }
        updateChatSyncStatus();
        console.error("Some selected chats could not be deleted:", error);
        const code = String(error?.code || error?.name || "delete-failed").slice(0, 80);
        const details = /permission-denied|unauthorized/i.test(code)
            ? "Firebase denied the delete. Check that you are signed in to the right account and that Firebase App Check and Firestore rules allow chat deletion."
            : /unavailable|network|deadline-exceeded/i.test(code)
                ? "The connection dropped before the delete finished. Your chats are still saved; reconnect and try again."
                : /app.?check|attest|integrity/i.test(code)
                    ? "Firebase app verification blocked this delete. Check the Android App Check setup, then retry."
                    : `Firebase could not finish deleting these chats (code: ${code}). Your remaining chats are still saved.`;
        window.alert(details);
        return;
    }

    if (currentUserId !== userId) {
        isDeletingChats = false;
        if (send) send.disabled = isSending;
        selectedChatIds.clear();
        chatSelectionMode = false;
        renderChatList();
        return;
    }
    for (const [messageId, write] of pendingChatWrites) {
        if (deletedChatIds.has(write.chatId)) pendingChatWrites.delete(messageId);
    }
    const localCleanupResults = await Promise.allSettled([
        deleteDeviceImagesForChats(persistentIds),
        deleteDeviceChatCacheForChats(userId, persistentIds)
    ]);
    const localCleanupFailed = localCleanupResults.some(result => result.status === "rejected");
    localCleanupResults.forEach(result => {
        if (result.status === "rejected") console.warn("Local copies for deleted chats could not be fully removed.", result.reason);
    });
    updateChatSyncStatus();
    isDeletingChats = false;
    if (send) send.disabled = isSending;
    if (localCleanupFailed) {
        window.alert("The chat was deleted from your account, but a copy could not be cleared from this device. It may reappear here until storage is available.");
    }
    persistentIds.forEach(chatId => {
        messagesByChatId.delete(chatId);
        startedConversationChatIds.delete(chatId);
    });
    selectedChatIds.clear();
    chatSelectionMode = false;
    refreshChatSessions();

    if (activeChatWasDeleted) {
        activeChatId = null;
        startNewChat();
    } else {
        renderChatList();
    }
}

function appendHistoryMessage(messageData) {
    const message = document.createElement("div");
    message.className = `message ${messageData.sender === "ai" ? "ai" : "user"}`;
    message.classList.add("chat-history-message");
    message.style.setProperty("--chat-message-index", String(Math.min(chat.childElementCount, 8)));
    const imageIds = deviceImageIdsInText(messageData.text);
    const cleanText = stripDeviceImageMarkers(messageData.text);
    const hasUnsavedImage = messageData.sender === "user" && /(?:^|\n)\[Image\]\s*$/.test(cleanText);
    const visibleText = hasUnsavedImage
        ? cleanText.replace(/(?:^|\n)\[Image\]\s*$/, "").trim()
        : cleanText;
    const savedDocument = messageData.sender === "user"
        ? visibleText.match(/^\[Document: ([^\]]+)\]/)
        : null;
    if (savedDocument) {
        const documentNote = document.createElement("div");
        documentNote.className = "message-content audio-attachment-note";
        documentNote.textContent = `Document: ${savedDocument[1]}`;
        message.appendChild(documentNote);
    } else {
        if (visibleText) {
            const historyText = visibleText.split("\n\nExtracted text:", 1)[0];
            message.appendChild(renderMarkdown(historyText));
        }
        if (hasUnsavedImage && !imageIds.length) {
            const unavailable = document.createElement("small");
            unavailable.className = "generated-image-note saved-image-unavailable";
            unavailable.textContent = "This image was not saved on this device.";
            message.appendChild(unavailable);
        }
    }

    if (messageData.sender === "ai") {
        message.appendChild(createMessageActions(visibleText));
    }

    chat.appendChild(message);
    imageIds.forEach(id => appendSavedImageToHistory(message, id, messageData.sender === "ai"));
}

function openChat(chatId) {
    if (!chatId || isSending) return;

    activeChatId = chatId;
    updateTemporaryChatToggle();
    updateActiveChatHeading();
    if (!messagesByChatId.has(chatId)) messagesByChatId.set(chatId, []);

    releaseDeviceImageUrls();
    chat.replaceChildren();
    const messages = messagesByChatId.get(chatId) || [];

    if (!messages.length) {
        document.documentElement.classList.remove("assistant-has-messages");
        const emptyState = document.createElement("div");
        emptyState.className = "empty-chat-state";

        const heading = document.createElement("strong");
        heading.textContent = getTimeAwareGreeting();
        emptyState.appendChild(heading);

        chat.appendChild(emptyState);
    } else {
        document.documentElement.classList.add("assistant-has-messages");
        messages.slice(-200).forEach(appendHistoryMessage);
        chat.scrollTop = chat.scrollHeight;
    }

    renderChatList();
}

function startNewChat() {
    if (isSending) return;

    const chatId = `chat-${crypto.randomUUID()}`;
    messagesByChatId.set(chatId, []);
    openChat(chatId);
    focusComposerIfDesktop();
}

function chatMemoryFor(chatId, currentPrompt = "") {
    const previousSessions = (isTemporaryChat(chatId) ? [] : chatSessions)
        .filter(session => session.id !== chatId && !isTemporaryChat(session.id) && session.messages.length)
        .sort((left, right) => right.updatedAt - left.updatedAt);
    const activeSession = chatSessions.find(session => session.id === chatId);
    const activeArchive = activeSession?.messages.slice(0, -12) || [];

    const stopWords = new Set([
        "about", "after", "again", "before", "chat", "chats", "could", "did",
        "discuss", "discussed", "discussion", "earlier", "from", "have", "help",
        "last", "like", "more", "our", "please", "previous", "remember", "talk",
        "talked", "tell", "that", "them", "this", "what", "when", "where", "which",
        "while", "with", "would", "your"
    ]);
    const queryTerms = [...new Set((currentPrompt.toLowerCase().match(/[a-z0-9]{3,}/g) || []))]
        .filter(term => !stopWords.has(term))
        .slice(0, 40);

    const scoreMessage = message => {
        if (!queryTerms.length) return 0;
        const words = new Set(message.text.toLowerCase().match(/[a-z0-9]{3,}/g) || []);
        return queryTerms.reduce((total, term) => total + Number(words.has(term)), 0);
    };

    if (queryTerms.length > 0 && previousSessions.length > 1) {
        const [mostRecent, ...olderSessions] = previousSessions;
        olderSessions.sort((left, right) => {
            const score = session => {
                const titleWords = new Set(session.title.toLowerCase().match(/[a-z0-9]{3,}/g) || []);
                return session.messages.reduce(
                    (total, message) => total + scoreMessage(message),
                    queryTerms.reduce((total, term) => total + Number(titleWords.has(term)) * 2, 0)
                );
            };
            return score(right) - score(left) || right.updatedAt - left.updatedAt;
        });
        previousSessions.splice(0, previousSessions.length, mostRecent, ...olderSessions);
    }

    const memorySections = [];
    const memoryHeader = "Saved conversation context. Prior chats are listed newest first; earlier turns from the active chat and other saved chats may also be included:";
    let remaining = MAX_CHAT_MEMORY_CHARS - memoryHeader.length;

    const addMemorySection = (label, title, messages, options) => {
        if (!messages.length || remaining <= 0) return;

        const { firstCount, lastCount, extraCount, maxMessageLength } = options;
        const selectedIndexes = new Set([
            ...Array.from({ length: Math.min(firstCount, messages.length) }, (_, index) => index),
            ...Array.from(
                { length: Math.min(lastCount, messages.length) },
                (_, index) => messages.length - Math.min(lastCount, messages.length) + index
            )
        ]);

        if (queryTerms.length && extraCount > 0) {
            messages
                .map((message, index) => ({ index, score: scoreMessage(message) }))
                .filter(item => item.score > 0 && !selectedIndexes.has(item.index))
                .sort((left, right) => right.score - left.score)
                .slice(0, extraCount)
                .forEach(item => selectedIndexes.add(item.index));
        }

        const lines = [...selectedIndexes]
            .sort((left, right) => left - right)
            .map(index => messages[index])
            .filter(Boolean)
            .map(message => {
                const speaker = message.sender === "ai" ? "Cadencea AI" : "User";
                const compactText = stripDeviceImageMarkers(message.text).replace(/\s+/g, " ").trim();
                const text = compactText.length > maxMessageLength
                    ? `${compactText.slice(0, maxMessageLength - 100)}… ${compactText.slice(-99)}`
                    : compactText;
                return `${speaker}: ${text}`;
            });

        const section = `${label}${title ? ` — ${title}` : ""}\n${lines.join("\n")}`;
        const boundedSection = section.length > remaining
            ? section.slice(0, remaining)
            : section;
        memorySections.push(boundedSection);
        remaining -= boundedSection.length + 2;
    };

    if (previousSessions.length) {
        const [mostRecent, ...olderSessions] = previousSessions;
        addMemorySection(
            "MOST RECENT PRIOR CHAT",
            mostRecent.title,
            mostRecent.messages,
            { firstCount: 4, lastCount: 6, extraCount: 4, maxMessageLength: 500 }
        );

        if (activeArchive.length) {
            addMemorySection(
                "EARLIER TURNS FROM THE ACTIVE CHAT",
                "",
                activeArchive,
                { firstCount: 2, lastCount: 4, extraCount: 4, maxMessageLength: 300 }
            );
        }

        olderSessions.forEach((session, index) => {
            if (remaining <= 0) return;
            addMemorySection(
                `OLDER CHAT ${index + 2}`,
                session.title,
                session.messages,
                { firstCount: 2, lastCount: 2, extraCount: 2, maxMessageLength: 250 }
            );
        });
    }

    if (!previousSessions.length && activeArchive.length) {
        addMemorySection(
            "EARLIER TURNS FROM THE ACTIVE CHAT",
            "",
            activeArchive,
            { firstCount: 2, lastCount: 4, extraCount: 4, maxMessageLength: 300 }
        );
    }

    if (!memorySections.length) return "";
    return `${memoryHeader}\n\n${memorySections.join("\n\n")}`.slice(0, MAX_CHAT_MEMORY_CHARS);
}

function updateChatSyncStatus() {
    if (!chatSyncStatus) return;
    const pendingWrites = currentUserId
        ? [...pendingChatWrites.values()].filter(write => write.userId === currentUserId)
        : [];
    const hasPendingWrites = pendingWrites.length > 0;
    const hasLocalCopies = pendingWrites.every(write => write.deviceCached === true);
    const failure = pendingWrites.find(write => write.errorCode)?.errorCode || "";
    const historyFailure = chatHistoryIssueCode;
    const appCheckFailure = /app.?check|attest|integrity/i.test(failure);
    const denied = /permission-denied|unauthorized/i.test(failure);
    const offline = /unavailable|network|deadline-exceeded|cancelled/i.test(failure);
    const oversized = /invalid-argument|resource-exhausted/i.test(failure);
    const historyDenied = /permission-denied|unauthorized/i.test(historyFailure);
    chatSyncStatus.textContent = hasPendingWrites
        ? !hasLocalCopies
            ? "A chat could not be saved on this device. Check available storage."
            : oversized
                ? "This message is too large to sync. Its saved copy is still on this device."
                : appCheckFailure
                    ? "Firebase app verification blocked cloud sync. The chat is saved here; tap to retry."
                    : denied
                        ? "Firebase denied cloud sync. The chat is saved here; tap to retry."
                        : offline
                            ? "Cloud sync is paused. The chat is saved here; tap to retry."
                            : "Cloud sync failed. The chat is saved here; tap to retry."
        : chatHistoryLoadIssue
            ? historyDenied
                ? "Firebase denied access to cloud chat history. Showing device copies; tap to retry."
                : "Cloud history could not load. Showing device copies; tap to retry."
            : "";
    chatSyncStatus.hidden = !hasPendingWrites && !chatHistoryLoadIssue;
    chatSyncStatus.disabled = oversized || (!hasPendingWrites && !chatHistoryLoadIssue);
}

async function retryPendingChatWrites(userId = currentUserId) {
    if (!userId || userId !== currentUserId) return;

    for (const [messageId, write] of pendingChatWrites) {
        if (write.userId !== userId) continue;
        try {
            await setDoc(doc(db, "Users", userId, "Chats", messageId), {
                text: write.text,
                sender: write.sender,
                time: serverTimestamp()
            });
            if (pendingChatWrites.get(messageId) === write) pendingChatWrites.delete(messageId);
            const messages = messagesByChatId.get(write.chatId) || [];
            if (!messages.some(message => message.id === messageId)) {
                messages.push({
                    id: messageId,
                    text: write.text,
                    sender: write.sender,
                    time: write.time || Date.now()
                });
                messagesByChatId.set(write.chatId, messages);
                refreshChatSessions();
                renderChatList();
            }
            await saveDeviceChatCacheMessage(
                userId,
                write.chatId,
                { id: messageId, text: write.text, sender: write.sender, time: write.time || Date.now() },
                true
            ).catch(error => console.warn("The synced chat could not refresh its on-device copy.", error));
        } catch (error) {
            write.errorCode = `${error?.code || error?.name || "sync-failed"} ${error?.message || ""}`.slice(0, 240);
            console.warn("A saved chat is still waiting to sync.", error);
        }
    }

    updateChatSyncStatus();
}

async function saveMessage(text, sender, chatId = activeChatId) {
    if (!text || !chatId) return null;

    if (!currentUserId || isTemporaryChat(chatId)) {
        const messages = messagesByChatId.get(chatId) || [];
        const messageId = chatId + CHAT_MESSAGE_MARKER + "guest-" + crypto.randomUUID();
        messages.push({ id: messageId, text, sender, time: Date.now() });
        messagesByChatId.set(chatId, messages);
        refreshChatSessions();
        renderChatList();
        return messageId;
    }

    const userId = currentUserId;
    const messageId = chatId + CHAT_MESSAGE_MARKER + crypto.randomUUID();
    const savedAt = Date.now();
    const localMessage = { id: messageId, text, sender, time: savedAt };
    const messages = messagesByChatId.get(chatId) || [];
    messages.push(localMessage);
    messagesByChatId.set(chatId, messages);
    refreshChatSessions();
    renderChatList();

    const pendingWrite = { userId, chatId, text, sender, time: savedAt, deviceCached: false };
    pendingChatWrites.set(messageId, pendingWrite);
    try {
        await saveDeviceChatCacheMessage(userId, chatId, localMessage, false);
        pendingWrite.deviceCached = true;
    } catch (error) {
        console.warn("This chat could not be cached on the device.", error);
    }
    try {
        await setDoc(
            doc(db, "Users", userId, "Chats", messageId),
            {
                text,
                sender,
                time: serverTimestamp()
            }
        );
        if (pendingChatWrites.get(messageId) === pendingWrite) pendingChatWrites.delete(messageId);
        await saveDeviceChatCacheMessage(userId, chatId, localMessage, true)
            .catch(error => console.warn("The synced chat could not refresh its on-device copy.", error));
        updateChatSyncStatus();
        console.log("Firebase: Message saved.");
    } catch (error) {
        pendingWrite.errorCode = `${error?.code || error?.name || "sync-failed"} ${error?.message || ""}`.slice(0, 240);
        console.error("Firebase Save Error:", error);
        updateChatSyncStatus();
    }

    return messageId;
}


// =======================================
// FIREBASE: LOAD CHAT SESSIONS
// =======================================

async function loadOldChats(userId = currentUserId) {
    if (!userId) return;

    const activeTemporaryChatId = isTemporaryChat() ? activeChatId : null;
    const temporaryMessages = [...temporaryChatIds]
        .map(chatId => [chatId, messagesByChatId.get(chatId)])
        .filter(([, messages]) => messages);
    const fallbackRecords = new Map();
    const preserveAccountMemory = loadedChatHistoryFor === userId || chatHistoryLoadIssue;
    if (preserveAccountMemory) {
        messagesByChatId.forEach((messages, chatId) => {
            if (isTemporaryChat(chatId)) return;
            messages.forEach(message => {
                fallbackRecords.set(
                    message.id,
                    deviceChatCacheRecord(userId, chatId, message, true)
                );
            });
        });
    }

    for (const [messageId, write] of pendingChatWrites) {
        if (write.userId !== userId) continue;
        const localMessage = (messagesByChatId.get(write.chatId) || [])
            .find(message => message.id === messageId);
        if (localMessage) {
            fallbackRecords.set(messageId, deviceChatCacheRecord(userId, write.chatId, localMessage, false));
        } else {
            fallbackRecords.set(messageId, deviceChatCacheRecord(
                userId,
                write.chatId,
                { id: messageId, text: write.text, sender: write.sender, time: write.time },
                false
            ));
        }
    }

    messagesByChatId.clear();
    temporaryMessages.forEach(([chatId, messages]) => messagesByChatId.set(chatId, messages));

    let cachedMessages = [];
    try {
        cachedMessages = await readDeviceChatCache(userId);
    } catch (error) {
        console.warn("On-device chat history could not be read.", error);
    }
    if (currentUserId !== userId) return;

    cachedMessages.forEach(record => fallbackRecords.set(record.messageId, record));
    fallbackRecords.forEach(record => {
        const messages = messagesByChatId.get(record.chatId) || [];
        if (!messages.some(message => message.id === record.messageId)) {
            messages.push({
                id: record.messageId,
                text: record.text,
                sender: record.sender,
                time: record.time,
                chatTitle: record.chatTitle,
                pinned: record.pinned
            });
            messagesByChatId.set(record.chatId, messages);
        }
        if (!record.synced && !pendingChatWrites.has(record.messageId)) {
            pendingChatWrites.set(record.messageId, {
                userId,
                chatId: record.chatId,
                text: record.text,
                sender: record.sender,
                time: record.time,
                deviceCached: true
            });
        }
    });
    refreshChatSessions();
    renderChatList();

    try {
        const chatsRef = collection(db, "Users", userId, "Chats");
        const snapshot = await getDocs(chatsRef);
        if (currentUserId !== userId) return;

        const preservedTemporaryMessages = [...temporaryChatIds]
            .map(chatId => [chatId, messagesByChatId.get(chatId)])
            .filter(([, messages]) => messages);
        const remoteRecords = [];
        const remoteMessageIds = new Set();
        messagesByChatId.clear();

        snapshot.docs.forEach(docSnap => {
            const data = docSnap.data();
            const message = normalizeStoredChatMessage(data);
            if (!message) return;

            const chatId = chatIdFromMessageDocId(docSnap.id, data);
            remoteMessageIds.add(docSnap.id);
            const messages = messagesByChatId.get(chatId) || [];
            const storedMessage = { id: docSnap.id, ...message };
            messages.push(storedMessage);
            messagesByChatId.set(chatId, messages);
            remoteRecords.push(deviceChatCacheRecord(userId, chatId, storedMessage, true));
            pendingChatWrites.delete(docSnap.id);
        });

        preservedTemporaryMessages.forEach(([chatId, messages]) => messagesByChatId.set(chatId, messages));

        const pendingRecords = [];
        for (const [messageId, record] of fallbackRecords) {
            if (record.synced || remoteMessageIds.has(messageId)) continue;
            const messages = messagesByChatId.get(record.chatId) || [];
            if (!messages.some(message => message.id === messageId)) {
                messages.push({
                    id: messageId,
                    text: record.text,
                    sender: record.sender,
                    time: record.time,
                    chatTitle: record.chatTitle,
                    pinned: record.pinned
                });
                messagesByChatId.set(record.chatId, messages);
            }
            pendingChatWrites.set(messageId, {
                userId,
                chatId: record.chatId,
                text: record.text,
                sender: record.sender,
                time: record.time,
                deviceCached: true
            });
            pendingRecords.push(record);
        }

        messagesByChatId.forEach(messages => {
            messages.sort((left, right) => timestampMillis(left.time) - timestampMillis(right.time));
        });
        await replaceDeviceChatCacheForUser(userId, [...remoteRecords, ...pendingRecords])
            .catch(error => console.warn("Cloud history loaded, but its local copy could not be refreshed.", error));

        chatHistoryLoadIssue = false;
        chatHistoryIssueCode = "";
        refreshChatSessions();

        if (activeTemporaryChatId) openChat(activeTemporaryChatId);
        else startNewChat();
        updateChatSyncStatus();
        void retryPendingChatWrites(userId);

        console.log("Firebase: Loaded " + chatSessions.length + " chat sessions.");
    } catch (error) {
        if (currentUserId !== userId) return;

        console.error("Firebase Load Error:", error);
        chatHistoryLoadIssue = true;
        chatHistoryIssueCode = String(error?.code || error?.name || error?.message || "history-load-failed").slice(0, 240);
        refreshChatSessions();

        if (activeTemporaryChatId) openChat(activeTemporaryChatId);
        else startNewChat();
        updateChatSyncStatus();
    }
}

async function ensureChatHistoryLoaded(userId = currentUserId) {
    if (!userId) return;
    if (chatHistoryReady && loadedChatHistoryFor === userId) return;
    if (chatHistoryLoadPromise && chatHistoryLoadUserId === userId) {
        return chatHistoryLoadPromise;
    }

    chatHistoryReady = false;
    chatHistoryLoadUserId = userId;
    const loadPromise = loadOldChats(userId);
    chatHistoryLoadPromise = loadPromise;

    try {
        await loadPromise;
        if (currentUserId === userId) {
            loadedChatHistoryFor = chatHistoryLoadIssue ? null : userId;
            chatHistoryReady = !chatHistoryLoadIssue;
        }
    } finally {
        if (chatHistoryLoadPromise === loadPromise) {
            chatHistoryLoadPromise = null;
            chatHistoryLoadUserId = null;
        }
    }
}


// =======================================
// GOOGLE LOGIN
// =======================================

async function signInWithGoogleAccountChooser() {
    let user;
    if (window.Capacitor?.getPlatform?.() === "android") {
        const firebaseAuthentication = await getCapacitorPlugin("FirebaseAuthentication");
        let nativeResult;
        let usedAlternateSignIn = false;
        try {
            nativeResult = await firebaseAuthentication.signInWithGoogle({
                skipNativeAuth: true,
                useCredentialManager: true
            });
        } catch (credentialManagerError) {
            if (isGoogleSignInCancelled(credentialManagerError)) throw credentialManagerError;
            console.warn("Google Credential Manager did not start; trying the Android Google sign-in screen.", credentialManagerError);
            setGoogleLoginStatus("Opening Google’s sign-in screen…");
            usedAlternateSignIn = true;
            try {
                nativeResult = await firebaseAuthentication.signInWithGoogle({
                    skipNativeAuth: true,
                    useCredentialManager: false
                });
            } catch (fallbackError) {
                throw Object.assign(new Error(fallbackError?.message || String(fallbackError)), {
                    code: fallbackError?.code,
                    credentialManagerCode: credentialManagerError?.code || ""
                });
            }
        }
        let idToken = nativeResult?.credential?.idToken;
        if (!idToken && !usedAlternateSignIn) {
            setGoogleLoginStatus("Opening Google’s sign-in screen…");
            nativeResult = await firebaseAuthentication.signInWithGoogle({
                skipNativeAuth: true,
                useCredentialManager: false
            });
            idToken = nativeResult?.credential?.idToken;
        }
        if (!idToken) throw Object.assign(new Error("Google sign-in did not return an ID token."), { code: "GOOGLE_ID_TOKEN_MISSING" });
        setGoogleLoginStatus("Connecting your Google account to Firebase…");
        const credential = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, credential);
        user = result.user;
    } else {
        googleProvider.setCustomParameters({ prompt: "select_account" });
        const result = await signInWithPopup(auth, googleProvider);
        user = result.user;
    }
    try {
        await setDoc(doc(db, "Users", user.uid), {
            name: user.displayName || "User",
            email: user.email || "",
            photo: user.photoURL || "",
            lastSeenAt: serverTimestamp()
        }, { merge: true });
    } catch (profileError) {
        console.error("Firebase Profile Save Error:", profileError);
    }
    console.log("Google Login Successful.");
}

function isGoogleSignInCancelled(error) {
    const description = `${error?.code || ""} ${error?.message || error || ""}`.toLowerCase();
    return /cancel|cancelled|canceled|dismissed/.test(description);
}

function setGoogleLoginStatus(message) {
    if (!googleLoginStatus || window.Capacitor?.getPlatform?.() !== "android") return;
    googleLoginStatus.textContent = message;
    googleLoginStatus.hidden = !message;
}

function getGoogleSignInFailureMessage(error) {
    const code = String(error?.code || error?.credentialManagerCode || "").trim().slice(0, 64);
    const details = `${code} ${error?.message || error || ""}`.toLowerCase();
    if (/operation[-_ ]not[-_ ]allowed|provider.*disabled/.test(details)) {
        return "Google sign-in is disabled for this Firebase project. Enable Google in Firebase Authentication sign-in providers.";
    }
    if (/developer.?error|(?:^|\D)10(?:\D|$)/.test(details)) {
        return "Google rejected this app’s OAuth setup. Check that package com.cadencea.ai and this APK’s signing certificate are registered in Firebase.";
    }
    if (/invalid[-_ ]credential|invalid[-_ ]idp[-_ ]response|invalid google id token/.test(details)) {
        return "Google returned a sign-in token Firebase rejected. Check the Google provider and Android OAuth client setup.";
    }
    if (/app[-_ ]not[-_ ]authorized|unauthorized[-_ ]domain|api_key_http_referrer_blocked/.test(details)) {
        return "Firebase does not authorize this app’s sign-in configuration. The diagnostic code is shown below.";
    }
    if (/network[-_ ]request[-_ ]failed|network error|unable to resolve host|timeout/.test(details)) {
        return "Firebase could not reach its sign-in service. Check for a VPN, firewall, or DNS filter blocking Google services.";
    }
    const numericCode = details.match(/(?:^|\D)(12500|12501|10)(?:\D|$)/)?.[1];
    const diagnosticCode = code || numericCode || "not returned";
    return `Google sign-in failed (code: ${diagnosticCode}). This is not necessarily a connection problem; share this code to identify the cause.`;
}

async function handleGoogleLogin() {
    if (googleLoginInProgress) return;
    googleLoginInProgress = true;
    const loginButtons = [googleLogin, loginPromptButton, switchAccountButton].filter(Boolean);
    const previousLabels = new Map(loginButtons.map(button => [button, button.textContent]));
    loginButtons.forEach(button => { button.disabled = true; });
    if (googleLogin && !googleLogin.hidden) googleLogin.textContent = "Opening…";
    if (window.Capacitor?.getPlatform?.() === "android") {
        setGoogleLoginStatus("Opening Google’s account picker…");
    }

    try {
        await signInWithGoogleAccountChooser();
    } catch (error) {
        console.error("Google Login Error:", { code: error?.code || "", credentialManagerCode: error?.credentialManagerCode || "" }, error);
        if (isGoogleSignInCancelled(error)) {
            setGoogleLoginStatus("Google sign-in was closed. Tap Sign in to try again.");
        } else {
            const message = getGoogleSignInFailureMessage(error);
            setGoogleLoginStatus(message);
            addMessage(message, "ai");
        }
    } finally {
        googleLoginInProgress = false;
        loginButtons.forEach(button => {
            button.disabled = false;
            button.textContent = previousLabels.get(button);
        });
    }
}

googleLogin?.addEventListener("click", handleGoogleLogin);
loginPromptButton?.addEventListener("click", handleGoogleLogin);
switchAccountButton?.addEventListener("click", handleGoogleLogin);
saveUserSettingsButton?.addEventListener("click", saveUserPreferences);
input?.addEventListener("input", resizePrompt);
window.addEventListener("resize", resizePrompt);
temporaryChatToggle?.addEventListener("click", () => {
    if (!activeChatId || startedConversationChatIds.has(activeChatId)
        || (messagesByChatId.get(activeChatId) || []).length) return;
    if (isTemporaryChat()) temporaryChatIds.delete(activeChatId);
    else temporaryChatIds.add(activeChatId);
    updateTemporaryChatToggle();
});
sidebarProfileToggle?.addEventListener("click", toggleProfileMenu);
chatSearchInput?.addEventListener("input", renderChatList);
themeToggle?.addEventListener("click", () => {
    applyColorTheme(document.body.classList.contains("dark") ? "light" : "dark", true);
});


// =======================================
// AUTO LOGIN
// =======================================

// Show the welcome state while Firebase restores the last session. The send
// handler waits for the observer so a delayed account restore cannot save a
// signed-in user's first message as a guest chat.
if (chat && !activeChatId) startNewChat();

onAuthStateChanged(auth, async (user) => {
    authStateKnown = true;

    if (user) setGoogleLoginStatus("");

    if (!user) {

        activeRequestController?.abort();
        isSending = false;
        isVoiceTranscribing = false;
        if (send) {
            send.disabled = false;
            send.hidden = false;
        }
        if (stopResponseButton) {
            stopResponseButton.disabled = false;
            stopResponseButton.hidden = true;
        }
        currentUserId = null;
        chatHistoryLoadIssue = false;
        chatHistoryIssueCode = "";
        updateChatSyncStatus();
        chatHistoryReady = false;
        loadedChatHistoryFor = null;
        chatHistoryLoadPromise = null;
        chatHistoryLoadUserId = null;
        activeChatId = null;
        temporaryChatIds.clear();
        startedConversationChatIds.clear();
        chatSelectionMode = false;
        isDeletingChats = false;
        selectedChatIds.clear();
        chatSessions = [];
        messagesByChatId.clear();
        dailyUsage = null;
        dailyUsageUserId = null;
        updateStorageUsageMeter();
        loadUserPreferences(null);

        if (chat) chat.replaceChildren();
        updateSidebarAccount(null);
        renderChatList();
        closeSidebar();
        startNewChat();
        await refreshDailyUsage();
        return;

    }

    if (currentUserId !== user.uid) {
        chatHistoryLoadIssue = false;
        chatHistoryIssueCode = "";
        loadedChatHistoryFor = null;
        chatHistoryReady = false;
        activeRequestController?.abort();
        activeRequestController = null;
        isSending = false;
        if (send) {
            send.disabled = false;
            send.hidden = false;
        }
        if (stopResponseButton) stopResponseButton.hidden = true;
        dailyUsage = null;
        dailyUsageUserId = null;
    }
    currentUserId = user.uid;
    loadUserPreferences(user.uid);
    renderDailyUsage();
    updateSidebarAccount(user);

    await ensureChatHistoryLoaded(user.uid);
    void retryPendingChatWrites(user.uid);
    await refreshDailyUsage();

});

window.addEventListener("focus", () => {
    refreshHomeGreeting();
    refreshDailyUsage();
    if (currentUserId) {
        if (chatHistoryLoadIssue) void ensureChatHistoryLoaded(currentUserId);
        void retryPendingChatWrites(currentUserId);
    }
});
window.setInterval(refreshHomeGreeting, 60_000);
document.addEventListener("visibilitychange", refreshHomeGreeting);
window.addEventListener("online", () => {
    if (currentUserId) void retryPendingChatWrites(currentUserId);
});
chatSyncStatus?.addEventListener("click", () => {
    if (!currentUserId) return;
    if ([...pendingChatWrites.values()].some(write => write.userId === currentUserId)) void retryPendingChatWrites(currentUserId);
    else if (chatHistoryLoadIssue) void ensureChatHistoryLoaded(currentUserId);
});

if (sidebarToggle) {
    sidebarToggle.addEventListener("click", toggleSidebar);
    syncSidebarToggleState();
}

window.addEventListener("resize", syncSidebarToggleState);

if (newChatButton) {
    newChatButton.addEventListener("click", () => {
        startNewChat();
        closeSidebar();
    });
}

if (selectChatsButton) {
    selectChatsButton.addEventListener("click", () => {
        setChatSelectionMode(!chatSelectionMode);
    });
}

if (selectAllChatsCheckbox) {
    selectAllChatsCheckbox.addEventListener("change", () => {
        if (selectAllChatsCheckbox.checked) {
            getRenderableChatSessions().forEach(session => selectedChatIds.add(session.id));
        } else {
            selectedChatIds.clear();
        }
        renderChatList();
    });
}

if (deleteSelectedChatsButton) {
    deleteSelectedChatsButton.addEventListener("click", deleteSelectedChats);
}

if (settingsButton && settingsPanel) {
    settingsButton.addEventListener("click", () => {
        settingsPanel.hidden = !settingsPanel.hidden;
        settingsButton.setAttribute("aria-expanded", String(!settingsPanel.hidden));
    });
}

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        activeRequestController?.abort();
        try {
            if (window.Capacitor?.getPlatform?.() === "android") {
                const firebaseAuthentication = await getCapacitorPlugin("FirebaseAuthentication");
                await firebaseAuthentication.signOut();
            }
            await signOut(auth);
        } catch (error) {
            console.error("Sign out failed:", error);
            addMessage("I couldn't log you out. Please try again.", "ai");
        }
    });
}

document.addEventListener("click", event => {
    const target = event.target;
    if (profileMenu && !profileMenu.hidden
        && !profileMenu.contains(target)
        && !sidebarProfileToggle?.contains(target)) {
        closeProfileMenu();
    }

    if (chatList && !target.closest?.(".chat-row-menu, .chat-row-menu-trigger")) {
        chatList.querySelectorAll(".chat-row-menu").forEach(menu => { menu.hidden = true; });
        chatList.querySelectorAll(".chat-row-menu-trigger").forEach(trigger => {
            trigger.setAttribute("aria-expanded", "false");
        });
    }

    const isMobile = window.matchMedia(SIDEBAR_MOBILE_QUERY).matches;
    if (isMobile && sidebar && !sidebar.contains(target) && !sidebarToggle?.contains(target)) {
        closeSidebar();
    }
});

document.addEventListener("keydown", event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && chatSearchInput) {
        event.preventDefault();
        chatSearchInput.focus();
    }

    if (event.key === "Escape") {
        closeProfileMenu();
        closeSidebar();
    }
});


// =======================================
// AI REPLY
// =======================================

async function aiReply(text, image, savedMessageId, signal, chatId, attachmentType = null, task = "auto", audio = null, documentAttachment = null, allowDeviceImageStorage = false) {
    const requestUserId = currentUserId;

    if (signal.aborted) {
        if (currentUserId === requestUserId) addMessage("Response stopped.", "ai");
        return;
    }

    const typing = document.createElement("div");
    let responseMessage = null;
    let displayedReply = "";
    let imageProgressTimer = null;
    let imageProgressValue = 20;
    const updateImageProgress = value => {
        imageProgressValue = Math.max(0, Math.min(100, Math.round(value)));
        const progressLabel = typing.querySelector(".image-gen-percent");
        const progressBar = typing.querySelector(".image-gen-progress");
        const progressFill = typing.querySelector(".image-gen-progress-fill");
        if (progressLabel) progressLabel.textContent = `${imageProgressValue}% done`;
        if (progressBar) {
            progressBar.setAttribute("aria-valuenow", String(imageProgressValue));
            progressBar.setAttribute("aria-valuetext", `${imageProgressValue}% done`);
        }
        if (progressFill) progressFill.style.width = `${imageProgressValue}%`;
    };

    typing.className = "message ai";

    if (task === "image") {
        typing.classList.add("image-gen-loading");
        typing.innerHTML = `
            <div class="image-gen-loading-copy">
                <span class="image-gen-bolt" aria-hidden="true">ϟ</span>
                <div class="image-gen-progress-copy">
                    <div class="image-gen-progress-heading">
                        <span>Lighting up your image…</span>
                        <strong class="image-gen-percent">20% done</strong>
                    </div>
                    <div class="image-gen-progress" role="progressbar" aria-label="Approximate image generation progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="20" aria-valuetext="20% done">
                        <span class="image-gen-progress-fill"></span>
                    </div>
                    <span class="image-gen-progress-note">Estimated progress</span>
                </div>
            </div>
        `;
        imageProgressTimer = window.setInterval(() => {
            if (imageProgressValue >= 92) {
                window.clearInterval(imageProgressTimer);
                imageProgressTimer = null;
                return;
            }
            updateImageProgress(imageProgressValue + 1);
        }, 900);
    } else {
        typing.innerHTML = `
            <div class="typing">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
    }

    chat.appendChild(typing);

    scrollChatToLatest();

    try {

        // -----------------------------
        // GET CHAT HISTORY
        // -----------------------------

        const currentMessages = [...(messagesByChatId.get(chatId) || [])]
            .sort((left, right) => timestampMillis(left.time) - timestampMillis(right.time));
        const currentMessageWasSaved = Boolean(
            savedMessageId && currentMessages.some(message => message.id === savedMessageId)
        );
        const firstUserTurns = currentMessages.filter(message => message.sender === "user").length;
        const hasAssistantReply = currentMessages.some(message => message.sender === "ai");
        const shouldGenerateChatTitle = Boolean(requestUserId)
            && chatId !== LEGACY_CHAT_ID
            && firstUserTurns === 1
            && !hasAssistantReply;

        const currentHistory = currentMessages.slice(-12).map(message => {
            const isCurrentPrompt = message.id === savedMessageId;
            const maxLength = isCurrentPrompt ? MAX_PROMPT_LENGTH : 3_000;
            const messageText = stripDeviceImageMarkers(message.text);
            const content = isCurrentPrompt && text
                ? text
                : messageText.length > maxLength
                    ? `${messageText.slice(0, maxLength - 1)}…`
                    : messageText;

            return {
                role: message.sender === "ai" ? "model" : "user",
                content
            };
        });

        if (!currentMessageWasSaved) {
            currentHistory.push({
                role: "user",
                content: text || (documentAttachment
                    ? `Please read the attached document: ${documentAttachment.name}.`
                    : image ? "Please describe the attached image." : "[Attachment]")
            });
        }

        const conversationMemory = chatMemoryFor(chatId, text);
        const recentHistory = currentHistory.slice(-15);
        console.log(
            "Saved chat context:",
            conversationMemory ? `${conversationMemory.length} characters attached` : "no earlier chats found"
        );

        // -----------------------------
        // BACKEND REQUEST
        // -----------------------------

        console.log("Connecting to Cadencea AI Backend...");

        console.log("Image:", image ? "YES" : "NO");

        const currentUser = auth.currentUser;
        const idToken = await currentUser?.getIdToken();

        let requestBody;
        if (task === "image") {
            requestBody = { action: "generate-image", task, prompt: text };
        } else if (task.startsWith("transcribe-")) {
            requestBody = {
                action: "transcribe",
                task,
                audio: audio?.dataUri,
                audioName: audio?.name,
                prompt: text
            };
        } else {
            requestBody = {
                history: recentHistory,
                memory: conversationMemory,
                image: image || null,
                documentText: documentAttachment?.text || "",
                documentName: documentAttachment?.name || "",
                pdfData: documentAttachment?.pdfDataUri || null,
                attachmentType,
                task,
                userContext: requestUserId ? {
                    name: userPreferences.name,
                    about: userPreferences.about
                } : null,
                customInstructions: requestUserId ? userPreferences.instructions : ""
            };
        }

        const requestHeaders = { "Content-Type": "application/json" };
        if (idToken) requestHeaders.Authorization = `Bearer ${idToken}`;

        const response = await fetch(

            BACKEND_URL,

            {

                method: "POST",

                headers: requestHeaders,

                body: JSON.stringify(requestBody),

                signal

            }

        );

        // -----------------------------
        // READ RESPONSE
        // -----------------------------

        const responseText = await response.text();

        if (signal.aborted) {
            throw new DOMException("Response stopped.", "AbortError");
        }

        console.log("Backend Status:", response.status);

        let data;

        try {

            data = JSON.parse(responseText);

        } catch {

            throw new Error(
                "Backend returned an invalid response."
            );

        }

        applyDailyUsage(data.usage, requestUserId);

        if (!response.ok) {

            throw new Error(
                data.error || `Backend Error: ${response.status}`
            );

        }

        // -----------------------------
        // CHECK AI REPLY
        // -----------------------------

        let reply = data.reply;

        if (!reply) {

            throw new Error(
                "Backend returned no AI reply."
            );

        }

        // Handle JSON formatted Gemini replies

        if (typeof reply === "string") {

            try {

                const parsed = JSON.parse(reply);

                reply =
                    parsed.candidates?.[0]
                        ?.content?.parts?.[0]?.text
                    || reply;

            } catch {

                // Normal text response.

            }

        }

        if (typeof reply !== "string") {

            reply = String(reply);

        }

        let generatedImageId = null;
        let generatedImageUrl = data.generatedImage || null;
        if (generatedImageUrl && allowDeviceImageStorage) {
            generatedImageId = await persistChatImage(generatedImageUrl, {
                chatId,
                kind: "generated",
                fileName: `cadei-image-${Date.now()}.jpg`
            });
            if (generatedImageId) {
                try {
                    const record = await readDeviceImageRecord(generatedImageId);
                    if (record?.blob) generatedImageUrl = createDeviceImageUrl(record.blob);
                } catch (error) {
                    console.warn("The generated image was saved but could not be prepared for display.", error);
                }
            }
        }

        if (task === "image") {
            if (imageProgressTimer !== null) {
                window.clearInterval(imageProgressTimer);
                imageProgressTimer = null;
            }
            updateImageProgress(100);
            await new Promise(resolve => window.setTimeout(resolve, 160));
            if (signal.aborted) throw new DOMException("Response stopped.", "AbortError");
        }

        // -----------------------------
        // REMOVE TYPING INDICATOR
        // -----------------------------

        typing.remove();

        // -----------------------------
        // DISPLAY AI MESSAGE
        // -----------------------------

        responseMessage = document.createElement("div");

        responseMessage.className = "message ai";

        const content = document.createElement("div");

        content.className = "message-content";

        responseMessage.appendChild(content);

        chat.appendChild(responseMessage);

        // -----------------------------
        // RENDER THE COMPLETE RESPONSE AT ONCE
        // -----------------------------

        displayedReply = typeMessage(responseMessage, reply);
        if (data.generatedImage) {
            const imageFrame = document.createElement("div");
            imageFrame.className = "generated-image-frame";

            const generatedImage = document.createElement("img");
            generatedImage.src = generatedImageUrl;
            generatedImage.className = "generated-chat-image";
            generatedImage.alt = "Image generated by Cadencea AI";
            imageFrame.appendChild(generatedImage);

            const downloadButton = document.createElement("a");
            downloadButton.href = generatedImageUrl;
            downloadButton.download = `cadei-image-${Date.now()}.jpg`;
            downloadButton.className = "generated-image-download";
            downloadButton.setAttribute("aria-label", "Download generated image");
            downloadButton.title = "Download image";
            downloadButton.innerHTML = `
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                    <path d="M10 2.75v9m0 0 3.5-3.5M10 11.75 6.5 8.25M3.5 13.25v3h13v-3" />
                </svg>
                <span>Download</span>
            `;
            imageFrame.appendChild(downloadButton);
            content.appendChild(imageFrame);

            const temporaryNote = document.createElement("small");
            temporaryNote.className = "generated-image-note";
            temporaryNote.textContent = generatedImageId
                ? "Saved in this browser on this device. It won’t sync to other devices."
                : "This image wasn’t saved on this device and won’t return after refresh.";
            content.appendChild(temporaryNote);
        }

        responseMessage.appendChild(createMessageActions(displayedReply));

        // -----------------------------
        // SAVE AI RESPONSE
        // -----------------------------

        const storedReply = data.generatedImage
            ? generatedImageId
                ? `${reply}\n[[CADEI_IMAGE:${generatedImageId}]]`
                : `${reply}\n[Generated image was not saved on this device.]`
            : reply;
        const assistantMessageId = await saveMessage(storedReply, "ai", chatId);

        if (shouldGenerateChatTitle && assistantMessageId && !isTemporaryChat(chatId)) {
            const titleUserId = currentUserId;
            requestChatTitle(text, reply, chatId)
                .then(title => {
                    if (title) {
                        return persistGeneratedChatTitle(
                            chatId,
                            assistantMessageId,
                            title,
                            titleUserId
                        );
                    }
                    return null;
                })
                .catch(error => console.warn("AI chat title generation failed.", error));
        }

        console.log("Cadencea AI: Reply delivered.");

    } catch (error) {

        typing.remove();

        if (signal.aborted || error?.name === "AbortError") {
            if (responseMessage) responseMessage.remove();
            if (currentUserId === requestUserId) addMessage("Response stopped.", "ai");
            return;
        }

        console.error("AI Communication Error:", error);

        const isDailyLimit = /Daily (image upload|document upload) limit reached/i.test(error.message);
        const isNetworkError = error instanceof TypeError
            || /failed to fetch|networkerror|load failed/i.test(error?.message || "");
        addMessage(
            isDailyLimit
                ? "Your Daily Free Usage Limit Is Reached..."
                : isNetworkError
                    ? "I couldn't reach Cadei's server. Check your internet connection and try again."
                : task === "image"
                    ? error instanceof Error && error.message && !error.message.startsWith("Backend Error:")
                        ? error.message
                        : "The image service is temporarily unavailable. Please try again in a little while."
                    : "Sorry Cadencea Servers Are in Too Rush at this hour, Try again after few minutes",
            "ai"
        );

    } finally {

        if (imageProgressTimer !== null) {
            window.clearInterval(imageProgressTimer);
            imageProgressTimer = null;
        }

        typing.remove();

    }

}


// =======================================
// SEND MESSAGE
// =======================================

function animatePromptToMessage(sourceRect, message, text) {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!sourceRect || !message || !text || text.length > 180 || reduceMotion || !Element.prototype.animate) return;

    const targetRect = message.getBoundingClientRect();
    if (!targetRect.width || !targetRect.height) return;

    const flight = document.createElement("div");
    const flightText = text.replace(/\s+/g, " ").trim();
    flight.className = "sent-message-flight";
    flight.textContent = flightText.length > 180
        ? `${flightText.slice(0, 177)}…`
        : flightText;

    const flightWidth = Math.min(Math.max(sourceRect.width, 220), 440);
    flight.style.left = `${sourceRect.left}px`;
    flight.style.top = `${sourceRect.top}px`;
    flight.style.width = `${flightWidth}px`;
    document.body.appendChild(flight);

    const scale = Math.min(1, targetRect.width / flightWidth);
    const offsetX = targetRect.left - sourceRect.left;
    const offsetY = targetRect.top - sourceRect.top;
    message.classList.add("message-flight-pending");

    const animation = flight.animate(
        [
            { transform: "translate(0, 0) scale(1)", opacity: 0.96 },
            {
                transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
                opacity: 0.15
            }
        ],
        {
            duration: 560,
            easing: "cubic-bezier(.2, .78, .25, 1)",
            fill: "forwards"
        }
    );

    const finishAnimation = () => {
        flight.remove();
        message.classList.remove("message-flight-pending");
        message.classList.add("message-flight-arrived");
        window.setTimeout(() => message.classList.remove("message-flight-arrived"), 240);
    };

    animation.finished.then(finishAnimation, finishAnimation);
}

const TASK_LABELS = Object.freeze({
    auto: "Auto select",
    quick: "Quick Tasks",
    coding: "Coding & Daily Agent",
    writing: "Writing & Analysis",
    reasoning: "Advanced Reasoning",
    general: "General AI Assistant",
    agent: "AI Agent",
    bulk: "Bulk Processing",
    efficient: "Lightweight Specialist",
    image: "Image Generation",
    "transcribe-fast": "Fast Transcription",
    "transcribe-accurate": "Accurate Transcription"
});

function inferTaskFromPrompt(prompt, { hasImage = false, hasAudio = false } = {}) {
    const text = String(prompt || "").toLowerCase();
    if (hasAudio || /\b(transcribe|transcription|speech.to.text|subtitles from audio)\b/.test(text)) {
        return /\b(accurate|accuracy|quality|verbatim|exact)\b/.test(text)
            ? "transcribe-accurate"
            : "transcribe-fast";
    }
    if (/\b(generate|create|draw|make|design)\b.{0,45}\b(image|picture|illustration|poster|artwork|logo)\b/.test(text)
        || /\b(image|picture|illustration|poster|artwork)\b.{0,35}\b(generate|create|draw|make)\b/.test(text)) {
        return "image";
    }
    if (/\b(code|coding|debug|bug|function|program|javascript|python|sql|html|css|api|compile|error in)\b/.test(text)) return "coding";
    if (/\b(prove|derive|calculate|solve|logic|logical|reason|think hard|step by step|complex|math|equation)\b/.test(text)) return "reasoning";
    if (/\b(write|rewrite|draft|essay|story|poem|article|email|creative|analy[sz]e|analysis)\b/.test(text)) return "writing";
    if (/\b(plan|planning|workflow|agent|multi.step|automate|automation)\b/.test(text)) return "agent";
    if (/\b(classify|classification|extract|bulk|batch|short summary|summarize briefly)\b/.test(text)) return "bulk";
    if (/\b(quick|brief|short answer|in one line|tl;dr)\b/.test(text)) return "quick";
    if (hasImage) return "general";
    return text.length <= 120 ? "quick" : "general";
}

function showTaskSuggestion(prompt, suggestedTask, currentTask) {
    if (!taskSuggestionBanner || !taskSuggestionText) return;
    const compactPrompt = prompt.replace(/\s+/g, " ").trim();
    const excerpt = compactPrompt.length > 74 ? compactPrompt.slice(0, 71) + "…" : compactPrompt;
    taskSuggestionText.textContent = `“${excerpt}” looks better suited to ${TASK_LABELS[suggestedTask]}. Switch tasks?`;
    pendingTaskSuggestion = { suggestedTask, currentTask };
    taskSuggestionBanner.hidden = false;
}

function closeTaskSuggestion() {
    pendingTaskSuggestion = null;
    if (taskSuggestionBanner) taskSuggestionBanner.hidden = true;
}

acceptTaskSuggestion?.addEventListener("click", () => {
    const choice = pendingTaskSuggestion;
    if (!choice || !taskMode) return;
    taskMode.value = choice.suggestedTask;
    taskMode.dispatchEvent(new Event("change"));
    closeTaskSuggestion();
    sendMessage({ animateFromComposer: true, skipTaskSuggestion: true });
});

dismissTaskSuggestion?.addEventListener("click", () => {
    const choice = pendingTaskSuggestion;
    if (!choice) return;
    closeTaskSuggestion();
    sendMessage({ animateFromComposer: true, forcedTask: choice.currentTask, skipTaskSuggestion: true });
});

async function sendMessage({ animateFromComposer = false, forcedTask = null, skipTaskSuggestion = false } = {}) {

    if (isSending || isVoiceTranscribing || isDeletingChats) return;
    if (!authStateKnown) {
        setGoogleLoginStatus("Checking your account. Your message is still here; please try again in a moment.");
        return;
    }

    if (currentUserId && !isTemporaryChat() && !chatHistoryReady) {
        await ensureChatHistoryLoaded(currentUserId);
    }

    if (currentUserId && auth.currentUser?.uid !== currentUserId) return;

    if (!activeChatId) startNewChat();
    const requestChatId = activeChatId;

    const text = input.value.trim();
    const composerRect = (animateFromComposer || text) && input
        ? input.getBoundingClientRect()
        : null;

    const imageToSend = selectedImage;
    const imageFileName = imageUpload?.files?.[0]?.name
        || cameraUpload?.files?.[0]?.name
        || "uploaded-image";
    const documentToSend = selectedDocument;
    const audioToSend = selectedAudio;
    const textForAI = text || (documentToSend
        ? `Please read the attached document: ${documentToSend.name}.`
        : imageToSend ? "Please describe the attached image." : "");
    const requestedTask = forcedTask || taskMode?.value || "auto";
    let inferredTask = inferTaskFromPrompt(text, {
        hasImage: Boolean(imageToSend),
        hasAudio: Boolean(audioToSend)
    });
    if (audioToSend && requestedTask.startsWith("transcribe-")) inferredTask = requestedTask;
    if (requestedTask === "image" && ["quick", "general"].includes(inferredTask)) inferredTask = "image";
    const task = requestedTask === "auto" ? inferredTask : requestedTask;
    const attachmentType = imageToSend ? "image" : documentToSend ? "document" : audioToSend ? "audio" : null;

    if (!text && !imageToSend && !documentToSend && !audioToSend) return;

    if (task === "image" && !text) {
        addMessage("Describe the image you want me to create.", "ai");
        return;
    }

    if (task === "image" && (imageToSend || documentToSend)) {
        addMessage("Remove the attached file first. Image generation uses a written prompt.", "ai");
        return;
    }

    if (task === "image" && text.length > 4_000) {
        addMessage("Image prompts are limited to 4,000 characters.", "ai");
        return;
    }

    if (!skipTaskSuggestion && requestedTask !== "auto" && requestedTask !== "image" && task !== inferredTask) {
        showTaskSuggestion(text || "Transcribe this audio", inferredTask, requestedTask);
        return;
    }

    if (task.startsWith("transcribe-") && !audioToSend) {
        addMessage("Attach an audio file first, then choose Fast or Accurate Transcription.", "ai");
        return;
    }

    if (audioToSend && !task.startsWith("transcribe-")) {
        addMessage("Choose Fast or Accurate Transcription to send this audio file.", "ai");
        return;
    }

    let allowDeviceImageStorage = false;
    if ((imageToSend || task === "image") && currentUserId && !isTemporaryChat()) {
        allowDeviceImageStorage = await requestDeviceImageStorageConsent();
        if (auth.currentUser?.uid !== currentUserId) return;
    }

    startedConversationChatIds.add(requestChatId);
    updateTemporaryChatToggle();
    if (text.length <= 180) triggerSendWaveEffect();

    cancelChatAutoScroll();
    pauseChatAutoScroll = false;
    const requestController = new AbortController();
    activeRequestController = requestController;
    isSending = true;
    if (window.matchMedia?.(MOBILE_TABLET_MEDIA_QUERY).matches) {
        input.blur();
    }

    if (send) {
        send.disabled = true;
        send.hidden = true;
    }

    if (stopResponseButton) {
        stopResponseButton.disabled = false;
        stopResponseButton.hidden = false;
    }
    renderChatList();

    try {

        const uploadedImageId = imageToSend && allowDeviceImageStorage
            ? await persistChatImage(imageToSend, {
                chatId: requestChatId,
                kind: "uploaded",
                fileName: imageFileName
            })
            : null;

        // -----------------------------
        // DISPLAY USER MESSAGE
        // -----------------------------

        const message = document.createElement("div");

        message.className = "message user";

        if (imageToSend) {

            const img = document.createElement("img");

            img.src = imageToSend;

            img.className = "chat-image";

            const wrapper = document.createElement("div");

            wrapper.className = "message-content";

            wrapper.appendChild(img);

            message.appendChild(wrapper);

        }

        if (audioToSend) {
            const audioNote = document.createElement("div");
            audioNote.className = "message-content audio-attachment-note";
            audioNote.textContent = `Audio for transcription: ${audioToSend.name}`;
            message.appendChild(audioNote);
        }

        if (documentToSend) {
            const documentNote = document.createElement("div");
            documentNote.className = "message-content audio-attachment-note";
            documentNote.textContent = `${documentToSend.name.toLowerCase().endsWith(".pdf") ? "PDF" : "Document"}: ${documentToSend.name}`;
            message.appendChild(documentNote);
        }

        if (text) {

            const content = document.createElement("div");

            content.className = "message-content";

            content.innerHTML = safeMarkdownHtml(text);
            renderMathExpressions(content);

            message.appendChild(content);

        }

        chat.querySelector(".empty-chat-state")?.remove();
        chat.appendChild(message);

        scrollChatToLatest();
        selectedImage = null;
        selectedDocument = null;
        selectedAudio = null;
        clearAttachmentPreview();
        if (imageUpload) imageUpload.value = "";
        if (cameraUpload) cameraUpload.value = "";
        if (audioUpload) audioUpload.value = "";

        if (text && composerRect) {
            animatePromptToMessage(composerRect, message, text);
        }

        // -----------------------------
        // CLEAR INPUT
        // -----------------------------

        input.value = "";
        resizePrompt();

        // -----------------------------
        // SAVE USER MESSAGE
        // -----------------------------

        const userMessageText = text || (imageToSend
            ? "[Image]"
            : documentToSend
                ? `[Document: ${documentToSend.name}]${documentToSend.text ? `\n\nExtracted text:\n${documentToSend.text}` : ""}`
                : audioToSend ? `[Audio: ${audioToSend.name}]` : "[Attachment]");
        const storedUserMessageText = imageToSend
            ? `${text ? `${text}\n` : ""}[Image]${uploadedImageId ? `\n[[CADEI_IMAGE:${uploadedImageId}]]` : ""}`
            : userMessageText;
        const savedMessageId = await saveMessage(
            storedUserMessageText,
            "user",
            requestChatId
        );

        // -----------------------------
        // CONTACT AI
        // -----------------------------

        await aiReply(
            textForAI,
            imageToSend,
            savedMessageId,
            requestController.signal,
            requestChatId,
            attachmentType,
            task,
            audioToSend,
            documentToSend,
            allowDeviceImageStorage
        );

    } catch (error) {

        console.error("Send Message Error:", error);

        if (!requestController.signal.aborted) {
            addMessage(
                "Something went wrong while sending your message.",
                "ai"
            );
        }

    } finally {

        if (activeRequestController === requestController) {
            isSending = false;
            activeRequestController = null;

            if (send) {
                send.disabled = false;
                send.hidden = false;
            }

            if (stopResponseButton) {
                stopResponseButton.disabled = false;
                stopResponseButton.hidden = true;
            }
        }

        renderChatList();
        renderDailyUsage();

    }

}


// =======================================
// SEND BUTTON
// =======================================

function setSendVoiceState(state) {
    if (!send) return;
    const recording = state === "recording";
    const transcribing = state === "transcribing";
    send.classList.toggle("voice-recording", recording);
    send.classList.toggle("voice-transcribing", transcribing);
    send.disabled = transcribing || isSending || isDeletingChats;
    send.setAttribute("aria-pressed", String(recording));
    send.setAttribute(
        "aria-label",
        recording
            ? "Recording voice note. Release to transcribe"
            : transcribing
                ? "Transcribing voice note"
                : "Send message or hold to dictate"
    );
    send.title = recording
        ? "Listening… Release to transcribe"
        : transcribing
            ? "Transcribing voice note…"
            : "Send message · Hold to dictate";
}

function releaseVoiceStream(session) {
    session.stream?.getTracks().forEach(track => track.stop());
    session.stream = null;
}

function clearVoiceSession(session) {
    window.clearTimeout(session.maxDurationTimer);
    releaseVoiceStream(session);
    if (voiceCaptureSession === session) voiceCaptureSession = null;
    setSendVoiceState("idle");
}

function showVoiceError(message) {
    addMessage(message, "ai");
}

function appendVoiceTranscript(transcript) {
    if (!input || !transcript) return;
    const currentText = input.value.trimEnd();
    input.value = currentText ? `${currentText}\n${transcript}` : transcript;
    input.style.height = "auto";
    const maximumHeight = Number.parseFloat(getComputedStyle(input).maxHeight) || 160;
    input.style.height = `${Math.min(input.scrollHeight, maximumHeight)}px`;
    input.dispatchEvent(new Event("input", { bubbles: true }));
}

function readAudioDataUri(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("The recording could not be read."));
        reader.onerror = () => reject(new Error("The recording could not be read."));
        reader.readAsDataURL(blob);
    });
}

async function transcribeVoiceBlob(blob) {
    const user = auth.currentUser;
    const token = await user?.getIdToken();

    const audio = await readAudioDataUri(blob);
    const fileExtension = ({
        "audio/webm": "webm",
        "audio/ogg": "ogg",
        "audio/mp4": "m4a",
        "audio/mpeg": "mp3",
        "audio/wav": "wav"
    })[blob.type] || "webm";
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({
            action: "transcribe",
            task: "transcribe-fast",
            audio,
            audioName: `voice-note.${fileExtension}`,
            prompt: "Transcribe this voice note faithfully. Return only the words spoken."
        })
    });

    let data;
    try {
        data = await response.json();
    } catch {
        throw new Error("Voice transcription returned an unreadable response.");
    }
    applyDailyUsage(data.usage, currentUserId);
    if (!response.ok) throw new Error(data.error || "Voice transcription is temporarily unavailable.");
    return typeof data.reply === "string" ? data.reply.trim() : "";
}

async function finishVoiceRecording(session) {
    if (session.finished) return;
    session.finished = true;
    window.clearTimeout(session.maxDurationTimer);

    const rawType = session.recorder?.mimeType
        || session.chunks.find(chunk => chunk.type)?.type
        || "audio/webm";
    const mimeType = rawType.split(";")[0].toLowerCase();
    const blob = new Blob(session.chunks, { type: mimeType });
    const recordingUserId = session.userId;
    clearVoiceSession(session);

    if (session.failed) return;
    if (!blob.size) {
        showVoiceError("I didn't catch any audio. Hold Send while speaking, then release.");
        return;
    }
    if (blob.size > MAX_VOICE_RECORDING_BYTES) {
        showVoiceError("That voice note is too large. Please record a shorter one.");
        return;
    }

    isVoiceTranscribing = true;
    setSendVoiceState("transcribing");
    try {
        const transcript = await transcribeVoiceBlob(blob);
        if (currentUserId === recordingUserId && transcript) {
            appendVoiceTranscript(transcript);
        } else if (!transcript && currentUserId === recordingUserId) {
            showVoiceError("I couldn't hear any words in that recording. Try again a little closer to the microphone.");
        }
    } catch (error) {
        console.error("Voice transcription failed:", error instanceof Error ? error.name : "unknown error");
        if (currentUserId === recordingUserId) {
            showVoiceError("I couldn't transcribe that voice note. Check microphone permission and connection, then try again.");
        }
    } finally {
        isVoiceTranscribing = false;
        setSendVoiceState("idle");
    }
}

async function beginVoiceRecording(session) {
    session.wasLongPress = true;
    session.userId = currentUserId;
    setSendVoiceState("recording");

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        session.failed = true;
        setSendVoiceState("idle");
        showVoiceError("Voice recording isn't supported in this browser. You can still type your message.");
        return;
    }

    session.permissionPending = true;
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        session.permissionPending = false;
        if (session.releaseRequested || voiceCaptureSession !== session) {
            stream.getTracks().forEach(track => track.stop());
            session.failed = true;
            if (voiceCaptureSession === session) clearVoiceSession(session);
            showVoiceError("Hold Send until the microphone is ready, then speak and release.");
            return;
        }

        session.stream = stream;
        const supportedTypes = [
            "audio/webm;codecs=opus",
            "audio/ogg;codecs=opus",
            "audio/mp4;codecs=mp4a.40.2",
            "audio/webm",
            "audio/ogg",
            "audio/mp4"
        ];
        const mimeType = supportedTypes.find(type => MediaRecorder.isTypeSupported?.(type));
        const recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);
        session.recorder = recorder;
        recorder.addEventListener("dataavailable", event => {
            if (event.data?.size) session.chunks.push(event.data);
        });
        recorder.addEventListener("stop", () => finishVoiceRecording(session));
        recorder.addEventListener("error", () => {
            session.failed = true;
            clearVoiceSession(session);
            showVoiceError("The microphone recording stopped unexpectedly. Please try again.");
        }, { once: true });
        recorder.start(250);

        session.maxDurationTimer = window.setTimeout(() => {
            if (recorder.state === "recording") {
                session.limitReached = true;
                recorder.pause();
                if (send) send.title = "Maximum length reached. Release to transcribe";
            }
        }, MAX_VOICE_RECORDING_MS);
    } catch (error) {
        session.permissionPending = false;
        session.failed = true;
        clearVoiceSession(session);
        console.warn("Microphone could not start:", error instanceof Error ? error.name : "unknown error");
        showVoiceError("Allow microphone access in your browser, then hold Send again to dictate.");
    }
}

function stopVoiceRecording(session) {
    session.releaseRequested = true;
    window.clearTimeout(voiceHoldTimer);
    voiceHoldTimer = null;

    if (session.permissionPending) return;
    if (session.failed) {
        clearVoiceSession(session);
        return;
    }
    if (session.recorder && session.recorder.state !== "inactive") {
        session.recorder.stop();
        return;
    }
    if (!session.recorder) clearVoiceSession(session);
}

function armSendHold(event) {
    if (!send || !event.isPrimary || event.button !== 0 || send.disabled || isSending || isVoiceTranscribing) return;
    if (voiceCaptureSession) return;

    const session = {
        pointerId: event.pointerId,
        chunks: [],
        recorder: null,
        stream: null,
        wasLongPress: false,
        permissionPending: false,
        releaseRequested: false,
        failed: false,
        finished: false
    };
    voiceCaptureSession = session;
    try {
        send.setPointerCapture(event.pointerId);
    } catch {
        // Pointer capture is optional; the normal pointerup handler still works.
    }

    voiceHoldTimer = window.setTimeout(() => {
        voiceHoldTimer = null;
        if (voiceCaptureSession === session) beginVoiceRecording(session);
    }, VOICE_HOLD_THRESHOLD_MS);
}

function releaseSendHold(event, canceled = false) {
    const session = voiceCaptureSession;
    if (!session || session.pointerId !== event.pointerId) return;

    window.clearTimeout(voiceHoldTimer);
    voiceHoldTimer = null;
    if (!session.wasLongPress) {
        voiceCaptureSession = null;
        return;
    }

    if (!canceled) {
        suppressNextSendClick = true;
        window.clearTimeout(suppressVoiceClickTimer);
        suppressVoiceClickTimer = window.setTimeout(() => {
            suppressNextSendClick = false;
            suppressVoiceClickTimer = null;
        }, 1_500);
    }
    stopVoiceRecording(session);
}

if (send) {
    send.addEventListener("pointerdown", armSendHold);
    send.addEventListener("pointerup", event => releaseSendHold(event));
    send.addEventListener("pointercancel", event => releaseSendHold(event, true));
    send.addEventListener("keydown", event => {
        if (event.code !== "Space" || event.repeat) return;
        event.preventDefault();
        armSendHold({ isPrimary: true, button: 0, pointerId: -1 });
    });
    send.addEventListener("keyup", event => {
        if (event.code !== "Space") return;
        event.preventDefault();
        releaseSendHold({ pointerId: -1 });
    });
    send.addEventListener("contextmenu", event => {
        if (voiceCaptureSession?.wasLongPress) event.preventDefault();
    });
    send.addEventListener("click", event => {
        if (suppressNextSendClick) {
            suppressNextSendClick = false;
            window.clearTimeout(suppressVoiceClickTimer);
            suppressVoiceClickTimer = null;
            event.preventDefault();
            return;
        }
        if (isVoiceTranscribing) return;
        sendMessage({ animateFromComposer: true });
    });
}

if (stopResponseButton) {
    stopResponseButton.addEventListener("click", () => {
        if (!isSending || !activeRequestController) return;

        stopResponseButton.disabled = true;
        activeRequestController.abort();
    });
}


// =======================================
// ENTER KEY
// =======================================

if (input) {

    input.addEventListener("keydown", (e) => {

        if (
            e.key === "Enter" &&
            !e.shiftKey
        ) {

            e.preventDefault();

            sendMessage();

        }

    });

}


// =======================================
// IMAGE ATTACHMENT MENU
// =======================================

function closeAttachmentMenu() {
    attachMenu?.classList.remove("show");
    attachBtn?.setAttribute("aria-expanded", "false");
}

function setAttachmentMenuOpen(isOpen) {
    attachMenu?.classList.toggle("show", isOpen);
    attachBtn?.setAttribute("aria-expanded", String(isOpen));
}

if (attachBtn && attachMenu) {

    attachBtn.addEventListener("click", (e) => {

        e.preventDefault();

        e.stopPropagation();

        const isOpen = !attachMenu.classList.contains("show");
        setAttachmentMenuOpen(isOpen);

    });

}

function updateAudioPickerVisibility() {
    if (pickAudio) pickAudio.hidden = !taskMode?.value.startsWith("transcribe-");
}

taskMode?.addEventListener("change", updateAudioPickerVisibility);
updateAudioPickerVisibility();

document.addEventListener("click", event => {
    const wrapper = attachBtn?.closest(".attachment-wrapper");
    if (attachMenu?.classList.contains("show") && wrapper && !wrapper.contains(event.target)) {
        closeAttachmentMenu();
    }
});

if (pickImage && imageUpload) {
    pickImage.addEventListener("click", (e) => {
        e.preventDefault();
        closeAttachmentMenu();
        imageUpload.click();
    });
}



if (pickCamera && cameraUpload) {

    pickCamera.addEventListener("click", (e) => {

        e.preventDefault();

        closeAttachmentMenu();

        cameraUpload.click();

    });

}

if (pickDocument && documentUpload) {

    pickDocument.addEventListener("click", (e) => {

        e.preventDefault();

        closeAttachmentMenu();

        documentUpload.click();

    });

}

if (pickAudio && audioUpload) {
    pickAudio.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        closeAttachmentMenu();
        audioUpload.click();
    });
}


// =======================================
// IMAGE AND DOCUMENT ATTACHMENTS
// =======================================

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const MAX_DOCUMENT_TEXT_CHARS = 9_000;
const allowedImageTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
]);
function fileToDataUri(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("That PDF could not be loaded."));
        reader.onerror = () => reject(new Error("That PDF could not be read."));
        reader.readAsDataURL(file);
    });
}

function clearAttachmentPreview() {
    imagePreview?.replaceChildren();
    if (imagePreview) imagePreview.style.display = "none";
}

function cancelImageSelection() {
    selectedImage = null;
    clearAttachmentPreview();
    if (imageUpload) imageUpload.value = "";
    if (cameraUpload) cameraUpload.value = "";
}

function cancelAudioSelection() {
    selectedAudio = null;
    clearAttachmentPreview();
    if (audioUpload) audioUpload.value = "";
}

function showDocumentPreview(fileName) {
    if (!imagePreview) return;

    const preview = document.createElement("div");
    preview.className = "document-preview-card";
    preview.setAttribute("role", "status");

    const icon = document.createElement("span");
    icon.className = "document-preview-icon";
    icon.textContent = fileName.toLowerCase().endsWith(".pdf") ? "PDF" : "TXT";

    const name = document.createElement("span");
    name.className = "document-preview-name";
    name.textContent = fileName;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "image-preview-remove";
    removeButton.setAttribute("aria-label", "Cancel document upload");
    removeButton.title = "Cancel document upload";
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
        selectedDocument = null;
        clearAttachmentPreview();
    });

    preview.append(icon, name, removeButton);
    imagePreview.appendChild(preview);
    imagePreview.style.display = "flex";
}

function showAudioPreview(fileName) {
    if (!imagePreview) return;

    const preview = document.createElement("div");
    preview.className = "document-preview-card audio-preview-card";
    preview.setAttribute("role", "status");

    const icon = document.createElement("span");
    icon.className = "document-preview-icon audio-preview-icon";
    icon.textContent = "♪";

    const name = document.createElement("span");
    name.className = "document-preview-name";
    name.textContent = fileName;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "image-preview-remove";
    removeButton.setAttribute("aria-label", "Cancel audio upload");
    removeButton.title = "Cancel audio upload";
    removeButton.textContent = "×";
    removeButton.addEventListener("click", cancelAudioSelection);

    preview.append(icon, name, removeButton);
    imagePreview.appendChild(preview);
    imagePreview.style.display = "flex";
}

function handleImageSelection(event) {

    const imageInput = event.currentTarget;
    const file = imageInput.files?.[0];

    if (!file) return;

    if (selectedDocument || selectedAudio) {
        alert("Send or remove the selected attachment before attaching an image.");
        imageInput.value = "";
        return;
    }

    const currentUsage = getCurrentDailyUsage();
    const usedImages = currentUsage?.usage?.images;
    if (Number.isSafeInteger(usedImages) && usedImages >= (currentUsage?.limits?.images || DAILY_USAGE_LIMITS.images)) {
        renderDailyUsage();
        return;
    }

    selectedImage = null;
    imagePreview?.replaceChildren();
    if (imagePreview && imagePreview.childElementCount === 0) {
        imagePreview.style.display = "none";
    }

    if (!allowedImageTypes.has(file.type.toLowerCase())) {

        alert("Choose a PNG, JPEG, or WebP image.");
        imageInput.value = "";
        return;

    }

    if (file.size > MAX_IMAGE_BYTES) {
        alert("Images must be 4 MB or smaller.");
        imageInput.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {

        if (typeof reader.result !== "string" || !imagePreview) {
            alert("That image could not be loaded. Please choose another.");
            imageInput.value = "";
            return;
        }

        selectedImage = reader.result;

        const preview = document.createElement("img");
        preview.src = selectedImage;
        preview.className = "preview-image";
        preview.alt = "Image attachment preview";

        const previewFrame = document.createElement("div");
        previewFrame.className = "image-preview-item";
        previewFrame.appendChild(preview);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "image-preview-remove";
        removeButton.setAttribute("aria-label", "Cancel image upload");
        removeButton.title = "Cancel image upload";
        removeButton.textContent = "×";
        removeButton.addEventListener("click", cancelImageSelection);
        previewFrame.appendChild(removeButton);

        imagePreview.appendChild(previewFrame);
        const note = document.createElement("p");
        note.className = "image-memory-note";
        note.textContent = currentUserId
            ? "When you send it, you can allow a device-only copy for this signed-in chat. It won’t sync to other devices."
            : "Guest chats are temporary. Sign in to save this image with its chat on this device.";
        imagePreview.appendChild(note);
        imagePreview.style.display = "flex";
    };

    reader.onerror = () => {
        alert("That image could not be read. Please choose another.");
        imageInput.value = "";
    };

    reader.readAsDataURL(file);
}

for (const imageInput of [imageUpload, cameraUpload]) {
    imageInput?.addEventListener("change", handleImageSelection);
}

if (documentUpload) {
    documentUpload.addEventListener("change", async (event) => {
        const documentInput = event.currentTarget;
        const file = documentInput.files?.[0];
        if (!file) return;

        if (selectedImage || selectedDocument || selectedAudio) {
            alert("Send or remove the selected attachment before attaching a document.");
            documentInput.value = "";
            return;
        }

        const currentUsage = getCurrentDailyUsage();
        const usedDocuments = currentUsage?.usage?.documents;
        if (Number.isSafeInteger(usedDocuments)
            && usedDocuments >= (currentUsage?.limits?.documents || DAILY_USAGE_LIMITS.documents)) {
            renderDailyUsage();
            documentInput.value = "";
            return;
        }

        const isPdf = file.type.toLowerCase() === "application/pdf"
            || file.name.toLowerCase().endsWith(".pdf");
        const isText = file.type.toLowerCase() === "text/plain"
            || file.name.toLowerCase().endsWith(".txt");
        if (!isPdf && !isText) {
            alert("Choose a PDF or plain text (.txt) document.");
            documentInput.value = "";
            return;
        }
        if (file.size > MAX_DOCUMENT_BYTES) {
            alert("Documents must be 10 MB or smaller.");
            documentInput.value = "";
            return;
        }

        try {
            if (isPdf) {
                selectedDocument = {
                    name: file.name,
                    text: "",
                    pdfDataUri: await fileToDataUri(new Blob([file], { type: "application/pdf" }))
                };
                if (!selectedDocument.pdfDataUri.startsWith("data:application/pdf;base64,")) {
                    selectedDocument = null;
                    throw new Error("That file could not be loaded as a PDF.");
                }
            } else {
                const fileText = await file.text();
                if (!fileText.trim() || fileText.length > MAX_DOCUMENT_TEXT_CHARS) {
                    alert("Choose a text file with up to " + MAX_DOCUMENT_TEXT_CHARS + " characters.");
                    return;
                }
                selectedDocument = { name: file.name, text: fileText, pdfDataUri: null };
            }
            showDocumentPreview(file.name);
            focusComposerIfDesktop();
        } catch (error) {
            console.error("Document Read Error:", error);
            alert(error.message || "That document could not be read.");
        } finally {
            documentInput.value = "";
        }
    });
}

if (audioUpload) {
    audioUpload.addEventListener("change", event => {
        const audioInput = event.currentTarget;
        const file = audioInput.files?.[0];
        if (!file) return;

        if (selectedImage || selectedDocument) {
            alert("Send or remove the selected attachment before attaching audio.");
            audioInput.value = "";
            return;
        }

        if (file.size > MAX_AUDIO_BYTES) {
            alert("Audio files must be 4 MB or smaller.");
            audioInput.value = "";
            return;
        }

        const mimeByExtension = {
            flac: "audio/flac",
            mp3: "audio/mpeg",
            mp4: "audio/mp4",
            m4a: "audio/mp4",
            mpeg: "audio/mpeg",
            mpga: "audio/mpeg",
            ogg: "audio/ogg",
            wav: "audio/wav",
            webm: "audio/webm",
            aac: "audio/aac"
        };
        const extension = file.name.split(".").pop()?.toLowerCase() || "";
        let mimeType = file.type.toLowerCase().startsWith("audio/")
            ? file.type.toLowerCase()
            : mimeByExtension[extension];
        if (mimeType === "audio/x-wav") mimeType = "audio/wav";
        if (mimeType === "audio/mp3") mimeType = "audio/mpeg";
        const supportedMimeTypes = new Set([
            "audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/x-wav",
            "audio/webm", "audio/flac", "audio/x-m4a", "audio/aac"
        ]);
        if (!mimeType || !supportedMimeTypes.has(mimeType)) {
            alert("Choose an MP3, M4A, MP4, OGG, WAV, WebM, FLAC, or AAC audio file.");
            audioInput.value = "";
            return;
        }

        const audioBlob = file.type === mimeType ? file : new Blob([file], { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result !== "string") {
                alert("That audio file could not be loaded. Please choose another.");
                audioInput.value = "";
                return;
            }
            selectedAudio = { name: file.name, dataUri: reader.result };
            imagePreview?.replaceChildren();
            showAudioPreview(file.name);
            if (taskMode && taskMode.value === "auto") {
                taskMode.value = "transcribe-fast";
                taskMode.dispatchEvent(new Event("change"));
            }
            audioInput.value = "";
        };
        reader.onerror = () => {
            alert("That audio file could not be read. Please choose another.");
            audioInput.value = "";
        };
        reader.readAsDataURL(audioBlob);
    });
}


// =======================================
// AUTO FOCUS
// =======================================

// =======================================
// ANDROID DEFAULT ASSISTANT OVERLAY
// =======================================

async function closeAssistantOverlay() {
    if (window.Capacitor?.getPlatform?.() === "android") {
        try {
            const assistantPlugin = await getCapacitorPlugin("CadeiAssistant");
            await assistantPlugin.closeAssistant();
            return;
        } catch (error) {
            console.warn("Could not close native assistant overlay.", error);
        }
    }
    window.location.href = "./";
}

async function expandAssistantToFullApp() {
    if (window.Capacitor?.getPlatform?.() === "android") {
        try {
            const assistantPlugin = await getCapacitorPlugin("CadeiAssistant");
            await assistantPlugin.expandFullApp();
            return;
        } catch (error) {
            console.warn("Could not open full Android app.", error);
        }
    }
    window.location.href = "./";
}

if (IS_ASSISTANT_MODE) {
    if (assistantBackdrop) assistantBackdrop.hidden = false;
    if (assistantAccountBadge) assistantAccountBadge.hidden = false;
    if (assistantExpandButton) assistantExpandButton.hidden = false;
    if (assistantCloseButton) assistantCloseButton.hidden = false;

    assistantBackdrop?.addEventListener("click", () => {
        void closeAssistantOverlay();
    });
    assistantCloseButton?.addEventListener("click", () => {
        void closeAssistantOverlay();
    });
    assistantExpandButton?.addEventListener("click", () => {
        void expandAssistantToFullApp();
    });
    assistantAccountBadge?.addEventListener("click", () => {
        if (!currentUserId) {
            void signInWithGoogleAccountChooser();
        } else {
            void expandAssistantToFullApp();
        }
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !reportDialog?.open && !attachMenu?.classList.contains("show")) {
            void closeAssistantOverlay();
        }
    });
    window.addEventListener("cadei:assistant-focus", () => {
        input?.focus({ preventScroll: true });
    });
    window.setTimeout(() => {
        input?.focus({ preventScroll: true });
    }, 180);
}

if (defaultAssistantButton && document.documentElement.classList.contains("capacitor-android")) {
    defaultAssistantButton.hidden = false;
    if (defaultAssistantNote) defaultAssistantNote.hidden = false;
    defaultAssistantButton.addEventListener("click", async () => {
        try {
            const assistantPlugin = await getCapacitorPlugin("CadeiAssistant");
            await assistantPlugin.openAssistantSettings();
        } catch (error) {
            console.error("Could not open assistant settings.", error);
            if (defaultAssistantNote) {
                defaultAssistantNote.textContent = "Open Android Settings > Apps > Default apps > Digital assistant app and choose Cadei.";
            }
        }
    });
}

// =======================================
// CADENCEA AI INITIALIZED
// =======================================

console.log("Cadencea AI initialized successfully.");
