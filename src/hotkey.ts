const aliases: Record<string, string> = {
    "esc": "escape",
    "ins": "insert",
    "del": "delete",
    "up": "arrowup",
    "down": "arrowdown",
    "right": "arrowright",
    "left": "arrowleft",
    "pgup": "pageup",
    "pgdn": "pagedown",
    "break": "pause",
    "scroll": "scrolllock",
    "scrlk": "scrolllock",
    "prtscr": "printscreen",
    "control": "ctrl",
    "option": "alt",
    "win": "meta",
    "windows": "meta",
    "cmd": "meta",
    "command": "meta",
    ",": "comma",
    ".": "period",
    "/": "slash",
    "\\": "backslash",
    ";": "semicolon",
    "'": "quote",
    "-": "minus",
    "=": "equal",
    "`": "backquote",
    "]": "bracketright",
    "[": "bracketleft",
};

const control_keys: string[] = [
    "ctrlKey",
    "altKey",
    "shiftKey",
    "metaKey"
];

interface Hotkey {
    code: string;
    key: string;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
}

/**
 * Extended options for hotkey event listeners.
 */
export interface HotkeyEventListenerOptions extends AddEventListenerOptions {
    /**
     * If specified, ensures that only trusted events are handled.
     */
    trusted?: boolean;
}

/**
 * Registers a hotkey on the specified target element.
 *
 * @param {EventTarget | string} target - The target element on which the hotkey will be registered.
 * @param {string} hotkey - The combination of keys for the hotkey, e.g., "Ctrl+Alt+Delete".
 * @param {(e: KeyboardEvent) => void} handler - The function to be called when the hotkey is triggered.
 * @param {string} [eventName="keydown"] - The name of the event to listen for (default is "keydown").
 * @param {HotkeyEventListenerOptions | boolean | undefined} [options] - Additional options for the event listener.
 *
 * @returns {() => void} - A function to unregister the hotkey.
 */
export function registerHotkey(
    target: EventTarget | string,
    hotkey: string,
    handler: (e: KeyboardEvent) => void,
    eventName: string = "keydown",
    options?: HotkeyEventListenerOptions | boolean | undefined): () => void {

    const info = describe(hotkey);

    if (typeof target === "string") {
        target = document.querySelector(target) ?? error(`No element found for selector '${target}'`);
    }

    const require_trusted = (options as HotkeyEventListenerOptions)?.trusted;
    const once = (options as HotkeyEventListenerOptions)?.once;

    const native_options = options && typeof options === "object"
        ? { capture: options.capture, passive: options.passive, signal: options.signal }
        : options;

    const unregister = listen(target, eventName, function (this: EventTarget, e: KeyboardEvent) {
        if (!require_trusted || e.isTrusted) {
            // The target is not an element for an event dispatched on a document or a window.
            if (!(e.target as Element).closest?.("[data-hotkey-ignore]")) {
                if (match_key(info, e)) {
                    if (control_keys.every(n => info[n as keyof Hotkey] === e[n as keyof KeyboardEvent])) {
                        if (!is_typing(e, this)) {
                            once && unregister();
                            handler.call(this, e);
                        }
                    }
                }
            }
        }
    } as EventListener, native_options);

    return unregister;
}

function describe(hotkey: string): Hotkey {
    const keys = hotkey.replace(/\s+/g, "").toLowerCase().split("+");
    const info = keys.reduce((data, k) => {
        k = aliases[k] ?? k;
        if (/^(ctrl|alt|shift|meta)$/.test(k)) {
            // @ts-ignore
            data[`${k}Key`] = true;
        }
        else {
            // A second key means a typo or an unknown modifier name, as in "Ctlr + K":
            // without the check, it would silently become "K".
            (k.length && !data.code) || error_invalid_key(hotkey);
            k = k.toUpperCase();

            const letter = /^[A-Z]$/.test(k);

            data.key  = letter ? k : "";
            data.code = letter
                ? `KEY${k}`
                : /^[0-9]$/.test(k) ? `DIGIT${k}` : k;
        }
        return data;
    }, {
        code: "",
        key: "",
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        metaKey: false
    });

    info.code || error_invalid_key(hotkey);
    return info;
}

function match_key(info: Hotkey, e: KeyboardEvent): boolean {
    // A letter is matched by the character the layout produces, so it follows the key label
    // on AZERTY, QWERTZ, or Dvorak. A character outside printable ASCII (Cyrillic, Greek, a dead key)
    // doesn't name a Latin letter, and with Alt held the character comes from the Alt layer
    // (Option+L gives "@" on the German macOS layout, AltGr+Q gives "@" on the German Windows layout).
    // In both cases the letter falls back to its physical key, like digits, punctuation, and named keys.
    //
    // When an autofill suggestion is chosen, Chrome dispatches keydown as a plain Event
    // without key and code: such an event takes the second branch and matches nothing.
    return info.key && !e.altKey && /^[\x20-\x7E]$/.test(e.key)
        ? info.key === e.key.toUpperCase()
        : info.code === e.code?.toUpperCase();
}

function is_typing(e: KeyboardEvent, current: EventTarget): boolean {
    // composedPath() finds a text field inside a shadow root, where e.target is the host.
    const el = e.composedPath()[0] as Element;

    // Without Ctrl, Alt, or Meta, a key that produces a character, a dead key,
    // or a key that goes to an IME composition types text.
    //
    // A hotkey registered on the text field itself, or on the host of a shadow root that contains it,
    // is meant for it, such as "," that completes a tag in a tag input.
    //
    // :read-write matches an input that takes text, a textarea, and a contenteditable element, unless
    // they are read-only or disabled. A select element also takes typed characters: it selects the option
    // that starts with them.
    return !(e.ctrlKey || e.altKey || e.metaKey)
        && (e.isComposing || /^(.|Dead|Process)$/.test(e.key))
        && e.target !== current
        && el.matches?.(":read-write, select");
}

function listen(target: EventTarget, type: string, callback: EventListener | null, options?: AddEventListenerOptions | boolean | undefined): () => void {
    target.addEventListener(type, callback, options);
    return () => target.removeEventListener(type, callback, options);
}

function error_invalid_key(hotkey: string): never {
    error(`Invalid hotkey: '${hotkey}'`);
}

function error(message: string): never {
    throw new Error(message);
}
