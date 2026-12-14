import { dts } from "rolldown-plugin-dts";

const input = "src/hotkey.ts";

const iife = {
    name: "window",
    format: "iife",
    extend: true,
    // The source is an ES module, so the code needs "use strict". It goes inside the wrapper:
    // "strict: true" puts it at the top of the file, where it turns the assignment to window.window,
    // which "extend" emits and which has only a getter, into a TypeError.
    strict: false,
    intro: "\"use strict\";",
    // With "extend", the exports object is the window itself:
    // Symbol.toStringTag would turn it into "[object Module]".
    generatedCode: {
        symbols: false
    },
    comments: false
};

export default [{
    input,
    experimental: {
        // Don't mark where the code of each module starts with its source path.
        attachDebugInfo: "none"
    },
    output: [{
        file: "dist/hotkey.esm.js",
        format: "esm",
        comments: false
    }, {
        file: "dist/hotkey.esm.min.js",
        format: "esm",
        minify: true,
        comments: false
    }, {
        ...iife,
        file: "dist/hotkey.js"
    }, {
        ...iife,
        file: "dist/hotkey.min.js",
        minify: true
    }]
}, {
    input,
    output: {
        dir: "dist/types"
    },
    plugins: [
        dts({ dtsOnly: true })
    ]
}];
