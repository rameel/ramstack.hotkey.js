# Hotkey
[![NPM](https://img.shields.io/npm/v/@ramstack/hotkey)](https://www.npmjs.com/package/@ramstack/hotkey)
[![MIT](https://img.shields.io/github/license/rameel/ramstack.hotkey.js)](https://github.com/rameel/ramstack.hotkey.js/blob/main/LICENSE)

`@ramstack/hotkey` is a small library for handling keyboard shortcuts in the browser.
It has no dependencies and is about 1 KB minified and gzipped.

## Installation

### npm
```sh
npm install @ramstack/hotkey
```

```js
import { registerHotkey } from "@ramstack/hotkey";
```

### CDN
```html
<script src="https://cdn.jsdelivr.net/npm/@ramstack/hotkey@1/dist/hotkey.min.js"></script>
```

The script defines `registerHotkey` as a global function. The ES module build is also available:

```html
<script type="module">
  import { registerHotkey } from "https://cdn.jsdelivr.net/npm/@ramstack/hotkey@1/dist/hotkey.esm.min.js";
</script>
```

## Quick start
```js
registerHotkey("#app", "Ctrl + K", e => {
    e.preventDefault();
    console.log("Search...");
});
```

The first argument is the element that handles the hotkey, or a CSS selector for it.
Use `window` or `document` to handle the hotkey on the whole page.

`registerHotkey` returns a function that removes the hotkey:

```js
const cleanup = registerHotkey(document, "Esc", () => {
    console.log("Closing...");
});

// Remove the hotkey when it is no longer needed
cleanup();
```

### Text fields
A hotkey without Ctrl, Alt, or Meta on a key that types a character, such as `R`, `Shift + R`, `/`, or `Space`,
doesn't trigger while the user types in a text field: an `input` that takes text, a `textarea`, a `select`,
or a `contenteditable` element. Read-only fields don't count. Such a hotkey still triggers when it is registered
on the text field itself:

```js
// Completes a tag when the user types a comma
registerHotkey("#tags", ",", e => {
    e.preventDefault();
    console.log("Adding a tag...");
});
```

Other hotkeys, such as `Ctrl + K`, `Esc`, or `Enter`, trigger in text fields too.

### Exclude elements from hotkey handling
To skip hotkeys in an element, add the `data-hotkey-ignore` attribute to it:

```html
<div id="app">
  ...
  <!-- Hotkeys are not handled in this input -->
  <input type="text" data-hotkey-ignore>
</div>
```

The attribute applies to all descendants of the element, so you can exclude a group of elements at once:

```html
<div id="app">
  ...
  <!-- Hotkeys are not handled in this form -->
  <form data-hotkey-ignore>
    ...
  </form>
</div>
```

## Hotkey format
A hotkey consists of modifiers and one key joined with `+`, such as `Ctrl + Shift + K`.
Names are case-insensitive, and spaces are ignored. `registerHotkey` throws if the hotkey has no key or more than one,
for example, because of a misspelled modifier.

- Modifiers: `Ctrl`, `Alt`, `Shift`, and `Meta`. `Meta` is the Windows key on Windows and Command on macOS.
- Letters `A`–`Z`.
- Digits `0`–`9` of the main keyboard. The numeric keypad keys have their own codes, such as `Numpad1`.
- Other keys by their [code](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_code_values):
  `Enter`, `Space`, `Tab`, `Backspace`, `ArrowUp`, `F1`, `Minus`, `Quote`, and so on.

Modifiers must match exactly: `Ctrl + K` doesn't trigger when Shift is also held. So a character typed with Shift needs
Shift in the hotkey: on the US layout, `?` is `Shift + /`. The `+` sign separates keys, so the key with `=` and `+`
is written as `=` or `Equal`.

Letters follow the keyboard layout: `Ctrl + Z` is triggered by the key labeled Z, whether the layout is QWERTY,
AZERTY, or Dvorak. If the key produces a non-ASCII character (for example, a Cyrillic letter) or Alt is held,
a letter is matched by its position on the US QWERTY layout, so `Ctrl + B` also works with the Russian layout.
Digits, punctuation, and other keys are always matched by their position on the US QWERTY layout.
To bind a letter to a position regardless of the layout, use its code, such as `Ctrl + KeyW`.

Some keys have aliases:

| Alias                              | Key                                               |
|------------------------------------|---------------------------------------------------|
| `Esc`                              | `Escape`                                          |
| `Ins`                              | `Insert`                                          |
| `Del`                              | `Delete`                                          |
| `Up`, `Down`, `Left`, `Right`      | `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` |
| `PgUp`, `PgDn`                     | `PageUp`, `PageDown`                              |
| `Break`                            | `Pause`                                           |
| `Scroll`, `ScrLk`                  | `ScrollLock`                                      |
| `PrtScr`                           | `PrintScreen`                                     |
| `Control`                          | `Ctrl`                                            |
| `Option`                           | `Alt`                                             |
| `Win`, `Windows`, `Cmd`, `Command` | `Meta`                                            |
| `,`                                | `Comma`                                           |
| `.`                                | `Period`                                          |
| `/`                                | `Slash`                                           |
| `\`                                | `Backslash`                                       |
| `;`                                | `Semicolon`                                       |
| `'`                                | `Quote`                                           |
| `-`                                | `Minus`                                           |
| `=`                                | `Equal`                                           |
| `` ` ``                            | `Backquote`                                       |
| `[`                                | `BracketLeft`                                     |
| `]`                                | `BracketRight`                                    |

## API
```ts
function registerHotkey(
    target: EventTarget | string,
    hotkey: string,
    handler: (e: KeyboardEvent) => void,
    eventName?: string,
    options?: HotkeyEventListenerOptions | boolean): () => void;
```

### target
The element on which the hotkey is registered, or a CSS selector for it. For a selector, the first matching element
is used, and `registerHotkey` throws if there is none. Use `window` or `document` for hotkeys on the whole page.

### hotkey
The key combination, such as `Ctrl + K`. See [Hotkey format](#hotkey-format).

### handler
The function called when the hotkey is triggered, with the `KeyboardEvent` as its argument.
In a regular function, `this` is the element the hotkey is registered on, the same as `e.currentTarget`.
Arrow functions don't have their own `this`.

```js
registerHotkey("#editor", "Ctrl + B", function (e) {
    e.preventDefault();
    console.log(this === e.currentTarget); // true
});
```

### eventName
The event to listen for: `keydown` (default) or `keyup`. The browser performs the default action of a shortcut,
such as saving the page on `Ctrl + S`, on `keydown`, so `e.preventDefault()` can cancel it only in a `keydown` handler.

```js
registerHotkey(document, "Esc", () => {
    console.log("Closing...");
}, "keyup");
```

### options
The [options](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#options) for
`addEventListener`, or a boolean for `capture`. `capture` and `passive` are passed to `addEventListener` as is.

- `once`: remove the hotkey after it triggers for the first time. Unlike the native option, other keys don't remove it.
- `signal`: remove the hotkey when the `AbortSignal` is aborted.
- `trusted`: handle only trusted events, those generated by the user rather than dispatched by a script.

```js
const controller = new AbortController();

registerHotkey(document, "Ctrl + S", e => {
    e.preventDefault();
    console.log("Saving...");
}, "keydown", { trusted: true, signal: controller.signal });

// Remove the hotkey
controller.abort();
```

### Returns
A function that removes the hotkey.

## Contributions
Bug reports and contributions are welcome.

## License
This package is released as open source under the **MIT License**.
See the [LICENSE](https://github.com/rameel/ramstack.hotkey.js/blob/main/LICENSE) file for more details.
