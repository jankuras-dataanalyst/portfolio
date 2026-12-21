// Live data on the NBP project page.
// The pipeline (GitHub Actions) saves fresh JSON files to GitHub every working day,
// and this script reads them directly, so the page is always up to date.

const dataUrl = "https://raw.githubusercontent.com/jankuras-dataanalyst/nbp-fx-pipeline/main/data/exports/site/";

const majorCurrencies = ["EUR", "USD", "CHF", "GBP"];

// one fixed colour per currency (it never changes when the range changes)
const currencyColors = {
  EUR: "#338ced",
  USD: "#e76624",
  CHF: "#00a888",
  GBP: "#d28e05"
};

let fxData = null;   // the whole history, loaded once
let fxChart = null;  // the Chart.js object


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

      // a higher rate means a weaker zloty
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

  document.getElementById("as-of").textContent = data.as_of;
}


// ---------- line chart with range buttons ----------

function getStartDate(years) {
  if (years === "all") {
    return "0000-00-00";
  }
  const lastDate = new Date(fxData.dates[fxData.dates.length - 1]);
  lastDate.setFullYear(lastDate.getFullYear() - Number(years));
  return lastDate.toISOString().slice(0, 10);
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
          labels: { color: "#dce8f5", usePointStyle: true, pointStyle: "line", boxWidth: 24 }
        },
        tooltip: {
          backgroundColor: "#111e35",
          borderColor: "rgba(100, 160, 255, 0.25)",
          borderWidth: 1,
          titleColor: "#dce8f5",
          bodyColor: "#dce8f5",
          callbacks: {
            label: function (item) {
              return " " + item.dataset.label + "/PLN  " + Number(item.raw).toFixed(4);
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "#8aa3c2", maxTicksLimit: 8, maxRotation: 0 },
          grid: { display: false }
        },
        y: {
          ticks: { color: "#8aa3c2" },
          grid: { color: "rgba(100, 160, 255, 0.08)" },
          title: { display: true, text: "PLN per 1 unit", color: "#8aa3c2" }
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
        other.classList.remove("active");
      }
      button.classList.add("active");
      drawChart(button.dataset.years);
    });
  }
}


// ---------- load everything ----------

fetch(dataUrl + "latest_rates.json")
  .then(function (response) { return response.json(); })
  .then(showLatestRates)
  .catch(function () {
    document.getElementById("kpis").replaceChildren(textDiv("dim", "Live rates are not available right now."));
  });

fetch(dataUrl + "fx_major_daily.json")
  .then(function (response) { return response.json(); })
  .then(function (data) {
    fxData = data;
    drawChart("5");
    setUpRangeButtons();
  })
  .catch(function () {
    document.getElementById("chart-status").textContent = "The chart could not load the data right now.";
  });
