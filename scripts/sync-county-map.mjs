// Generate the public snapshot using the workspace civic export.
// Require review if a shared-code boundary moves upstream.
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { Script } from "node:vm";
import { openExternalLinksInNewTabs } from "./components/external-links.mjs";

const root = path.resolve(import.meta.dirname, "..");
const source = path.resolve(process.env.GAGE_MAP_SOURCE || path.join(root, "../Gage County Workspace/Gage-County-Map"));
const dest = path.join(root, "vendor/county-map");
const verify = process.argv.includes("--verify");
const sha = text => createHash("sha256").update(text).digest("hex");
const { civicMap } = await import(pathToFileURL(path.join(source,"scripts/civic.mjs")));
const outputs = civicMap();
function replaceOnce(s, from, to) {
  if (s.split(from).length !== 2) throw Error("Review county map integration at " + from);
  return s.replace(from, () => to);
}

let html = outputs.get("index.html");
html = replaceOnce(html, '  <script defer src="data/detail.js"></script>', '');
html = replaceOnce(html, '<title>Gage County, Nebraska | Plat map</title>',
  '<meta name="robots" content="noindex, follow">\n  <title>Gage County supervisor districts, Beatrice wards and school districts</title>');
html = replaceOnce(html, 'data-layer="districts"', 'data-layer="districts" checked');
for (const layer of ["townships", "sections"])
  html = replaceOnce(html, 'data-layer="' + layer + '" checked', 'data-layer="' + layer + '"');
html = replaceOnce(html, 'Nebraska <span>/</span> Plat map', 'Map layers');
html = replaceOnce(html, '<div id="scale">', '<p id="mapNotice" role="status" hidden></p>\n  <div id="scale">');
html = replaceOnce(html, '<main>', '<main id="main">');
html = replaceOnce(html, 'Drag to pan.', 'Drag to pan. In the guide, use two fingers to move the map on a phone. Open the full map for one-finger panning.');
html = openExternalLinksInNewTabs(html, "https://www.gagecountygop.org/");
outputs.set("index.html", html);

let js = outputs.get("map.js");
// Host-specific interaction. The page keeps normal wheel and swipe scrolling.
// Delay the large outlines file until the first parcel-scale view.
js = replaceOnce(js, " || typeof detail === 'undefined'", "");
js = replaceOnce(js, "      byId('selected').textContent=text;", "      byId('selected').textContent=text;\n      revealResult(byId('selection'));");
js = replaceOnce(js, '  const parcelScale = 88;', fs.readFileSync(path.join(root, "scripts/components/map-embed.js"), "utf8"));
js = replaceOnce(js, '    if (showParcels) {', '    if (showParcels && parcelDataReady()) {');
js = replaceOnce(js, "  canvas.addEventListener('wheel',e=>{", "  canvas.addEventListener('wheel',e=>{\n    if (embedded && !e.ctrlKey && !e.metaKey) return;");
js = replaceOnce(js, "    if (start && Math.hypot", "    if (embedded && e.pointerType==='touch' && pointers.size===1) {\n      if (start && Math.hypot(x-start[0],y-start[1])>4) start=null;\n      pointers.set(e.pointerId,[x,y]);\n      return;\n    }\n    if (start && Math.hypot");
js = js.replaceAll(".rel='noopener'", ".rel='noopener noreferrer'").replaceAll(".rel = 'noopener'", ".rel = 'noopener noreferrer'");
js = replaceOnce(js, "    panel.hidden=false;", "    panel.hidden=false;\n    revealResult(panel);");
js = replaceOnce(js, "The map data could not load. Keep the data folder with index.html and reload.", "The map could not load. Reload or use the contact directory in the government guide.");
new Script(js);
outputs.set("map.js", js);
outputs.set("map.css", outputs.get("map.css") + fs.readFileSync(path.join(root,"src/county-map.css"),"utf8"));

const hashes = {};
for (const [file, text] of outputs) {
  if (/assessor|residential|marketLegend|on\('markets'\)|marketLine|MIPS|parcel_id|ASSRLOC|groupFit|resVisible/i.test(text))
    throw Error("Non-civic content in " + file);
  hashes[file] = sha(text);
}
outputs.set("manifest.json", JSON.stringify({source:"Gage County Workspace/Gage-County-Map", hashes},null,2)+"\n");
for (const [file,text] of outputs) {
  const target = path.join(dest,file);
  if (verify) {
    if (!fs.existsSync(target) || fs.readFileSync(target,"utf8") !== text)
      throw Error("Outdated public snapshot. Review the workspace and run npm run sync:map.");
  } else {
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,text);
  }
}
console.log(verify ? "Workspace and public snapshot agree." : "Updated public county map snapshot.");
