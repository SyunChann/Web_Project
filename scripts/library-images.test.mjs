import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadDiscovery } from "./helpers/discovery.mjs";
const images=JSON.parse(fs.readFileSync("src/data/libraryImages.json","utf8"));
const {libraryImage}=loadDiscovery("src/lib/libraryImages.ts",{"@/data/libraryImages.json":{default:images}});
test("curated library images resolve only to packaged public assets and never arbitrary remote URLs",()=>{
 assert.ok(Object.keys(images).length>=31);
 for(const [id,path] of Object.entries(images)){assert.equal(libraryImage(id),path);assert.ok(fs.existsSync("public"+path),path);assert.ok(fs.statSync("public"+path).size>500);}
 assert.equal(libraryImage("user-post"),null);assert.equal(libraryImage("https://evil.test/image.jpg"),null);
});
