// Loads the newest numbers published by my NBP and GUS pipelines on GitHub, puts them into DATA
// and draws the charts again. If GitHub cannot be reached, the charts keep the snapshot from data.js.
// Downloaded values are checked before use and only ever shown as text or as SVG coordinates.

const LIVE_NBP = "https://raw.githubusercontent.com/jankuras-dataanalyst/nbp-fx-pipeline/main/data/clean/major_rates.csv";
const LIVE_GUS = "https://raw.githubusercontent.com/jankuras-dataanalyst/poland-economy-gus/main/data/clean/main_indicators.csv";

function getFile(url) {
  return fetch(url).then(function (response) {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response;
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

// CSV file, one row per day: date,EUR,USD,CHF,GBP
function loadNbp() {
  return getFile(LIVE_NBP).then(function (file) { return file.text(); }).then(function (text) {
    const rows = text.trim().split("\n").map(function (row) { return row.trim().split(","); });
    const header = rows.shift();
    const dates = rows.map(function (row) { return row[0]; });
    const monthly = {};
    for (const code of ["EUR", "USD", "CHF"]) {
      const column = header.indexOf(code);
      const values = rows.map(function (row) { return parseFloat(row[column]); });
      if (!isSeries(dates, values)) throw new Error("Unexpected data for " + code);
      monthly[code] = monthlyAverages(dates, values);
    }
    DATA.nbp = { as_of: dates[dates.length - 1], monthly: monthly };
  });
}

// CSV file, one row per month: date,cpi_yoy and other indicators; months without inflation data are left out
function loadGus() {
  return getFile(LIVE_GUS).then(function (file) { return file.text(); }).then(function (text) {
    const rows = text.trim().split("\n").map(function (row) { return row.trim().split(","); });
    const column = rows.shift().indexOf("cpi_yoy");
    const known = rows.filter(function (row) { return Number.isFinite(parseFloat(row[column])); });
    const months = known.map(function (row) { return row[0].slice(0, 7); });
    const values = known.map(function (row) { return parseFloat(row[column]); });
    if (!isSeries(months, values)) throw new Error("Unexpected data for CPI");
    DATA.gus = { cpi: { months: months, values: values } };
  });
}

// Each source is loaded on its own: if one fails, the other one is still used
function loadLiveData() {
  return Promise.allSettled([loadNbp(), loadGus()]).then(redrawAll);
}
