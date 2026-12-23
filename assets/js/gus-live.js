// Live data on the GUS project page.
// The pipeline saves data/site/indicators.json to GitHub after every new GUS bulletin,
// and this script reads that file, so the numbers here change without editing the page.

const gusDataUrl = "https://raw.githubusercontent.com/jankuras-dataanalyst/poland-economy-gus/main/data/site/indicators.json";

// Colours are read from the page's stylesheet (CSS variables), so the chart follows the site's design.
function cssValue(name) {
  return getComputedStyle(document.body).getPropertyValue(name).trim();
}

Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
Chart.defaults.locale = "en-GB";   // decimal points also in a browser set to another language

// Index series are published as "same period last year = 100".
// To show them as a % change we subtract 100 (103.5 -> +3.5%).
const indexSeries = ["cpi_yoy", "real_wage_yoy", "industrial_production_yoy", "retail_sales_yoy", "gdp_yoy"];

// KPI tiles: series id, label, number of decimals, show a + sign
const kpiTiles = [
  { id: "cpi_yoy", label: "Inflation (CPI), % y/y", decimals: 1, sign: false },
  { id: "nbp_reference_rate", label: "NBP reference rate, %", decimals: 2, sign: false },
  { id: "unemployment_rate", label: "Unemployment rate, %", decimals: 1, sign: false },
  { id: "wage", label: "Average gross wage, PLN", decimals: 0, sign: false },
  { id: "real_wage_yoy", label: "Real wages, % y/y", decimals: 1, sign: true },
  { id: "gdp_yoy", label: "GDP, % y/y (quarter)", decimals: 1, sign: true }
];

// Chart topics: the buttons above the chart. Each line has a fixed colour.
const chartTopics = {
  inflation: [
    { id: "cpi_yoy", label: "Inflation, % y/y", color: cssValue("--prussian") },
    { id: "nbp_reference_rate", label: "NBP reference rate, %", color: cssValue("--grey") }
  ],
  unemployment: [
    { id: "unemployment_rate", label: "Unemployment rate, %", color: cssValue("--prussian") }
  ],
  wages: [
    { id: "real_wage_yoy", label: "Real wage growth, % y/y", color: cssValue("--prussian") }
  ],
  retail: [
    { id: "retail_sales_yoy", label: "Retail sales (real), % y/y", color: cssValue("--prussian") },
    { id: "industrial_production_yoy", label: "Industrial production, % y/y", color: cssValue("--grey") }
  ]
};

let gusData = null;   // the whole file, loaded once
let gusChart = null;  // the Chart.js object


function findSeries(id) {
  for (const series of gusData.series) {
    if (series.id === id) {
      return series;
    }
  }
  return null;
}

// value as it should be shown: index series become a % change
function displayValue(id, value) {
  if (value === null) {
    return null;
  }
  if (indexSeries.includes(id)) {
    return Math.round((value - 100) * 10) / 10;
  }
  return value;
}

// "2026-04" -> "Apr 2026", or "Q2 2026" for quarterly series
function formatPeriod(period, quarterly) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const year = period.slice(0, 4);
  const month = Number(period.slice(5, 7));
  if (quarterly) {
    return "Q" + (Math.floor((month - 1) / 3) + 1) + " " + year;
  }
  return months[month - 1] + " " + year;
}

// Creates <div class="..."> with plain text inside. Text from downloaded files is always
// inserted as text, never as HTML, so it cannot add code to the page.
function textDiv(className, text) {
  const div = document.createElement("div");
  div.className = className;
  div.textContent = text;
  return div;
}


// ---------- KPI tiles ----------

function showKpis() {
  const box = document.getElementById("kpis");
  box.replaceChildren();

  for (const tile of kpiTiles) {
    const series = findSeries(tile.id);
    if (!series) {
      continue;
    }

    // the newest value that is not empty
    let i = series.values.length - 1;
    while (i > 0 && series.values[i] === null) {
      i--;
    }
    const value = displayValue(tile.id, series.values[i]);

    let text = value.toLocaleString("en-GB", {
      minimumFractionDigits: tile.decimals,
      maximumFractionDigits: tile.decimals
    });
    if (tile.sign && value > 0) {
      text = "+" + text;
    }

    const element = document.createElement("div");
    element.className = "kpi";
    element.appendChild(textDiv("code", tile.label));
    element.appendChild(textDiv("rate", text));
    element.appendChild(textDiv("chg", formatPeriod(series.dates[i], tile.id === "gdp_yoy")));
    box.appendChild(element);
  }

  const asOf = document.getElementById("as-of");
  asOf.querySelector("strong").textContent =
    new Date(gusData.bulletin).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  asOf.hidden = false;
}


// ---------- line chart with topic buttons ----------

function drawChart(topic) {
  const lines = chartTopics[topic];

  // all months of the first series are the labels; other series are matched by date
  const labels = findSeries(lines[0].id).dates;

  const datasets = [];
  for (const line of lines) {
    const series = findSeries(line.id);

    const valueByDate = {};
    for (let i = 0; i < series.dates.length; i++) {
      valueByDate[series.dates[i]] = displayValue(line.id, series.values[i]);
    }

    const values = [];
    for (const date of labels) {
      if (date in valueByDate) {
        values.push(valueByDate[date]);
      } else {
        values.push(null);
      }
    }

    datasets.push({
      label: line.label,
      data: values,
      borderColor: line.color,
      backgroundColor: line.color,
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 4,
      spanGaps: true
    });
  }

  if (gusChart) {
    gusChart.destroy();
  }

  gusChart = new Chart(document.getElementById("gus-chart"), {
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
              return formatPeriod(items[0].label, false);
            },
            label: function (item) {
              return " " + item.dataset.label + ":  " + item.raw;
            }
          }
        }
      },
      scales: {
        x: {
          // one label per year, under its January; Chart.js leaves out some when the screen is narrow
          afterBuildTicks: function (axis) {
            axis.ticks = axis.ticks.filter(function (tick) { return labels[tick.value].endsWith("-01"); });
          },
          ticks: {
            color: cssValue("--ink-2"),
            maxRotation: 0,
            autoSkipPadding: 14,
            callback: function (index) {
              return labels[index].slice(0, 4);
            }
          },
          grid: { drawOnChartArea: false, color: cssValue("--rule") }
        },
        y: {
          ticks: { color: cssValue("--ink-2") },
          grid: { color: cssValue("--rule") }
        }
      }
    }
  });
}

function setUpTopicButtons() {
  const buttons = document.querySelectorAll(".range-btns .filter-btn");
  for (const button of buttons) {
    button.addEventListener("click", function () {
      for (const other of buttons) {
        other.setAttribute("aria-pressed", other === button);
      }
      drawChart(button.dataset.topic);
    });
  }
}


// ---------- load the data ----------

fetch(gusDataUrl)
  .then(function (response) {
    if (!response.ok) { throw new Error("HTTP " + response.status); }
    return response.json();
  })
  .then(function (data) {
    gusData = data;
    showKpis();
    return document.fonts.ready;   // the labels on the chart use the font of the page
  })
  .then(function () {
    drawChart("inflation");
    setUpTopicButtons();
  })
  .catch(function () {
    document.getElementById("kpis").replaceChildren(textDiv("dim", "Live data is not available right now."));
    document.querySelector(".chart-box").hidden = true;
    document.querySelector(".range-btns").hidden = true;
    document.getElementById("chart-status").textContent = "The chart could not load the data right now. Please try again later.";
  });
