import { _0x4491 } from "../src/encStrs.js";

function decryptAll() {
    const arr = _0x4491();
    const results = {};

    const b64Dec = (str) => {
        const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=";
        let output = "";
        let i = 0, enc1, enc2, enc3, enc4;

        for (let j = 0; j < str.length; j++) {
            const c = chars.indexOf(str[j]);

            if (c === -1) continue; // skip non-b64 chars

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

        // Convert to percent-encoded then decode URI
        let pct = "";

        for (let k = 0; k < output.length; k++) {
            pct += "%" + ("00" + output.charCodeAt(k).toString(16)).slice(-2);
        }

        try { 
            return decodeURIComponent(pct);
        } catch { 
            return output;
        }
    };

    for (let i = 0; i < arr.length; i++) {
        try {
            const decoded = b64Dec(arr[i]);
            // Index used in `decryptInteger` calls = i + 0x103
            results[i] = {
                raw: arr[i],
                decoded,
                callIndex: i + 0x103,  // hex: (i + 259).toString(16)
            };
        } catch {
            results[i] = { 
                raw: arr[i], 
                decoded: "(error)", 
                callIndex: i + 0x103 
            };
        }
    }

    return results;
}

const decrypted = decryptAll();


for (const [i, v] of Object.entries(decrypted)) {
    if (v.decoded && v.decoded !== v.raw) {
        console.log(`[${i}] 0x${v.callIndex.toString(16)} => ${v.decoded}`);
    }
}

/*
for (const [_, v] of Object.entries(decrypted)) {
    if (v.decoded && v.decoded !== v.raw) {
        console.log(v.decoded);
    }
}
*/