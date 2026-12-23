// Another website could show this page inside its own frame and pretend that the page is its own,
// or put something invisible on top of it to catch clicks ("clickjacking").
// The usual protection is an HTTP header, but GitHub Pages cannot send it, so this script does the job:
// inside a foreign frame the whole page is replaced with one link to the real address.

if (window.top !== window.self) {
  const link = document.createElement("a");
  link.href = window.location.href;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Open this page on " + window.location.hostname;
  document.body.replaceChildren(link);
}
