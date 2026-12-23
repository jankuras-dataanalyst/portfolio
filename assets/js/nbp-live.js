// Live data on the NBP project page.
// The pipeline (GitHub Actions) saves fresh JSON files to GitHub every working day,
// and this script reads them directly, so the page is always up to date.

const dataUrl = "https://raw.githubusercontent.com/jankuras-dataanalyst/nbp-fx-pipeline/main/data/exports/site/";

// Colours are read from the page's stylesheet (CSS variables), so the chart follows the site's design.
function cssValue(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
Chart.defaults.locale = "en-GB";   // decimal points also in a browser set to another language

const majorCurrencies = ["EUR", "USD", "CHF", "GBP"];

// one fixed colour per currency (it never changes when the range changes)
const currencyColors = {
  EUR: cssValue("--prussian"),
  USD: cssValue("--grey"),
  CHF: cssValue("--carmine"),
  GBP: cssValue("--ochre")
};

let fxData = null;   // the whole history, loaded once
let fxChart = null;  // the Chart.js object


// "2026-12-22" -> "22 December 2026"
function formatDay(date) {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function formatPercent(value) {
  let text = (value * 100).toFixed(2) + "%";
  if (value > 0) {
    text = "+" + text;
  }
  return text;
}

// Creates <div class="..."> with plain text inside. Text from downloaded files is always
// inserted as text, never as HTML, so it cannot add code to the page.
function textDiv(className, text) {
  const div = document.createElement("div");
  div.className = className;
  div.textContent = text;
  return div;
}


// ---------- KPI tiles: latest rate and 1-year change ----------

function showLatestRates(data) {
  const box = document.getElementById("kpis");
  box.replaceChildren();

  for (const code of majorCurrencies) {
    for (const rate of data.rates) {
      if (rate.code !== code) {
        continue;
      }

      // a higher rate means a weaker złoty
      let changeClass = "down";
      if (rate.change_1y > 0) {
        changeClass = "up";
      }

      const tile = document.createElement("div");
      tile.className = "kpi";
      tile.appendChild(textDiv("code", code + "/PLN · " + rate.name_en));
      tile.appendChild(textDiv("rate", Number(rate.mid).toFixed(4)));
      tile.appendChild(textDiv("chg " + changeClass, formatPercent(rate.change_1y) + " in 1 year"));
      box.appendChild(tile);
    }
  }

  const asOf = document.getElementById("as-of");
  asOf.querySelector("strong").textContent = formatDay(data.as_of);
  asOf.hidden = false;
}


// ---------- line chart with range buttons ----------

function getStartDate(years) {
  if (years === "all") {
    return "0000-00-00";
  }
  const lastDate = new Date(fxData.dates[fxData.dates.length - 1]);
  lastDate.setUTCFullYear(lastDate.getUTCFullYear() - Number(years));
  return lastDate.toISOString().slice(0, 10);
}

// The labels under the chart: the first day of every year (or of every month when one year is shown).
// Chart.js leaves out every second or third one when the screen is narrow.
function firstDays(dates, years) {
  const length = years === "1" ? 7 : 4;   // compare "2026-12" or "2026"
  const ticks = [];
  for (let i = 0; i < dates.length; i++) {
    const before = i > 0 ? dates[i - 1] : "";
    if (dates[i].slice(0, length) !== before.slice(0, length) && (i > 0 || years === "all")) {
      ticks.push({ value: i });
    }
  }
  return ticks;
}

function tickLabel(date, years) {
  if (years === "1") {
    return new Date(date).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  return date.slice(0, 4);
}

function drawChart(years) {
  const startDate = getStartDate(years);

  // keep only the days inside the chosen range
  const labels = [];
  const values = { EUR: [], USD: [], CHF: [], GBP: [] };

  for (let i = 0; i < fxData.dates.length; i++) {
    if (fxData.dates[i] >= startDate) {
      labels.push(fxData.dates[i]);
      for (const code of majorCurrencies) {
        values[code].push(fxData.series[code][i]);
      }
    }
  }

  const datasets = [];
  for (const code of majorCurrencies) {
    datasets.push({
      label: code,
      data: values[code],
      borderColor: currencyColors[code],
      backgroundColor: currencyColors[code],
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 4,
      spanGaps: true
    });
  }

  if (fxChart) {
    fxChart.destroy();
  }

  const ctx = document.getElementById("fx-chart");
  fxChart = new Chart(ctx, {
    type: "line",
    data: { labels: labels, datasets: datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          position: "top",
          align: "start",
          labels: { color: cssValue("--ink"), usePointStyle: true, pointStyle: "line", boxWidth: 24 }
        },
        tooltip: {
          backgroundColor: cssValue("--paper"),
          borderColor: cssValue("--ink"),
          borderWidth: 1,
          titleColor: cssValue("--ink"),
          bodyColor: cssValue("--ink"),
          callbacks: {
            title: function (items) {
              return formatDay(items[0].label);
            },
            label: function (item) {
              return " " + item.dataset.label + "/PLN  " + Number(item.raw).toFixed(4);
            }
          }
        }
      },
      scales: {
        x: {
          afterBuildTicks: function (axis) {
            axis.ticks = firstDays(labels, years);
          },
          ticks: {
            color: cssValue("--ink-2"),
            maxRotation: 0,
            autoSkipPadding: 14,
            callback: function (index) {
              return tickLabel(labels[index], years);
            }
          },
          grid: { drawOnChartArea: false, color: cssValue("--rule") }
        },
        y: {
          ticks: { color: cssValue("--ink-2") },
          grid: { color: cssValue("--rule") },
          title: { display: true, text: "PLN per 1 unit", color: cssValue("--ink-2") }
        }
      }
    }
  });
}

function setUpRangeButtons() {
  const buttons = document.querySelectorAll(".range-btns .filter-btn");
  for (const button of buttons) {
    button.addEventListener("click", function () {
      for (const other of buttons) {
        other.setAttribute("aria-pressed", other === button);
      }
      drawChart(button.dataset.years);
    });
  }
}


// ---------- load everything ----------

fetch(dataUrl + "latest_rates.json")
  .then(function (response) {
    if (!response.ok) { throw new Error("HTTP " + response.status); }
    return response.json();
  })
  .then(showLatestRates)
  .catch(function () {
    document.getElementById("kpis").replaceChildren(textDiv("dim", "Live rates are not available right now."));
  });

fetch(dataUrl + "fx_major_daily.json")
  .then(function (response) {
    if (!response.ok) { throw new Error("HTTP " + response.status); }
    return response.json();
  })
  .then(function (data) {
    fxData = data;
    return document.fonts.ready;   // the labels on the chart use the font of the page
  })
  .then(function () {
    drawChart("5");
    setUpRangeButtons();
  })
  .catch(function () {
    document.querySelector(".chart-box").hidden = true;
    document.querySelector(".range-btns").hidden = true;
    document.getElementById("chart-status").textContent = "The chart could not load the data right now. Please try again later.";
  });
