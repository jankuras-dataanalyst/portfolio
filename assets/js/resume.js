// "Save as PDF" button on the resume page: opens the browser's print window,
// where the visitor can choose "Save as PDF". The print stylesheet makes it a clean light page.
// Nothing is downloaded from the server: the PDF is created in the visitor's own browser.

document.getElementById("print-resume").addEventListener("click", function () {
  window.print();
});
