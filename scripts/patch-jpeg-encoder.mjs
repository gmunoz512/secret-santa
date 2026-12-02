// jpeg-js 0.4.4 chooses Buffer when bundled as CommonJS, even in a browser.
 // Keep the pinned dependency's encoder output as bytes, not a Node-specific Buffer.
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../node_modules/jpeg-js/lib/encoder.js", import.meta.url);
const source = readFileSync(file, "utf8");
const original = "return Buffer.from(byteout);";
const replacement = "return new Uint8Array(byteout);";
if (source.includes(original)) {
  if (source.indexOf(original) !== source.lastIndexOf(original)) throw new Error("Unexpected jpeg-js encoder layout");
  writeFileSync(file, source.replace(original, replacement));
} else if (!source.includes(replacement)) {
  throw new Error("Unexpected jpeg-js encoder version; review browser compatibility");
}
