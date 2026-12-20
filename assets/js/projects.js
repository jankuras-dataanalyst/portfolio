// List of projects shown on the home page.
// To add a new project: copy one block, change the text and the link.
// status: "live" (updates automatically), "done" (finished case study), "wip" (in progress)

const projects = [
  {
    title: "NBP Exchange Rates Pipeline",
    industry: "Finance",
    description:
      "Automated ETL that downloads every NBP exchange rate and gold price since 2002, " +
      "checks data quality, models it in SQL and refreshes a live Power BI dashboard every working day.",
    tools: ["Python", "SQL", "DuckDB", "GitHub Actions", "Power BI"],
    status: "live",
    link: "projects/nbp-fx-pipeline.html"
  },
  {
    title: "Global Inflation Monitor",
    industry: "Economics",
    description:
      "Engineering thesis: a cloud pipeline collecting six World Bank inflation indicators " +
      "for countries worldwide, with an interactive Power BI report (YoY measures, slicers, KPIs).",
    tools: ["Power BI", "DAX", "Power Query", "Python", "Azure"],
    status: "done",
    link: "projects/global-inflation.html"
  },
  {
    title: "Polish Economy in Numbers (GUS)",
    industry: "Public sector",
    description:
      "Monthly time series from the GUS Statistical Bulletin: wages, prices, employment " +
      "and industry, cleaned from Excel and modelled in SQL.",
    tools: ["Excel", "Python", "SQL", "Power BI"],
    status: "wip",
    link: ""
  },
  {
    title: "Apartment Prices in Poland",
    industry: "Real estate",
    description:
      "Analysis of apartment listings in the largest Polish cities: price per m², " +
      "what drives the price and how cities compare.",
    tools: ["Python", "pandas", "matplotlib"],
    status: "wip",
    link: ""
  },
  {
    title: "E-commerce Sales Analysis (Olist)",
    industry: "Retail",
    description:
      "100k orders from a Brazilian marketplace: sales trends, delivery times, " +
      "customer reviews and seller performance, answered with SQL and Power BI.",
    tools: ["SQL", "Power BI"],
    status: "wip",
    link: ""
  }
];

const statusLabels = {
  live: "Live data",
  done: "Case study",
  wip: "In progress"
};

function createProjectCard(project) {
  // A finished project is a link, a project in progress is a plain box
  let card;
  if (project.link) {
    card = document.createElement("a");
    card.href = project.link;
  } else {
    card = document.createElement("div");
    card.classList.add("wip");
  }
  card.classList.add("project-card");

  let toolsHtml = "";
  for (const tool of project.tools) {
    toolsHtml += '<span class="chip">' + tool + "</span>";
  }

  let moreText = "Coming soon";
  if (project.link) {
    moreText = "View project →";
  }

  card.innerHTML =
    '<div class="top">' +
    '  <span class="industry">' + project.industry + "</span>" +
    '  <span class="status status-' + project.status + '">' + statusLabels[project.status] + "</span>" +
    "</div>" +
    "<h3>" + project.title + "</h3>" +
    "<p>" + project.description + "</p>" +
    '<div class="chips">' + toolsHtml + "</div>" +
    '<span class="more">' + moreText + "</span>";

  return card;
}

function showProjects() {
  const grid = document.getElementById("project-grid");
  for (const project of projects) {
    grid.appendChild(createProjectCard(project));
  }
}

showProjects();
