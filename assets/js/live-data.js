// Loads the newest numbers published by my NBP and GUS pipelines on GitHub, puts them into DATA
// and draws the charts again. If GitHub cannot be reached, the charts keep the snapshot from data.js.
// Downloaded values are checked before use and only ever shown as text or as SVG coordinates.

const LIVE_NBP = "https://raw.githubusercontent.com/jankuras-dataanalyst/nbp-fx-pipeline/main/data/exports/site/fx_major_daily.json";
const LIVE_GUS = "https://raw.githubusercontent.com/jankuras-dataanalyst/poland-economy-gus/main/data/site/indicators.json";

function getJson(url) {
  return fetch(url).then(function (response) {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  });
}

// true when both are lists of the same length, there are numbers in it and every date looks like 2026-12 or 2026-12-22
function isSeries(dates, values) {
  return Array.isArray(dates) && Array.isArray(values) && dates.length === values.length && values.some(Number.isFinite) &&
    dates.every(function (date) { return /^\d{4}-\d{2}(-\d{2})?$/.test(date); });
}

// daily rates -> the average of each month; days without a number are left out
function monthlyAverages(dates, values) {
  const sums = new Map();
  dates.forEach(function (date, i) {
    if (!Number.isFinite(values[i])) return;
    const month = date.slice(0, 7);
    const entry = sums.get(month) || { sum: 0, count: 0 };
    entry.sum += values[i];
    entry.count += 1;
    sums.set(month, entry);
  });
  const averages = [];
  for (const entry of sums.values()) averages.push(Math.round(entry.sum / entry.count * 10000) / 10000);
  return { months: Array.from(sums.keys()), values: averages };
}

function loadNbp() {
  return getJson(LIVE_NBP).then(function (file) {
    const monthly = {};
    for (const code of ["EUR", "USD", "CHF"]) {
      if (!isSeries(file.dates, file.series[code])) throw new Error("Unexpected data for " + code);
      monthly[code] = monthlyAverages(file.dates, file.series[code]);
    }
    DATA.nbp = { as_of: file.dates[file.dates.length - 1], monthly: monthly };
  });
}

function loadGus() {
  return getJson(LIVE_GUS).then(function (file) {
    const cpi = file.series.find(function (series) { return series.id === "cpi_yoy"; });
    if (!isSeries(cpi.dates, cpi.values)) throw new Error("Unexpected data for CPI");
    const months = [], values = [];
    cpi.values.forEach(function (value, i) {
      if (!Number.isFinite(value)) return;
      months.push(cpi.dates[i]);
      values.push(Math.round((value - 100) * 10) / 10);   // published as "a year earlier = 100"
    });
    DATA.gus = { cpi: { months: months, values: values } };
  });
}

// Each source is loaded on its own: if one fails, the other one is still used
function loadLiveData() {
  return Promise.allSettled([loadNbp(), loadGus()]).then(redrawAll);
}
