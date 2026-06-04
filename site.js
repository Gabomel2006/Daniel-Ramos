// Shared site behaviors. Header is persistent; main content is swapped
// client-side on navigation so tab switches are instant (no full reload,
// no font re-flash, no re-parse of CSS).
(function () {

  /* =====================================================================
     PERSISTENT HEADER BEHAVIORS — set up once, survive page swaps.
     ===================================================================== */
  (function setupHeader() {
    var nav = document.querySelector('.nav');

    // Sticky nav gets a shadow once you scroll past the top.
    if (nav) {
      var onScroll = function () {
        nav.classList.toggle('scrolled', window.scrollY > 8);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Mobile menu toggle.
    var toggle = document.querySelector('.nav-toggle');
    var links = document.querySelector('.navlinks');
    if (toggle && links) {
      toggle.addEventListener('click', function () {
        links.classList.toggle('open');
      });
    }
  })();

  /* =====================================================================
     PER-PAGE CONTENT BEHAVIORS — re-run on first load AND after every swap,
     because they bind to elements inside <main> which gets replaced.
     ===================================================================== */
  function initPage() {

    // Contact form — client-side validation + friendly success state.
    var form = document.querySelector('#contact-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = true;
        form.querySelectorAll('[required]').forEach(function (f) {
          var bad = !f.value.trim() || (f.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value));
          f.closest('.field').classList.toggle('invalid', bad);
          if (bad) ok = false;
        });
        if (!ok) return;
        var card = document.querySelector('#contact-card');
        var done = document.querySelector('#contact-success');
        if (card && done) {
          var name = (form.querySelector('[name="name"]') || {}).value || '';
          var span = done.querySelector('[data-name]');
          if (span) span.textContent = name.trim().split(' ')[0] || 'there';
          card.style.display = 'none';
          done.style.display = 'block';
        }
      });
      form.querySelectorAll('[required]').forEach(function (f) {
        f.addEventListener('input', function () {
          f.closest('.field').classList.remove('invalid');
        });
      });
    }

    // Office Hours — "ask a question" mini form (inline thank-you).
    var ask = document.querySelector('#ask-form');
    if (ask) {
      ask.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = ask.querySelector('input');
        if (!input.value.trim()) { input.focus(); return; }
        input.style.display = 'none';
        ask.querySelector('button[type="submit"]').style.display = 'none';
        var sent = document.querySelector('#ask-sent');
        if (sent) sent.classList.add('show');
      });
    }

    // Get Help — live FAQ search + "not found → book" gate.
    var faqInput = document.querySelector('#faq-input');
    var faqList = document.querySelector('#faq-list');
    if (faqInput && faqList) {
      var items = [].slice.call(faqList.querySelectorAll('.faq-item'));
      var count = document.querySelector('#faq-count');
      var empty = document.querySelector('#faq-empty');
      var emptyQ = document.querySelector('#faq-empty-q');

      var runSearch = function () {
        var q = faqInput.value.trim().toLowerCase();
        var terms = q.split(/\s+/).filter(Boolean);
        var shown = 0;
        items.forEach(function (it) {
          var hay = (it.dataset.q + ' ' + it.textContent).toLowerCase();
          // an item matches if every typed word appears somewhere in its haystack
          var hit = terms.length === 0 || terms.every(function (t) { return hay.indexOf(t) !== -1; });
          it.style.display = hit ? '' : 'none';
          if (hit) shown++;
        });
        if (count) {
          count.textContent = q === ''
            ? items.length + ' answers'
            : shown + (shown === 1 ? ' match' : ' matches');
        }
        if (empty) {
          var none = q !== '' && shown === 0;
          empty.classList.toggle('show', none);
          if (none && emptyQ) emptyQ.textContent = '“' + faqInput.value.trim() + '”';
        }
      };
      faqInput.addEventListener('input', runSearch);

      // "Try:" suggestion pills prefill the search.
      [].slice.call(document.querySelectorAll('.qpill')).forEach(function (pill) {
        pill.addEventListener('click', function () {
          faqInput.value = pill.textContent;
          faqInput.focus();
          runSearch();
        });
      });
    }

    // Office Hours — archive topic filter.
    var filters = document.querySelector('#filters');
    var grid = document.querySelector('#ep-grid');
    if (filters && grid) {
      filters.addEventListener('click', function (e) {
        var btn = e.target.closest('.filter');
        if (!btn) return;
        filters.querySelectorAll('.filter').forEach(function (f) { f.classList.remove('active'); });
        btn.classList.add('active');
        var want = btn.dataset.filter;
        grid.querySelectorAll('.episode').forEach(function (ep) {
          ep.style.display = (want === 'all' || ep.dataset.topic === want) ? '' : 'none';
        });
      });
    }
  }

  /* =====================================================================
     CLIENT-SIDE NAVIGATION — fetch + swap <main> and page-specific
     <style> so moving between tabs is instant. Falls back to a normal
     full navigation if anything goes wrong.
     ===================================================================== */
  (function setupNav() {
    if (!window.fetch || !window.history || !window.DOMParser) return;

    // Tag the page-specific inline <style> block(s) in <head> so we can
    // replace them on each swap. (styles.css is a <link>, not a <style>.)
    [].forEach.call(document.querySelectorAll('head > style:not(#__om-edit-overrides)'), function (s) {
      s.setAttribute('data-page-style', '');
    });

    var navLinks = document.querySelector('.navlinks');
    var mobileLinks = navLinks;

    // Which file is "this" page (strip query/hash, default to index.html).
    function fileOf(href) {
      try {
        var u = new URL(href, location.href);
        if (u.origin !== location.origin) return null;       // external
        var path = u.pathname.split('/').pop() || 'index.html';
        if (!/\.html?$/.test(path)) return null;             // not a page
        return { file: path, hash: u.hash, url: u.pathname + u.hash };
      } catch (e) { return null; }
    }

    // Update which nav tab is highlighted.
    function setActive(file) {
      if (!navLinks) return;
      navLinks.querySelectorAll('a').forEach(function (a) {
        var f = fileOf(a.getAttribute('href'));
        a.classList.toggle('active', !!f && f.file === file);
      });
    }

    // Scroll to a hash target (accounting for sticky header) or to top.
    function goToHash(hash) {
      if (hash) {
        var el = document.querySelector(hash);
        if (el) {
          var navH = (document.querySelector('.nav') || {}).offsetHeight || 0;
          var y = el.getBoundingClientRect().top + window.scrollY - navH - 12;
          window.scrollTo({ top: y, behavior: 'auto' });
          return;
        }
      }
      window.scrollTo(0, 0);
    }

    var current = (fileOf(location.href) || {}).file || 'index.html';
    var loadToken = 0;

    // In-memory cache: file -> Promise<Document>. Once a page has been
    // fetched + parsed, switching to it is synchronous (no network, no
    // re-parse), so the tab swap is instant with no dim flash.
    var docCache = {};
    function fetchDoc(file) {
      if (docCache[file]) return docCache[file];
      var p = fetch(file).then(function (r) {
        if (!r.ok) throw new Error('bad status ' + r.status);
        return r.text();
      }).then(function (html) {
        return new DOMParser().parseFromString(html, 'text/html');
      }).catch(function (err) {
        delete docCache[file]; // allow a retry on the next attempt
        throw err;
      });
      docCache[file] = p;
      return p;
    }

    // Warm the cache for every sibling tab right away, and again whenever a
    // link is hovered/touched — so by the time it's clicked it's ready.
    function warm(file) { if (file && file !== current) fetchDoc(file); }
    function warmAll() {
      if (!navLinks) return;
      navLinks.querySelectorAll('a').forEach(function (a) {
        var t = fileOf(a.getAttribute('href'));
        if (t) warm(t.file);
      });
    }
    warmAll();
    ['pointerenter', 'touchstart'].forEach(function (evt) {
      document.addEventListener(evt, function (e) {
        var a = e.target.closest && e.target.closest('a');
        if (!a) return;
        var t = fileOf(a.getAttribute('href'));
        if (t) warm(t.file);
      }, { capture: true, passive: true });
    });

    function swap(target, push) {
      var token = ++loadToken;
      var main = document.querySelector('main');

      // Only dim if the page isn't ready almost immediately — cached swaps
      // resolve in a microtask and never flash.
      var dimTimer = setTimeout(function () {
        if (token === loadToken && main) main.style.opacity = '0.55';
      }, 120);

      fetchDoc(target.file).then(function (doc) {
        clearTimeout(dimTimer);
        if (token !== loadToken) return; // a newer click superseded this one
        var newMain = doc.querySelector('main');
        if (!newMain) throw new Error('no <main> in ' + target.url);

        // Swap page-specific <style> blocks.
        document.querySelectorAll('head > style[data-page-style]').forEach(function (s) { s.remove(); });
        doc.querySelectorAll('head > style:not(#__om-edit-overrides)').forEach(function (s) {
          var clone = document.importNode(s, true);
          clone.setAttribute('data-page-style', '');
          document.head.appendChild(clone);
        });

        // Swap main content.
        var cur = document.querySelector('main');
        cur.parentNode.replaceChild(document.importNode(newMain, true), cur);

        document.title = doc.title || document.title;
        current = target.file;
        setActive(target.file);
        if (navLinks) navLinks.classList.remove('open'); // close mobile menu

        if (push) history.pushState({ ramos: true }, '', target.url);

        initPage();           // rebind forms / search / filters
        goToHash(target.hash);
        var m = document.querySelector('main');
        if (m) m.style.opacity = '';
      }).catch(function () {
        // Anything unexpected — just do a normal navigation.
        location.href = target.url;
      });
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;

      var target = fileOf(a.getAttribute('href'));
      if (!target) return; // external / non-page / "#" → let the browser handle it

      e.preventDefault();

      // Same page: just scroll (and update hash) — no fetch needed.
      if (target.file === current) {
        if (target.hash) history.pushState({ ramos: true }, '', target.url);
        goToHash(target.hash);
        if (navLinks) navLinks.classList.remove('open');
        return;
      }
      swap(target, true);
    });

    // Back / forward buttons.
    window.addEventListener('popstate', function () {
      var target = fileOf(location.href);
      if (!target) return;
      if (target.file === current) { goToHash(target.hash); return; }
      swap(target, false);
    });
  })();

  // First load.
  initPage();
})();
