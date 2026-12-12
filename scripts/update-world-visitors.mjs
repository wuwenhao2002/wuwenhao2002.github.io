import { mkdir, writeFile } from "node:fs/promises";

const apiKey = (process.env.GOATCOUNTER_API_KEY || "").trim();
if (!apiKey) throw new Error("Missing GOATCOUNTER_API_KEY secret.");

const apiBase = "https://wenhao.goatcounter.com/api/v0";
const headers = {
  Accept: "application/json",
  "Content-Type": "application/json",
  Authorization: "Bearer " + apiKey,
};

// GoatCounter's stats endpoints expect start/end rounded to the hour.
const endDate = new Date();
endDate.setUTCMinutes(0, 0, 0);
const range = {
  start: "1970-01-01T00:00:00Z",
  end: endDate.toISOString(),
};

async function getJson(path, params = {}, useDateRange = true) {
  const query = new URLSearchParams({ ...(useDateRange ? range : {}), ...params });
  const response = await fetch(apiBase + path + "?" + query.toString(), { headers });
  const body = await response.text();

  if (!response.ok) {
    throw new Error("GoatCounter API returned " + response.status + ": " + body.slice(0, 500));
  }

  const data = JSON.parse(body);
  if (data.error || data.errors) {
    throw new Error("GoatCounter API error: " + JSON.stringify(data.error || data.errors));
  }
  return data;
}

// Validate the token first, separately from statistics permissions or parameters.
await getJson("/me", {}, false);
console.log("GoatCounter API token accepted.");

// This endpoint returns the total number of visitors for the selected date range.
const total = await getJson("/stats/total");
if (!Number.isFinite(Number(total.total))) {
  throw new Error("Unexpected GoatCounter total-statistics response.");
}

// The locations endpoint returns {stats:[{id,name,count}], more}; fetch all rows.
const locations = [];
let offset = 0;
while (true) {
  const result = await getJson("/stats/locations", {
    limit: "100",
    offset: String(offset),
  });
  const batch = Array.isArray(result.stats) ? result.stats : [];
  locations.push(...batch);
  if (!result.more || batch.length === 0) break;
  offset += batch.length;
  if (offset > 5000) throw new Error("Too many location rows; stopping pagination.");
}

const displayNames = new Intl.DisplayNames(["en"], { type: "region" });
const grouped = new Map();

for (const item of locations) {
  const rawId = String(item.id || "").trim().toUpperCase();
  const code = /^[A-Z]{2}$/.test(rawId) ? rawId : "";
  const count = Number(item.count) || 0;
  if (count <= 0) continue;

  const name = String(
    item.name || (code ? displayNames.of(code) : "Unknown")
  );
  const key = code || name;
  const previous = grouped.get(key) || { code, name, visitors: 0 };
  previous.visitors += count;
  grouped.set(key, previous);
}

const countries = [...grouped.values()].sort((a, b) => b.visitors - a.visitors);
const data = {
  provider: "GoatCounter",
  updatedAt: new Date().toISOString(),
  stats: { visitors: Number(total.total) },
  countries,
};

await mkdir("assets/data", { recursive: true });
await writeFile(
  "assets/data/world-visitors.json",
  JSON.stringify(data, null, 2) + "\n",
  "utf8",
);

console.log(
  "Updated World Visitors from GoatCounter: " +
  data.stats.visitors + " visitors across " + countries.length + " countries.",
);
