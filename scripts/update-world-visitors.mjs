import { mkdir, writeFile } from "node:fs/promises";

const siteInput = process.env.GOATCOUNTER_SITE;
const apiKey = process.env.GOATCOUNTER_API_KEY;

if (!siteInput) throw new Error("Missing GOATCOUNTER_SITE secret.");
if (!apiKey) throw new Error("Missing GOATCOUNTER_API_KEY secret.");

function getSiteOrigin(value) {
  const input = value.trim();
  const url = input.startsWith("https://") || input.startsWith("http://")
    ? new URL(input)
    : new URL("https://" + (input.includes(".") ? input : input + ".goatcounter.com"));

  if (url.protocol !== "https:") {
    throw new Error("GoatCounter must be accessed over HTTPS.");
  }
  return url.origin;
}

const apiBase = getSiteOrigin(siteInput) + "/api/v0";
const headers = {
  Accept: "application/json",
  Authorization: "Bearer " + apiKey,
};
const end = new Date();
const range = {
  start: "1970-01-01T00:00:00Z",
  end: end.toISOString(),
};

async function getJson(path, params = {}) {
  const query = new URLSearchParams({ ...range, ...params });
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

const total = await getJson("/stats/total");
if (!Number.isFinite(Number(total.total))) {
  throw new Error("Unexpected GoatCounter total-statistics response.");
}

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
  const rawId = String(item.id || "");
  const code = rawId.slice(0, 2).toUpperCase();
  const count = Number(item.count) || 0;
  if (count <= 0) continue;

  const validCode = /^[A-Z]{2}$/.test(code) ? code : "";
  const name = validCode
    ? (displayNames.of(validCode) || String(item.name || validCode))
    : String(item.name || "Unknown");

  const key = validCode || name;
  const previous = grouped.get(key) || {
    code: validCode,
    name,
    visitors: 0,
  };
  previous.visitors += count;
  grouped.set(key, previous);
}

const countries = [...grouped.values()].sort((a, b) => b.visitors - a.visitors);
const data = {
  provider: "GoatCounter",
  updatedAt: end.toISOString(),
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
