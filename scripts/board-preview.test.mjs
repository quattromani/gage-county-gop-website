import { checkDiscovery } from "./discovery-checks.mjs";
import { checkSearch } from "./search-checks.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadBoardPreview } from "./components/board-preview-data.mjs";

const root = path.resolve(import.meta.dirname, "..");
const read = file => fs.readFileSync(path.join(root, ".local-boards", file), "utf8");
const page = read("government.html");
const involved = read("committees.html");
const running = involved.split('id="run-for-office"')[1]?.split("</section>")[0];
const {boards, year, other} = loadBoardPreview(root);
const profiles = new Map([...page.matchAll(/<article class="board-profile" id="([^"]+)"([\s\S]*?)<\/article>/g)].map(([,id,text]) => [id,text]));

test("local-only preview, ordinary build and raw evidence stay separate", () => {
  assert.match(page, /content="noindex, nofollow"/);
  assert.doesNotMatch(page, /src="\.\/analytics|officials-draft|membership_status|review_queue|historical-baseline|project-docs/);
  for (const file of fs.readdirSync(path.join(root,".local-boards"), {recursive:true})) {
    assert.doesNotMatch(file,/officials-draft|review-queue|evidence\/|historical-baseline/);
  }
  for (const file of ["government.html","committees.html"]) {
    const normal = path.join(root,"dist",file);
    if (fs.existsSync(normal)) assert.doesNotMatch(fs.readFileSync(normal,"utf8"), /local-boards|run-for-office|board-profile/);
  }
});

test("the board preview retains the public directories, district descriptions and participation guide", () => {
  const government = JSON.parse(fs.readFileSync(path.join(root,"src/government.json"), "utf8"));
  for (const id of ["supervisors", "city-council", "communities", "county-offices", "county-services", "state-representation", "state-offices", "federal-offices"]) {
    assert.equal(page.split(`id="${id}"`).length - 1, 1, id);
    assert.ok(page.includes(`href="#${id}"`), id);
  }
  for (const entry of [...government.directories.state.offices, ...government.directories.federal]) {
    assert.ok(page.includes(`id="${entry.id}"`), entry.id);
  }
  for (const {district, coverage} of government.board.districts) {
    assert.ok(profiles.get("supervisors").includes(`href="#supervisor-district-${district}">District ${district}</a> · ${coverage.replaceAll("&","&amp;")}`));
  }
  for (const id of ["volunteer-teams", "party-organization"]) assert.ok(involved.includes(`id="${id}"`));
  assert.equal(involved.split('id="run-for-office"').length - 1, 1);
  assert.doesNotMatch(page, /id="run-for-office"/);
  assert.ok(involved.includes('href="#run-for-office"'));
  assert.ok(involved.includes('href="./local-boards.css'));
});

test("all 44 profiles link only to official roster, term and election evidence", () => {
  assert.equal(profiles.size,44);
  assert.equal(new Set(boards.filter(b=>b.number).map(b=>b.number)).size,9);
  for (const b of boards) {
    const body = profiles.get(b.id);
    assert.ok(body && body.includes("Official sources"), b.id);
    assert.equal((body.match(/target="_blank" rel="noopener noreferrer"/g) || []).length,b.references.size + Number(["city","county"].includes(b.kind)));
    assert.doesNotMatch(body,/null|undefined|\b\d{5}\b.*\bNE\b/);
    assert.ok(body.includes(b.upcoming.seats + " seats in " + b.upcoming.year));
  }
  assert.match(profiles.get("school-lewiston"),/Curtis Sisco/);
  assert.match(profiles.get("school-lewiston"),/Pawnee.*#page=10/);
});

test("stale, ambiguous and unnamed observations do not become roster claims", () => {
  assert.match(profiles.get("village-pickrell"),/September 21, 2026 minutes[^]*Kenneth R. Schuster[^]*Pickrell_B2627.pdf#page=24/);
  assert.match(profiles.get("village-clatonia"),/December 14, 2026 minutes[^]*John Schuerman/);
  assert.match(profiles.get("school-southern"),/November 9, 2026 roll call/);
  assert.match(profiles.get("school-lewiston"),/December 9, 2026 roll call/);
  assert.doesNotMatch(profiles.get("school-lewiston"),/Emily Bohling/);
  assert.match(profiles.get("school-tri-county"),/December 14, 2026 voting record[^]*Brandon Esau/);
  assert.match(profiles.get("school-beatrice"),/Janet Byars<[^]*?Jan. 2026–Jan. 2029/);
  assert.match(profiles.get("school-freeman"),/A.J. Wiese<[^]*?Jan. 2025–Jan. 2029/);
  assert.match(profiles.get("township-glenwood"),/3 names remain unconfirmed/);
  assert.match(profiles.get("village-pickrell"),/2 seats in 2028/);
  assert.match(profiles.get("village-cortland"),/Cheryl Goforth.*Cheryl Moormeier/);
  assert.doesNotMatch(profiles.get("school-beatrice").split("</table>")[0],/Chad Omar/);
});

test("regular election projections count seats, including the ward exceptions", () => {
  assert.equal(year,2028);
  const total = kind => boards.filter(b=>b.kind === kind && b.upcoming.year === year).reduce((n,b)=>n+b.upcoming.seats,0);
  assert.deepEqual(["village","school","township"].map(total),[19,27,0]);
  assert.equal(boards.filter(b=>b.kind==="township" && b.upcoming.year===2030 && b.upcoming.seats===3).length,24);
  assert.equal(other.reduce((n,o)=>n+o.seats,0),11);
  const guide = running;
  assert.match(guide,/Diller-Odell<\/a><small>Ward 2/);
  assert.match(guide,/Norris<\/a>[^]*?Burbach<small>Ward 1[^]*?Devine<small>Ward 3[^]*?Kubicek<small>Ward 5/);
  assert.match(guide,/Blue Springs City Council<small>At large/);
  assert.match(guide,/One each in Districts 2, 4, and 6/);
});

test("map, board guide, and Get involved have valid cross-links", () => {
  const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for (const [,hash] of page.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(hash),hash);
  for (const html of [page, read("sitemap.html")]) assert.ok(html.includes('href="./committees.html#run-for-office"'));
  for (const [,hash] of involved.matchAll(/href="#([^"]+)"/g)) assert.ok(involved.includes(`id="${hash}"`), hash);
  const targets = [...running.matchAll(/href="\.\/government\.html#([^"]+)"/g)].map(m => m[1]);
  assert.ok(targets.includes("supervisors") && targets.includes("city-council"));
  for (const hash of targets) assert.ok(ids.includes(hash), hash);
  assert.match(page, /id="government-map"[^]*id="directory"[^]*id="local-boards"[^]*id="communities"/);
  assert.match(page, /href="#directory">Contact directory[^]*href="#local-boards">Local boards/);
  assert.ok(page.includes('href="#county-services">County services</a>'));
  assert.ok(page.includes('id="services-title">County services</h2>'));
  assert.equal(read("county-map/map.js"),fs.readFileSync(path.join(root,"vendor/county-map/map.js"),"utf8"));
});

test("the party recruiting contact follows the official election office link", () => {
  const {email} = JSON.parse(fs.readFileSync(path.join(root,"src/content.json"),"utf8"));
  const guide = running.split('class="seat-guide"')[0];
  assert.match(guide, /href="https:[^"]+"[^>]*>Gage County Election Office[^]*class="candidate-help"[^]*recruiting committee/);
  assert.ok(guide.includes(`href="mailto:${email}?subject=Running%20for%20local%20office">Email us about running for office`));
});

test("mapped boards preserve individual links and never transfer terms by list position", () => {
  const county = profiles.get("supervisors"), council = profiles.get("city-council");
  for (const prefix of ["tel:", "mailto:"]) assert.equal(county.split(prefix).length-1,7);
  for (let i=1;i<=7;i++) assert.ok(county.includes('id="supervisor-district-'+i+'"'));
  for (let i=1;i<=4;i++) assert.ok(council.includes('id="beatrice-ward-'+i+'"'));
  assert.match(council,/Mayor<[^]*Duane Ruh<[^]*Dec. 2030[^]*beatrice-ward-1[^]*Gary Barnard<\/strong> <span class="council-role">Council President<\/span>[^]*Dec. 2028/);
  assert.equal(council.split("council-role").length-1,1);
  assert.match(council,/beatrice-ward-3[^]*Mike McLain[^]*beatrice-ward-4[^]*Rod Aden/);
  assert.doesNotMatch(council,/separate council page|lists different members/);
  assert.doesNotMatch(page,/class="gov-supervisors"/);
  for (const id of ["state-representation","county-offices","county-services"]) assert.ok(page.includes('id="'+id+'"'));
  const script = fs.readFileSync(path.join(root,"vendor/county-map/data/representatives.js"),"utf8");
  const map = JSON.parse(script.slice("const representatives = ".length).trim().replace(/;$/, ""));
  map.council[1].reverse();
  assert.equal(loadBoardPreview(root,map).other.find(o=>o.anchor==="city-council").slots[0].name,"Gary Barnard");
  map.supervisors[2] = "Different member";
  assert.throws(()=>loadBoardPreview(root,map),/Check seat term/);
});

test("each projected seat shows a supported match or an explicit gap", () => {
  const guide = running;
  const rows = [...guide.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].flatMap(m=>m[1].match(/<tr>/g));
  assert.equal(rows.length,57);
  assert.equal(guide.split('class="unconfirmed"').length-1,1);
  assert.equal(guide.split("<td>Jan. 2029</td>").length-1,30);
  assert.equal(guide.split("<td>Dec. 2028</td>").length-1,27);
  assert.doesNotMatch(guide,/Duane Ruh|Chad Omar|Tim Sedlacek|Terry Doyle|Eddie Dorn/);
  assert.deepEqual(other[0].slots.map(r=>r.name),["Emily Haxby","Rick Clabaugh","Rex Adams"]);
  assert.deepEqual(other[1].slots.map(r=>r.name),["Gary Barnard","Ted Fairbanks","Dana Hydo","Alex Eckhoff"]);
  assert.deepEqual(other[2].slots.map(r=>r.name),["Verona Neumann","Ronnie Rainey"]);
  assert.deepEqual(other[3].slots.map(r=>r.name),["Max Allen","Sue Sapp"]);
  assert.deepEqual(boards.find(b=>b.id==="school-beatrice").seats.map(r=>r.name),["Eric Book","Janet Byars","Erin Hamilton"]);
  assert.ok(boards.find(b=>b.id==="school-freeman").seats.some(r=>r.name==="A.J. Wiese"));
  assert.deepEqual(boards.find(b=>b.id==="village-pickrell").seats.map(r=>r.name),["Kenneth R. Schuster",null]);
});

test("the public sitemap still leads to the right officials in the board preview", () => {
  const sitemap = read("sitemap.html");
  assert.match(sitemap, /#directory">Contact directory[^]*#local-boards">Local boards/);
  assert.ok(sitemap.includes('#county-services">County services'));
  const links = [...sitemap.matchAll(/href="\.\/government\.html#([\w-]+)"/g)].map(match => match[1]);
  for (const id of ["district-maps", "directory-sources", "supervisor-district-1", "beatrice-ward-1"]) {
    assert.ok(links.includes(id), id);
  }
  for (const id of links) assert.equal(page.split(`id="${id}"`).length - 1, 1, id);
});

checkSearch(read, true);
checkDiscovery(read, true);

test("the former school directory opens the school board list in the preview", () => {
  const legacy = read("school-boards/index.html");
  assert.ok(legacy.includes('http-equiv="refresh" content="0;url=../government.html#school-boards"'));
  assert.ok(legacy.includes('href="../government.html#school-boards"'));
  assert.ok(page.includes('id="school-boards">School boards</h3>'));
});
