// Page views only. Addresses on this site can carry an invite code or a sign-in token, so
// everything after the path is dropped before a view is counted.
window.va =
  window.va ||
  function () {
    (window.vaq = window.vaq || []).push(arguments);
  };
window.va("beforeSend", function (event) {
  return Object.assign({}, event, { url: event.url.split(/[?#]/)[0] });
});

// What a visitor went on to do: which download or store button was pressed, and on which page.
// Nothing about the visitor is added to it.
function count(name) {
  window.va("event", { name: name, data: { page: location.pathname } });
}
document.addEventListener(
  "click",
  function (event) {
    var link = event.target.closest && event.target.closest("a[href]");
    if (!link) return;
    var to = new URL(link.href, location.href);
    if (to.host === location.host && to.pathname === "/download") count("Download for Mac");
    else if (to.host === location.host && to.pathname === "/download/intel")
      count("Download for Intel Mac");
    else if (to.host === "apps.apple.com") count("Open the App Store");
    else if (to.host === "play.google.com" || /\.apk$/.test(to.pathname)) count("Get Android app");
  },
  true,
);
window.majordomeCount = count;
