import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "../local-civic-reference/src/data/civic-meetings");
const target = path.join(root, "vendor/gage-calendar.json");

export function calendarConfig(sync = false) {
  const file = path.join(source, "gage-calendar.json");
  const config = JSON.parse(fs.readFileSync(sync ? file : target, "utf8"));
  const ids = new Set(config.series.map(s => s.id));
  const validDate = date => new Date(date + "T00:00:00Z").toISOString().slice(0,10) === date;
  const validTime = time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
  if (ids.size !== config.series.length || config.timeZone !== "America/Chicago" || !validDate(config.reviewed))
    throw Error("Review local meeting series");
  for (const entry of config.series) {
    if (!config.venues[entry.group] || !validTime(entry.time) || (entry.fortnightFrom && !validDate(entry.fortnightFrom)) ||
        entry.mondays?.some(n => !Number.isInteger(n) || n < 1 || n > 5))
      throw Error("Invalid meeting schedule for " + entry.id);
  }
  for (const record of [...config.notices, ...config.exceptions]) {
    if (!config.sources[record.source] || !(record.series || [record.id]).every(id => ids.has(id)) ||
        !(record.dates || [record.date]).every(validDate) || (record.movedTo && !validDate(record.movedTo)) ||
        (record.time && !validTime(record.time)) ||
        (record.endTime && (!validTime(record.endTime) || record.endTime <= (record.time || config.series.find(s => s.id === record.id)?.time)))) throw Error("Review local meeting change or notice");
  }
  const links = [...config.series.map(s => s.link), ...Object.values(config.sources)];
  if (links.some(url => new URL(url).protocol !== "https:")) throw Error("Invalid meeting link");
  if (fs.existsSync(file)) {
    const register = JSON.parse(fs.readFileSync(path.join(source, "coverage-register.json"), "utf8"));
    if (!config.series.every(s => register.bodies.some(body => body.id === s.body)))
      throw Error("Check Local Civic Reference body IDs");
    if (!sync && JSON.stringify(config) !== JSON.stringify(JSON.parse(fs.readFileSync(file, "utf8"))))
      throw Error("Local meeting schedule changed. Review and run npm run sync:meetings.");
  }
  if (sync) fs.writeFileSync(target, JSON.stringify(config, null, 2) + "\n");
  return config;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) calendarConfig(true);
