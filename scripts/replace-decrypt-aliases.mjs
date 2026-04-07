#!/usr/bin/env node

import { readFileSync, writeFileSync } from "fs";
import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";
import _generate from "@babel/generator";

const traverse = _traverse.default;
const generate = _generate.default;

const TARGET = "decryptInteger";
const filePath = process.argv[2] ?? "../src/out.js";

console.log(`Reading ${filePath}…`);

const code = readFileSync(filePath, "utf-8");

console.log("Parsing...");

const ast = parse(code, {
    sourceType: "module",
    errorRecovery: true,
});

const aliases = new Set();
let prevSize = -1;
let passes = 0;

while (aliases.size !== prevSize) {
    prevSize = aliases.size;
    passes++;

    traverse(ast, {
        VariableDeclarator({ node }) {
            const { id, init } = node;

            if (
                id.type === "Identifier" &&
                init?.type === "Identifier" &&
                (init.name === TARGET || aliases.has(init.name)) &&
                id.name !== TARGET
            ) {
                aliases.add(id.name);
            }
        },
    });
}

console.log(`Found ${aliases.size} alias(es) in ${passes} collection pass(es):`);
console.log(" ", [...aliases].join(", "));

if (aliases.size === 0) {
    console.log("Nothing to do.");
    process.exit(0);
}

traverse(ast, {
    Identifier(path) {
        if (!aliases.has(path.node.name)) return;

        const { parent } = path;

        if (parent.type === "VariableDeclarator" && parent.id === path.node) return;

        if (
            (parent.type === "ObjectProperty" || parent.type === "ObjectMethod") &&
            parent.key === path.node &&
            !parent.computed
        ) {
            return;
        }

        if (
            (parent.type === "ClassMethod" || parent.type === "ClassProperty") &&
            parent.key === path.node &&
            !parent.computed
        ) {
            return;
        }

        path.node.name = TARGET;
    },
});

traverse(ast, {
    VariableDeclarator(path) {
        const { id, init } = path.node;

        if (
            id.type === "Identifier" &&
            aliases.has(id.name) &&
            init?.type === "Identifier" &&
            (init.name === TARGET || aliases.has(init.name))
        ) {
            const declPath = path.parentPath;

            if (declPath.node.declarations.length === 1) {
                declPath.remove();
            } else {
                path.remove();
            }
        }
    },
});

console.log("Generating output...");
const { code: outputCode } = generate(
    ast,
    {
        retainLines: false,
        compact: false,
        comments: true,
        jsescOption: { minimal: true },
    },
    code,
);

writeFileSync(filePath, outputCode);
console.log(`Done! Written to ${filePath}`);
