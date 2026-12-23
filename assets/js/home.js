// Home page: draws Figure 1 (the złoty since 2002) and the small chart of every project.
{
  const svg = document.getElementById("fx-chart");
  const tip = document.getElementById("fx-tip");
  const COLORS = { EUR: "var(--prussian)", CHF: "var(--carmine)", USD: "var(--grey)" };
  const CODES = ["EUR", "CHF", "USD"];
  const FIRST_YEAR = 2002;
  // set again on every draw, so fresh data and a new window size are used everywhere
  let monthly, months, years, margin, sx, sy, cross;

  // The moments worth pointing at, computed from the data
  function findMoments() {
    function valueOf(code, month) { return monthly[code].values[months.indexOf(month)]; }
    function highest(code, from, to) {
      let best = from;
      for (const month of months) {
        if (month >= from && month <= to && valueOf(code, month) > valueOf(code, best)) best = month;
      }
      return { month: best, value: valueOf(code, best) };
    }
    const low = { month: "2008-07", value: valueOf("EUR", "2008-07") };
    const crisis = highest("EUR", "2008-08", "2009-12");
    const franc = { month: "2015-01", value: valueOf("CHF", "2015-01") };
    const dollar = highest("USD", "2022-01", "2022-12");
    return {
      low: low,
      crisis: crisis,
      crisisRise: Math.round((crisis.value / low.value - 1) * 100),
      franc: franc,
      francRise: Math.round((franc.value / valueOf("CHF", "2014-12") - 1) * 100),
      dollar: dollar
    };
  }

  function drawPoint(parent, moment) {
    parent.appendChild(svgNode("circle", { cx: sx(monthToYear(moment.month)), cy: sy(moment.value), r: 4 }));
  }

  // A note: a circle on the point, a leader line and a text that stays inside the chart
  function drawNote(moment, textYear, textY, lines) {
    const note = svgNode("g", { class: "note" });
    const x = sx(textYear), y = sy(textY);
    const pointY = sy(moment.value);
    note.appendChild(svgNode("line", { x1: sx(monthToYear(moment.month)), y1: pointY, x2: x, y2: y }));
    drawPoint(note, moment);
    const firstLine = y < pointY ? y - 6 - (lines.length - 1) * 17.5 : y + 16;
    const text = svgNode("text", { x: x, y: firstLine });
    lines.forEach(function (line, i) {
      text.appendChild(svgNode("tspan", { x: x, dy: i === 0 ? 0 : "1.3em" }, line));
    });
    note.appendChild(text);
    svg.appendChild(note);
    if (x + text.getBBox().width > svg.clientWidth - 4) text.setAttribute("text-anchor", "end");
  }

  function drawAxes(w, h, top) {
    const grid = svgNode("g", { class: "grid" });
    const axis = svgNode("g", { class: "axis" });
    for (let v = 2; v <= top; v++) {
      grid.appendChild(svgNode("line", { x1: margin.left, x2: w - margin.right, y1: sy(v), y2: sy(v) }));
      axis.appendChild(svgNode("text", { x: margin.left - 8, y: sy(v) + 4, "text-anchor": "end" }, v + 1 > top ? v + " zł" : String(v)));
    }
    const base = h - margin.bottom;
    for (let year = FIRST_YEAR; year <= years[years.length - 1]; year += w < 480 ? 8 : 4) {
      grid.appendChild(svgNode("line", { x1: sx(year), x2: sx(year), y1: base, y2: base + 5 }));
      axis.appendChild(svgNode("text", { x: sx(year), y: h - 8, "text-anchor": "middle" }, String(year)));
    }
    grid.appendChild(svgNode("line", { class: "base", x1: margin.left, x2: w - margin.right, y1: base, y2: base }));
    svg.append(grid, axis);
  }

  // The lines, with the name and the last value at the end of each one
  function drawLines(w) {
    const labels = [];
    for (const code of CODES) {
      const values = monthly[code].values;
      const last = values[values.length - 1];
      svg.appendChild(svgNode("path", { class: "series", d: linePath(years, values, sx, sy), stroke: COLORS[code] }));
      labels.push({ text: code + " " + fmt(last, 2), color: COLORS[code], y: sy(last) });
    }
    labels.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < labels.length; i++) {
      if (i > 0) labels[i].y = Math.max(labels[i].y, labels[i - 1].y + 17);   // labels never overlap
      svg.appendChild(svgNode("text", { class: "end-label", x: w - margin.right + 8, y: labels[i].y + 5, fill: labels[i].color }, labels[i].text));
    }
  }

  // Short notes in a small chart, where the long ones would run into each other
  function drawNotes(short, top) {
    const m = findMoments();
    drawNote(m.crisis, 2006.2, top - 0.08, short
      ? ["2008–09: euro +" + m.crisisRise + "%", "in seven months"]
      : ["Jul 2008 → Feb 2009: the euro gets " + m.crisisRise + "% dearer,", fmt(m.low.value, 2) + " → " + fmt(m.crisis.value, 2) + " zł in seven months"]);
    drawPoint(svg.querySelector(".note"), m.low);
    drawNote(m.franc, 2015.6, 2.55, short
      ? ["Jan 2015: franc +" + m.francRise + "%"]
      : ["Jan 2015: the Swiss franc jumps " + m.francRise + "% in a month", "after Switzerland drops its euro floor"]);
    if (!short) {
      const record = m.dollar.value === minMax(monthly.USD.values)[1];
      drawNote(m.dollar, 2019.2, top - 0.08, [formatMonth(m.dollar.month) + ": the dollar at " + fmt(m.dollar.value, 2) + " zł,", "its highest monthly average " + (record ? "since 2002" : "of 2022")]);
    }
  }

  function drawFigure() {
    monthly = DATA.nbp.monthly;
    months = monthly.EUR.months;
    years = months.map(monthToYear);
    const w = svg.clientWidth, h = svg.clientHeight;
    const [lowest, highest] = minMax(CODES.flatMap(function (code) { return monthly[code].values; }));
    const top = Math.max(5.2, highest + 0.2), bottom = Math.min(1.8, lowest - 0.1);
    margin = { left: 30, right: 74, top: 54, bottom: 30 };
    sx = linearScale(FIRST_YEAR, years[years.length - 1], margin.left, w - margin.right);
    sy = linearScale(bottom, top, h - margin.bottom, margin.top);

    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.textContent = "";
    drawAxes(w, h, top);
    drawLines(w);
    drawNotes(w < 680, top);

    // the vertical line and the dots shown under the pointer
    cross = svgNode("g", { class: "cross" });
    cross.appendChild(svgNode("line", { y1: margin.top - 10, y2: h - margin.bottom }));
    for (const code of CODES) cross.appendChild(svgNode("circle", { r: 4.5, fill: COLORS[code] }));
    svg.appendChild(cross);
    hideValues();

    document.getElementById("fx-asof").textContent = ", last rate " + formatDay(DATA.nbp.as_of);
  }

  // ---------- values under the pointer ----------
  function showValues(event) {
    const x = event.clientX - svg.getBoundingClientRect().left;
    let i = 0;   // the month closest to the pointer
    while (i < months.length - 1 && Math.abs(sx(years[i + 1]) - x) <= Math.abs(sx(years[i]) - x)) i++;
    const lineX = sx(years[i]);

    cross.querySelector("line").setAttribute("x1", lineX);
    cross.querySelector("line").setAttribute("x2", lineX);
    tip.replaceChildren(el("b", formatMonth(months[i])));
    cross.querySelectorAll("circle").forEach(function (dot, n) {
      const value = monthly[CODES[n]].values[i];
      dot.setAttribute("cx", lineX);
      dot.setAttribute("cy", sy(value));
      const row = el("span");
      row.append(el("i", CODES[n]), el("span", fmt(value, 4) + " zł"));
      tip.appendChild(row);
    });
    cross.setAttribute("visibility", "visible");
    tip.hidden = false;
    tip.style.left = (lineX > svg.clientWidth / 2 ? lineX - tip.offsetWidth - 14 : lineX + 14) + "px";
    tip.style.top = (margin.top + 4) + "px";
  }

  function hideValues() {
    cross.setAttribute("visibility", "hidden");
    tip.hidden = true;
  }

  svg.addEventListener("pointermove", showValues);
  svg.addEventListener("pointerdown", showValues);
  svg.addEventListener("pointerleave", function (event) {
    if (event.pointerType === "mouse") hideValues();
  });
  // on a touch screen the values stay until the next tap outside the chart
  document.addEventListener("pointerdown", function (event) {
    if (!svg.contains(event.target)) hideValues();
  });
  keepDrawn(svg, drawFigure);

  // ---------- projects ----------
  for (const mini of document.querySelectorAll(".mini")) {
    const ends = mini.parentElement.querySelectorAll(".ends span");
    keepDrawn(mini, function () {
      const chart = PROJECT_CHARTS[mini.dataset.chart]();
      drawMini(mini, chart);
      ends[0].textContent = chart.ends[0];
      ends[1].textContent = chart.ends[1];
    });
  }

  loadLiveData();
}
