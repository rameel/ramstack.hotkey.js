import process from "node:process";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.goto(`file://${process.cwd()}/tests/assets/generic.html`);
    await page.evaluate(() => {
        document.body.insertAdjacentHTML("beforeend", `
            <div id="container"><input id="inner"></div>
            <textarea id="textarea"></textarea>
            <div id="editor" contenteditable="true"></div>
            <select id="select"><option>a</option><option>r</option></select>
            <input id="search" type="search">
            <input id="readonly" readonly>
            <input id="checkbox" type="checkbox">
            <button id="button">Button</button>
            <div id="host"></div>`);

        document.getElementById("host").attachShadow({ mode: "open" }).innerHTML = "<input>";
    });
});

// Registers the hotkey on the target, presses the keys in the focused element,
// and returns whether the hotkey triggered.
async function press(page, { target = "document", hotkey, focus, keys }) {
    await page.evaluate(([target, hotkey]) => {
        window.hotkeyTriggered = false;
        window.cleanup = window.registerHotkey(target === "document" ? document : target, hotkey, () => {
            window.hotkeyTriggered = true;
        });
    }, [target, hotkey]);

    await page.locator(focus).focus();
    await page.keyboard.press(keys);

    return page.evaluate(() => {
        window.cleanup();
        return window.hotkeyTriggered;
    });
}

test("should not trigger a character hotkey in text fields", async ({ page }) => {
    for (const focus of ["#text", "#search", "#textarea", "#editor", "#select", "#host input"]) {
        expect(await press(page, { hotkey: "R", focus, keys: "r" }), focus).toBe(false);
    }
});

test("should not trigger a character hotkey with Shift in a text field", async ({ page }) => {
    expect(await press(page, { hotkey: "Shift + R", focus: "#text", keys: "Shift+R" })).toBe(false);
    expect(await press(page, { hotkey: "Shift + /", focus: "#text", keys: "Shift+Slash" })).toBe(false);
});

test("should not trigger digit, punctuation, and space hotkeys in a text field", async ({ page }) => {
    expect(await press(page, { hotkey: "1", focus: "#text", keys: "1" })).toBe(false);
    expect(await press(page, { hotkey: "/", focus: "#text", keys: "Slash" })).toBe(false);
    expect(await press(page, { hotkey: "-", focus: "#text", keys: "Minus" })).toBe(false);
    expect(await press(page, { hotkey: "Space", focus: "#text", keys: "Space" })).toBe(false);
    expect(await press(page, { hotkey: "KeyR", focus: "#text", keys: "r" })).toBe(false);
});

test("should trigger a hotkey with Ctrl, Alt, or Meta in a text field", async ({ page }) => {
    expect(await press(page, { hotkey: "Ctrl + R", focus: "#text", keys: "Control+R" })).toBe(true);
    expect(await press(page, { hotkey: "Alt + R", focus: "#text", keys: "Alt+R" })).toBe(true);
    expect(await press(page, { hotkey: "Meta + R", focus: "#text", keys: "Meta+R" })).toBe(true);
});

test("should trigger a hotkey on a key that doesn't type a character in a text field", async ({ page }) => {
    expect(await press(page, { hotkey: "Esc", focus: "#text", keys: "Escape" })).toBe(true);
    expect(await press(page, { hotkey: "Enter", focus: "#text", keys: "Enter" })).toBe(true);
    expect(await press(page, { hotkey: "Up", focus: "#text", keys: "ArrowUp" })).toBe(true);
    expect(await press(page, { hotkey: "F2", focus: "#text", keys: "F2" })).toBe(true);
});

test("should trigger a character hotkey outside text fields and in read-only fields", async ({ page }) => {
    expect(await press(page, { hotkey: "R", focus: "#checkbox", keys: "r" })).toBe(true);
    expect(await press(page, { hotkey: "R", focus: "#button", keys: "r" })).toBe(true);
    expect(await press(page, { hotkey: "R", focus: "#readonly", keys: "r" })).toBe(true);
});

test("should trigger a character hotkey registered on the text field itself", async ({ page }) => {
    expect(await press(page, { target: "#text", hotkey: ",", focus: "#text", keys: "Comma" })).toBe(true);
    expect(await press(page, { target: "#host", hotkey: ",", focus: "#host input", keys: "Comma" })).toBe(true);
});

test("should not trigger a character hotkey registered on a container of the text field", async ({ page }) => {
    expect(await press(page, { target: "#container", hotkey: "R", focus: "#inner", keys: "r" })).toBe(false);
});
