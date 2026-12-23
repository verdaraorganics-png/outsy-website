// Makes moving between the home, privacy and terms pages quick.
//
// 1. Once a page has loaded, it quietly fetches the other pages, so they're ready when you click.
// 2. On the privacy and terms pages, the two buttons at the top swap the text in place instead of
//    loading a whole new page. The address, the page title and the Back button still work.
//
// If anything here fails, the links simply work like normal links.

(function () {
  var ready = {}; // address -> the page's HTML, once it has arrived

  function address(link) { return link.href.split('#')[0]; }

  function get(url) {
    if (!ready[url]) {
      ready[url] = fetch(url).then(function (response) {
        if (!response.ok) throw new Error('status ' + response.status);
        return response.text();
      });
      ready[url].catch(function () { delete ready[url]; });
    }
    return ready[url];
  }

  addEventListener('load', function () {
    document.querySelectorAll('a[href^="privacy.html"], a[href^="terms.html"], a[href="./"]').forEach(function (link) {
      if (address(link) !== location.href.split('#')[0]) get(address(link)).catch(function () {});
    });
  });

  var tabs = document.querySelector('.tabs');
  if (!tabs || !window.DOMParser || !history.pushState) return;
  var shown = location.pathname;
  // Keep a copy of this page too, so switching back is just as quick.
  ready[location.href.split('#')[0]] = Promise.resolve(document.documentElement.outerHTML);

  function show(url) {
    return get(url).then(function (html) {
      var page = new DOMParser().parseFromString(html, 'text/html');
      var text = page.querySelector('.doc');
      if (!text) throw new Error('no text');
      document.querySelector('.doc').replaceWith(document.adoptNode(text));
      document.title = page.title;
      shown = new URL(url).pathname;
      tabs.querySelectorAll('a').forEach(function (link) {
        if (new URL(link.href).pathname === shown) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    });
  }

  tabs.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    // Leave "open in a new tab" clicks alone.
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    var url = address(link);
    if (new URL(url).pathname === shown) return;
    show(url).then(function () {
      history.pushState(null, '', url);
      scrollTo({ top: 0, behavior: 'instant' });
    }).catch(function () { location.href = url; });
  });

  addEventListener('popstate', function () {
    if (location.pathname !== shown) show(location.href.split('#')[0]).catch(function () { location.reload(); });
  });
})();
