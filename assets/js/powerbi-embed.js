// Power BI reports are loaded only after a click.
// Until then the page does not connect to Microsoft at all, so a visitor decides
// whether to load content (and possible cookies) from Power BI. It also makes the page faster.
//
// HTML used on the project pages:
// <div class="embed" data-src="https://app.powerbi.com/view?r=..." data-title="Report name">
//   <div class="embed-consent"> ... <button class="btn btn-primary">Load the interactive report</button> ... </div>
// </div>

function loadReport(box) {
  const iframe = document.createElement("iframe");
  iframe.title = box.dataset.title;
  iframe.src = box.dataset.src;
  iframe.allowFullscreen = true;
  box.replaceChildren(iframe);
  iframe.focus();   // the button is gone, so the keyboard continues inside the report
}

const reportBoxes = document.querySelectorAll(".embed[data-src]");
for (const box of reportBoxes) {
  // only links to the Power BI "publish to web" viewer are accepted
  if (!box.dataset.src.startsWith("https://app.powerbi.com/view?")) {
    continue;
  }
  const button = box.querySelector("button");
  button.addEventListener("click", function () {
    loadReport(box);
  });
}
