import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

// Pages builds run without the sibling workspace. Check the reviewed snapshot
// everywhere and compare it to the workspace whenever that source is present.
export function publishCountyMap(root, out, government) {
  const workspace = process.env.GAGE_MAP_SOURCE || path.resolve(root, "../Gage County Workspace/Gage-County-Map");
  if (process.env.GAGE_MAP_SOURCE || fs.existsSync(workspace)) {
    execFileSync(process.execPath, [path.join(root, "scripts/sync-county-map.mjs"), "--verify"], { stdio: "inherit" });
  }
  const source = path.join(root, "vendor/county-map");
  const target = path.join(out, "county-map");
  const {hashes} = JSON.parse(fs.readFileSync(path.join(source,"manifest.json")));
  const files = ["index.html","map.js","map.css","address-search.js","address-search.css","data/addresses.js","data/atlas.js","data/schools.js","data/boundaries.js","data/representatives.js","data/detail.js"];
  fs.mkdirSync(path.join(target,"data"), {recursive:true});
  for (const file of files) {
    const bytes = fs.readFileSync(path.join(source,file));
    if (createHash("sha256").update(bytes).digest("hex") !== hashes[file])
      throw Error("Invalid map snapshot. Run npm run sync:map and review " + file);
    fs.writeFileSync(path.join(target,file),bytes);
  }
  const script = fs.readFileSync(path.join(target,"data/representatives.js"),"utf8");
  const roster = JSON.parse(script.slice("const representatives = ".length).trim().replace(/;$/, ""));
  for (const {district, personId, phone, email} of government.board.districts) {
    if (government.people[personId].name !== roster.supervisors[district])
      throw Error("Reconcile the county contact with the map before publishing district " + district);
    if (phone !== roster.contacts[district].phone || email !== roster.contacts[district].email)
      throw Error("Reconcile the phone and email with the workspace for district " + district);
  }
  return roster;
}
