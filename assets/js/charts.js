// Helpers for the home-page charts: plain SVG, no library. All numbers come from DATA (data.js, live-data.js).

const SVG_NS = "http://www.w3.org/2000/svg";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Text is always inserted as text, never as HTML
function el(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgNode(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const name in attrs) node.setAttribute(name, attrs[name]);
  if (text !== undefined) node.textContent = text;
  return node;
}

function fmt(value, digits) {
  return value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// "2009-02" -> "Feb 2009"
function formatMonth(month) {
  return MONTHS[Number(month.slice(5, 7)) - 1] + " " + month.slice(0, 4);
}

// "2026-12-22" -> "22 December 2026"
function formatDay(date) {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// "2009-02" -> 2009.125 (the middle of the month on an axis of years)
function monthToYear(month) {
  return Number(month.slice(0, 4)) + (Number(month.slice(5, 7)) - 0.5) / 12;
}

// ---------- drawing ----------

function linearScale(d0, d1, r0, r1) {
  return function (v) { return r0 + (v - d0) / (d1 - d0) * (r1 - r0); };
}

// Path through the points; a missing value (null) breaks the line
function linePath(xs, ys, sx, sy) {
  let d = "";
  let pen = false;
  for (let i = 0; i < xs.length; i++) {
    if (ys[i] === null) { pen = false; continue; }
    d += (pen ? "L" : "M") + sx(xs[i]).toFixed(1) + " " + sy(ys[i]).toFixed(1);
    pen = true;
  }
  return d;
}

function minMax(values) {
  let lo = Infinity, hi = -Infinity;
  for (const v of values) {
    if (v === null) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

// Every drawing function is kept, so all charts can be drawn again when fresh data arrives
const REDRAWS = [];

// Draws a chart now, whenever its box changes size, and after new data arrives
function keepDrawn(target, draw) {
  REDRAWS.push(draw);
  new ResizeObserver(draw).observe(target);
}

function redrawAll() {
  for (const draw of REDRAWS) draw();
}

// ---------- the small chart of each project ----------
// ends: the two values printed under the chart; zero: the axis starts at zero

const PROJECT_CHARTS = {
  nbp: function () {
    const { months, values } = DATA.nbp.monthly.EUR;
    const last = months.length - 1;
    return {
      kind: "line", x: months.map(monthToYear), y: values, zero: false,
      ends: [formatMonth(months[0]) + ": " + fmt(values[0], 2) + " zł", formatMonth(months[last]) + ": " + fmt(values[last], 2) + " zł"]
    };
  },
  gus: function () {
    const { months, values } = DATA.gus.cpi;
    const last = months.length - 1;
    const peak = values.indexOf(minMax(values)[1]);
    return {
      kind: "line", x: months.map(monthToYear), y: values, zero: true,
      ends: ["Peak " + formatMonth(months[peak]) + ": " + fmt(values[peak], 1) + "%", formatMonth(months[last]) + ": " + fmt(values[last], 1) + "%"]
    };
  },
  olist: function () {
    const { months, revenue } = DATA.olist;
    const last = months.length - 1;
    return {
      kind: "bars", y: revenue, gap: 2,
      ends: [formatMonth(months[0]) + ": R$" + fmt(revenue[0] / 1000, 0) + "k", formatMonth(months[last]) + ": R$" + fmt(revenue[last] / 1000, 0) + "k"]
    };
  },
  apartments: function () {
    const { cities, price_per_m2 } = DATA.apartments;
    const last = cities.length - 1;
    return {
      kind: "bars", y: price_per_m2, gap: 3,
      ends: [cities[0] + ": " + fmt(price_per_m2[0], 0) + " zł", cities[last] + ": " + fmt(price_per_m2[last], 0) + " zł"]
    };
  },
  inflation: function () {
    const { years, values } = DATA.world_cpi;
    const last = years.length - 1;
    return {
      kind: "line", x: years, y: values, zero: true,
      ends: [years[0] + ": " + fmt(values[0], 1) + "%", years[last] + ": " + fmt(values[last], 1) + "%"]
    };
  }
};

// Draws one of the charts above in the text colour of the <svg>
function drawMini(svg, chart) {
  const w = svg.clientWidth, h = svg.clientHeight, pad = 2;
  const [lo, hi] = minMax(chart.y);
  svg.setAttribute("viewBox", "0 0 " + w + " " + h);
  svg.textContent = "";

  if (chart.kind === "line") {
    const sx = linearScale(chart.x[0], chart.x[chart.x.length - 1], pad, w - pad);
    const sy = linearScale(chart.zero ? Math.min(0, lo) : lo, hi, h - pad, pad);
    if (chart.zero) svg.appendChild(svgNode("line", { class: "zero", x1: 0, x2: w, y1: sy(0), y2: sy(0) }));
    svg.appendChild(svgNode("path", { d: linePath(chart.x, chart.y, sx, sy) }));
    return;
  }

  const width = (w - chart.gap * (chart.y.length - 1)) / chart.y.length;
  chart.y.forEach(function (value, i) {
    const height = value / hi * (h - pad);
    svg.appendChild(svgNode("rect", { x: i * (width + chart.gap), y: h - height, width: width, height: height }));
  });
}
