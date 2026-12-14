import process from "node:process";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.goto(`file://${process.cwd()}/tests/assets/generic.html`);
});

// Playwright presses keys only with the US layout, so other layouts are emulated
// by events that carry the key and code a real layout produces.
function press(page, hotkey, init) {
    return page.evaluate(([hotkey, init]) => {
        let triggered = false;

        const el = document.getElementById("text");
        const cleanup = window.registerHotkey(el, hotkey, () => {
            triggered = true;
        });

        el.dispatchEvent(new KeyboardEvent("keydown", { ...init, bubbles: true }));
        cleanup();

        return triggered;
    }, [hotkey, init]);
}

test("should match a letter by physical key when the layout produces a non-Latin character", async ({ page }) => {
    // Russian: the B key produces "и".
    expect(await press(page, "Ctrl+B", { key: "и", code: "KeyB", ctrlKey: true })).toBe(true);
    expect(await press(page, "Ctrl+Shift+B", { key: "И", code: "KeyB", ctrlKey: true, shiftKey: true })).toBe(true);
    expect(await press(page, "Ctrl+B", { key: "т", code: "KeyN", ctrlKey: true })).toBe(false);
});

test("should match a letter by the character the layout produces", async ({ page }) => {
    // Dvorak: "b" is on the N key, and the B key produces "x".
    expect(await press(page, "Ctrl+B", { key: "b", code: "KeyN", ctrlKey: true })).toBe(true);
    expect(await press(page, "Ctrl+Shift+B", { key: "B", code: "KeyN", ctrlKey: true, shiftKey: true })).toBe(true);
    expect(await press(page, "Ctrl+B", { key: "x", code: "KeyB", ctrlKey: true })).toBe(false);
});

test("should not match a letter by physical key when the layout produces another ASCII character", async ({ page }) => {
    // AZERTY: "m" is on the Semicolon key, and the M key produces ",".
    expect(await press(page, "Ctrl+M", { key: "m", code: "Semicolon", ctrlKey: true })).toBe(true);
    expect(await press(page, "Ctrl+M", { key: ",", code: "KeyM", ctrlKey: true })).toBe(false);
});

test("should match a letter by physical key when Alt is held", async ({ page }) => {
    // macOS US: Option+B produces "∫"; macOS German: Option+L produces "@".
    expect(await press(page, "Alt+B", { key: "∫", code: "KeyB", altKey: true })).toBe(true);
    expect(await press(page, "Alt+L", { key: "@", code: "KeyL", altKey: true })).toBe(true);
});

test("should match a key code by physical key regardless of the layout", async ({ page }) => {
    // AZERTY: the W key produces "z", and "w" is on the Z key.
    expect(await press(page, "Ctrl+KeyW", { key: "z", code: "KeyW", ctrlKey: true })).toBe(true);
    expect(await press(page, "Ctrl+KeyW", { key: "w", code: "KeyZ", ctrlKey: true })).toBe(false);
});

test("should match digits by physical key", async ({ page }) => {
    // AZERTY: the 1 key produces "&" without Shift.
    expect(await press(page, "Ctrl+1", { key: "&", code: "Digit1", ctrlKey: true })).toBe(true);
});
