/* RepRight — theme.js */
(function () {
  'use strict';

  var root = document.documentElement;

  /* ---------- mega menu ---------- */
  document.querySelectorAll('[data-mega-trigger]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    var wrapper = btn.closest('[data-mega-wrap]') || btn.parentElement;

    function open() {
      closeAll();
      panel.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
    }
    function close() {
      panel.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
    }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      panel.classList.contains('is-open') ? close() : open();
    });
    wrapper.addEventListener('mouseenter', open);
    wrapper.addEventListener('mouseleave', close);
    panel.addEventListener('mouseenter', open);
    panel.addEventListener('mouseleave', close);
    btn.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  });

  function closeAll() {
    document.querySelectorAll('.mega.is-open').forEach(function (p) { p.classList.remove('is-open'); });
    document.querySelectorAll('[data-mega-trigger]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); closeDrawer(); closeMobile(); } });

  /* ---------- mobile nav ---------- */
  var mobile = document.querySelector('[data-mobile-nav]');
  function closeMobile() {
    if (!mobile) return;
    mobile.classList.remove('is-open');
    root.style.overflow = '';
  }
  document.querySelectorAll('[data-mobile-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!mobile) return;
      mobile.classList.add('is-open');
      root.style.overflow = 'hidden';
    });
  });
  document.querySelectorAll('[data-mobile-close]').forEach(function (b) {
    b.addEventListener('click', closeMobile);
  });

  /* ---------- carousels ---------- */
  document.querySelectorAll('[data-rail-root]').forEach(function (rootEl) {
    var rail = rootEl.querySelector('[data-rail]');
    if (!rail) return;
    var prev = rootEl.querySelector('[data-rail-prev]');
    var next = rootEl.querySelector('[data-rail-next]');
    var dots = rootEl.querySelector('[data-rail-dots]');

    function step() {
      var first = rail.firstElementChild;
      if (!first) return rail.clientWidth;
      var gap = parseFloat(getComputedStyle(rail).columnGap || 0) || 0;
      return first.getBoundingClientRect().width + gap;
    }
    function pages() {
      return Math.max(1, Math.ceil(rail.scrollWidth / Math.max(1, rail.clientWidth)));
    }
    function build() {
      if (!dots) return;
      dots.innerHTML = '';
      var n = pages();
      if (n < 2) return;
      for (var i = 0; i < n; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        (function (idx) {
          b.addEventListener('click', function () {
            rail.scrollTo({ left: idx * rail.clientWidth, behavior: 'smooth' });
          });
        })(i);
        dots.appendChild(b);
      }
      sync();
    }
    function sync() {
      var max = rail.scrollWidth - rail.clientWidth - 2;
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
      if (dots && dots.children.length) {
        var idx = Math.round(rail.scrollLeft / Math.max(1, rail.clientWidth));
        Array.prototype.forEach.call(dots.children, function (d, i) {
          d.setAttribute('aria-current', i === idx ? 'true' : 'false');
        });
      }
    }
    if (prev) prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: 'smooth' }); });
    rail.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', build);
    build();
  });

  /* ---------- cart drawer ---------- */
  var drawer = document.querySelector('[data-cart-drawer]');
  var overlay = document.querySelector('[data-overlay]');

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('is-open');
    if (overlay) overlay.classList.add('is-open');
    root.style.overflow = 'hidden';
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    if (overlay) overlay.classList.remove('is-open');
    root.style.overflow = '';
  }
  document.querySelectorAll('[data-cart-open]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); refreshCart().then(openDrawer); });
  });
  document.querySelectorAll('[data-cart-close]').forEach(function (b) { b.addEventListener('click', closeDrawer); });
  if (overlay) overlay.addEventListener('click', function () { closeDrawer(); });

  function refreshCart() {
    return fetch(window.Shopify && window.Shopify.routes ? window.Shopify.routes.root + '?section_id=cart-drawer' : '/?section_id=cart-drawer')
      .then(function (r) { return r.text(); })
      .then(function (html) {
        var parsed = new DOMParser().parseFromString(html, 'text/html');
        var fresh = parsed.querySelector('[data-cart-drawer-contents]');
        var current = document.querySelector('[data-cart-drawer-contents]');
        if (fresh && current) current.innerHTML = fresh.innerHTML;
        bindLines();
        return updateCount();
      })
      .catch(function () {});
  }

  function updateCount() {
    return fetch('/cart.js')
      .then(function (r) { return r.json(); })
      .then(function (cart) {
        document.querySelectorAll('[data-cart-count]').forEach(function (el) {
          el.textContent = cart.item_count;
          el.hidden = cart.item_count === 0;
        });
      })
      .catch(function () {});
  }

  function bindLines() {
    document.querySelectorAll('[data-line-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-line-remove');
        fetch('/cart/change.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: key, quantity: 0 })
        }).then(refreshCart);
      });
    });
  }
  bindLines();

  /* ---------- add to cart ---------- */
  document.querySelectorAll('[data-product-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('[type=submit]');
      /* The button holds child spans (label + running line total), so stash the
         markup rather than the text — restoring textContent would flatten them. */
      var restore = null;
      if (btn) {
        btn.setAttribute('aria-disabled', 'true');
        restore = btn.innerHTML;
        btn.textContent = 'Adding…';
      }
      fetch('/cart/add.js', { method: 'POST', body: new FormData(form) })
        .then(function (r) { return r.json(); })
        .then(function () { return refreshCart(); })
        .then(function () {
          openDrawer();
          document.querySelectorAll('[data-cart-count]').forEach(function (c) {
            c.classList.remove('is-bump');
            void c.offsetWidth;
            c.classList.add('is-bump');
          });
        })
        .catch(function () { form.submit(); })
        .finally(function () {
          if (btn) {
            btn.removeAttribute('aria-disabled');
            if (restore !== null) btn.innerHTML = restore;
          }
        });
    });
  });

  /* ---------- variant picker ---------- */
  document.querySelectorAll('[data-variants]').forEach(function (picker) {
    var data = [];
    try { data = JSON.parse(picker.querySelector('[data-variant-json]').textContent); } catch (err) { return; }
    var idInput = picker.querySelector('[data-variant-id]');
    var priceEl = picker.querySelector('[data-variant-price]');
    var submit = picker.querySelector('[type=submit]');
    /* Labels come from the section so the wording stays editable in the theme editor. */
    var addText = (submit && submit.getAttribute('data-add-text')) || 'Add to cart';
    var soldText = (submit && submit.getAttribute('data-sold-text')) || 'Sold out';

    function selected() {
      return Array.prototype.map.call(picker.querySelectorAll('[data-opt-group]'), function (g) {
        var on = g.querySelector('[aria-pressed=true]');
        return on ? on.getAttribute('data-value') : null;
      });
    }
    function apply() {
      var sel = selected();
      var match = data.find(function (v) {
        return v.options.every(function (o, i) { return sel[i] == null || o === sel[i]; });
      });
      if (!match) return;
      if (idInput) idInput.value = match.id;
      if (priceEl) priceEl.innerHTML = match.price_html;
      if (submit) {
        submit.disabled = !match.available;
        var label = submit.querySelector('[data-add-label]');
        if (label) { label.textContent = match.available ? addText : soldText; }
        else { submit.textContent = match.available ? addText : soldText; }
      }
      picker.querySelectorAll('[data-variant-price]').forEach(function (el) { el.innerHTML = match.price_html; });
      markUnavailable(sel);
      lineTotal(match);
      pairNote(match);
    }

    /* Multiply a formatted money string in place, so the shop's own currency
       format and decimal separator survive. */
    function times(priceHtml, factor) {
      return priceHtml.replace(/[\d.,]+/, function (n) {
        var dec = n.indexOf(',') > n.indexOf('.') ? ',' : '.';
        var plain = parseFloat(n.replace(dec === ',' ? /\./g : /,/g, '').replace(',', '.'));
        var total = (plain * factor).toFixed(2);
        return dec === ',' ? total.replace('.', ',') : total;
      });
    }

    function pairNote(match) {
      var el = picker.querySelector('[data-pair-note]');
      if (!el || !match) return;
      var tpl = el.getAttribute('data-pair-template') || '{{price}} per pair';
      el.textContent = tpl.replace('{{price}}', times(match.price_html, 2));
    }

    function markUnavailable(sel) {
      picker.querySelectorAll('[data-opt-group]').forEach(function (group) {
        var idx = parseInt(group.getAttribute('data-opt-index'), 10);
        group.querySelectorAll('button').forEach(function (btn) {
          var probe = sel.slice();
          probe[idx] = btn.getAttribute('data-value');
          var ok = data.some(function (variant) {
            return variant.available && variant.options.every(function (o, i) {
              return probe[i] == null || o === probe[i];
            });
          });
          if (ok) { btn.removeAttribute('data-unavailable'); }
          else { btn.setAttribute('data-unavailable', ''); }
        });
      });
    }

    function lineTotal(match) {
      var out = picker.querySelector('[data-line-total]');
      var qtyInput = picker.querySelector('[data-qty-input]');
      if (!out || !qtyInput || !match) return;
      var qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);
      if (qty < 2 || !match.available) { out.hidden = true; out.textContent = ''; return; }
      out.textContent = times(match.price_html, qty);
      out.hidden = false;
    }

    var qtyField = picker.querySelector('[data-qty-input]');
    if (qtyField) {
      ['input', 'change'].forEach(function (evt) { qtyField.addEventListener(evt, apply); });
      picker.querySelectorAll('[data-qty-step]').forEach(function (b) {
        b.addEventListener('click', function () { setTimeout(apply, 0); });
      });
    }
    picker.querySelectorAll('[data-opt-group] button').forEach(function (b) {
      b.addEventListener('click', function () {
        b.closest('[data-opt-group]').querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        apply();
      });
    });

    apply();
  });

  /* ---------- sticky add to cart ---------- */
  (function () {
    var bar = document.querySelector('[data-pdp-bar]');
    var form = document.querySelector('[data-product-form]');
    if (!bar || !form) return;
    var anchor = form.querySelector('[type=submit]');
    if (!anchor) return;

    bar.hidden = false;
    bar.querySelector('[data-pdp-bar-add]').addEventListener('click', function () {
      anchor.click();
    });

    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        bar.classList.toggle('is-in', !entry.isIntersecting && entry.boundingClientRect.top < 0);
      });
    }, { rootMargin: '0px 0px -80% 0px' }).observe(anchor);
  })();

  /* ---------- gallery ---------- */
  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var main = g.querySelector('[data-gallery-main] img');
    g.querySelectorAll('[data-gallery-thumb]').forEach(function (t) {
      t.addEventListener('click', function () {
        g.querySelectorAll('[data-gallery-thumb]').forEach(function (o) { o.setAttribute('aria-current', 'false'); });
        t.setAttribute('aria-current', 'true');
        if (main) {
          main.src = t.getAttribute('data-full');
          main.srcset = '';
          main.alt = t.getAttribute('data-alt') || '';
        }
      });
    });
  });

  /* ---------- quantity ---------- */
  document.querySelectorAll('[data-qty]').forEach(function (q) {
    var input = q.querySelector('input');
    q.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = parseInt(b.getAttribute('data-qty-step'), 10) || 0;
        var v = Math.max(1, (parseInt(input.value, 10) || 1) + d);
        input.value = v;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  });

  /* ---------- header condense ---------- */
  var header = document.querySelector('[data-header]');
  if (header) {
    var condense = function () {
      header.classList.toggle('is-condensed', window.scrollY > 40);
    };
    condense();
    window.addEventListener('scroll', condense, { passive: true });
  }

  /* ---------- reveal ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal, [data-reveal-group], .center-head, .proof__marks').forEach(function (el) {
      if (el.hasAttribute('data-reveal-group') || el.classList.contains('proof__marks')) {
        Array.prototype.forEach.call(el.children, function (child, i) {
          child.style.transitionDelay = Math.min(i * 70, 420) + 'ms';
        });
      }
      io.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal, [data-reveal-group], .center-head, .proof__marks').forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  /* ---------- quote builder ---------- */
  (function () {
    var KEY = 'rr:quote';
    var lines = [];
    try { lines = JSON.parse(localStorage.getItem(KEY)) || []; } catch (err) { lines = []; }

    function save() {
      try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch (err) {}
      render();
    }
    function put(line) {
      var found = lines.filter(function (l) { return l.id === line.id; })[0];
      if (found) { found.qty = found.qty + line.qty; } else { lines.push(line); }
      save();
    }
    function drop(id) {
      lines = lines.filter(function (l) { return l.id !== id; });
      save();
    }
    function payload() {
      if (!lines.length) return '';
      var out = lines.map(function (l) {
        return '- ' + l.qty + ' x ' + l.title
             + (l.variant && l.variant.indexOf('Default') === -1 ? ' (' + l.variant + ')' : '')
             + (l.sku ? ' [SKU ' + l.sku + ']' : '')
             + (l.price ? ' @ ' + l.price + ' list' : '');
      });
      var units = lines.reduce(function (n, l) { return n + l.qty; }, 0);
      return 'Quote request\n\n' + out.join('\n') + '\n\nLines: ' + lines.length + '  Units: ' + units;
    }
    function render() {
      var units = lines.reduce(function (n, l) { return n + l.qty; }, 0);

      document.querySelectorAll('[data-quote-count]').forEach(function (el) { el.textContent = units; });
      document.querySelectorAll('[data-quote-link]').forEach(function (el) { el.hidden = units === 0; });
      document.querySelectorAll('[data-quote-clear]').forEach(function (el) { el.hidden = lines.length === 0; });
      document.querySelectorAll('[data-quote-payload]').forEach(function (el) { el.value = payload(); });

      document.querySelectorAll('[data-quote-list]').forEach(function (host) {
        if (!lines.length) {
          host.innerHTML = '<p class="quote-empty">Nothing added yet. Set a quantity above and press add.</p>';
          return;
        }
        var rows = lines.map(function (l) {
          var label = l.title + (l.variant && l.variant.indexOf('Default') === -1 ? ' — ' + l.variant : '');
          return '<li class="quote-line">'
               + '<a href="' + l.url + '">' + label + '</a>'
               + '<span class="quote-line__qty">' + l.qty + '</span>'
               + '<button type="button" class="icon-btn" data-quote-remove="' + l.id + '" aria-label="Remove ' + label.replace(/"/g, '') + '">&times;</button>'
               + '</li>';
        });
        host.innerHTML = '<ul class="quote-lines">' + rows.join('') + '</ul>'
                       + '<p class="quote-total">' + lines.length + ' line' + (lines.length === 1 ? '' : 's')
                       + '<span>' + units + ' unit' + (units === 1 ? '' : 's') + '</span></p>';
      });
    }

    document.addEventListener('click', function (e) {
      var add = e.target.closest('[data-quote-add]');
      if (add) {
        var row = add.closest('[data-quote-row]');
        if (!row) return;
        var input = row.querySelector('[data-quote-qty]');
        var qty = Math.max(0, parseInt(input && input.value, 10) || 0);
        if (!qty) { if (input) input.focus(); return; }
        put({
          id: row.getAttribute('data-id'),
          title: row.getAttribute('data-title'),
          variant: row.getAttribute('data-variant') || '',
          sku: row.getAttribute('data-sku') || '',
          url: row.getAttribute('data-url') || '',
          price: row.getAttribute('data-price') || '',
          qty: qty
        });
        add.textContent = 'Added';
        setTimeout(function () { add.textContent = add.closest('.quote-add') ? 'Add to quote' : 'Add'; }, 1400);
        return;
      }
      var rm = e.target.closest('[data-quote-remove]');
      if (rm) { drop(rm.getAttribute('data-quote-remove')); return; }
      if (e.target.closest('[data-quote-clear]')) { lines = []; save(); }
    });

    document.querySelectorAll('[data-quote-form]').forEach(function (f) {
      f.addEventListener('submit', function () {
        var el = f.querySelector('[data-quote-payload]');
        if (el) el.value = payload();
      });
    });

    render();
  })();

})();
