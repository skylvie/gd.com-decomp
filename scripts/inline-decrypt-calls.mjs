#!/usr/bin/env node

import { readFileSync, writeFileSync } from "fs";
import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";
import _generate from "@babel/generator";
import * as t from "@babel/types";
import { _0x4491 } from "../src/encStrs.js";

const traverse = _traverse.default;
const generate = _generate.default;

const OFFSET = 0x103;
const TARGET = "decryptInteger";
const filePath = process.argv[2] ?? "../src/out.js";

function b64Dec(str) {
    const chars =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=";
    let output = "";
    let i = 0,
        enc1,
        enc2,
        enc3,
        enc4;

    for (let j = 0; j < str.length; j++) {
        const c = chars.indexOf(str[j]);
        if (c === -1) continue;

        if (i % 4 === 0) {
            enc1 = c;
        } else if (i % 4 === 1) {
            enc2 = c;
            output += String.fromCharCode((enc1 << 2) | (enc2 >> 4));
        } else if (i % 4 === 2) {
            enc3 = c;
            output += String.fromCharCode(((enc2 & 0xf) << 4) | (enc3 >> 2));
        } else {
            enc4 = c;
            output += String.fromCharCode(((enc3 & 0x3) << 6) | enc4);
        }

        i++;
    }

    let pct = "";

    for (let k = 0; k < output.length; k++) {
        pct += "%" + ("00" + output.charCodeAt(k).toString(16)).slice(-2);
    }

    try {
        return decodeURIComponent(pct);
    } catch {
        return output;
    }
}

console.log("Building lookup table...");
const arr = _0x4491();
const lookup = new Map();

for (let i = 0; i < arr.length; i++) {
    const callArg = i + OFFSET;

    try {
        lookup.set(callArg, b64Dec(arr[i]));
    } catch { }
}

console.log(`Lookup table built: ${lookup.size} entries (0x${OFFSET.toString(16)}…0x${(arr.length + OFFSET - 1).toString(16)})`);


console.log(`Reading ${filePath}...`);
const code = readFileSync(filePath, "utf-8");

console.log("Parsing…");

const ast = parse(code, {
    sourceType: "module",
    errorRecovery: true,
});

let replaced = 0;
let skipped = 0;

traverse(ast, {
    CallExpression(path) {
        const { callee, arguments: args } = path.node;

        if (
            callee.type !== "Identifier" ||
            callee.name !== TARGET ||
            args.length !== 1 ||
            args[0].type !== "NumericLiteral"
        ) {
            if (callee.type === "Identifier" && callee.name === TARGET) skipped++;
            return;
        }

        const argVal = args[0].value;
        const decoded = lookup.get(argVal);

        if (decoded === undefined) {
            skipped++;
            return;
        }

        path.replaceWith(t.stringLiteral(decoded));
        replaced++;
    },
});

console.log(`Replaced: ${replaced}  Skipped (dynamic/unknown): ${skipped}`);
console.log("Generating output...");

const { code: outputCode } = generate(
    ast,
    {
        retainLines: false,
        compact: false,
        comments: true,
        jsescOption: { minimal: true },
    },
    code
);

writeFileSync(filePath, outputCode);
console.log(`Done! Written to ${filePath}`);
