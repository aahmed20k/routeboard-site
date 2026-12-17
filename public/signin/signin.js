/* Sends a person to their company's own address, NAME.routeboardapp.com.
   There is no list of customers here, on purpose: anyone can read this file.
   Instead we check that the address answers before sending anyone to it. */
(function () {
  var ROOT = '.routeboardapp.com';
  var RESERVED = ['www', 'mail', 'app'];
  var form = document.getElementById('door'), box = document.getElementById('co'),
      err = document.getElementById('err'), btn = form.querySelector('button');
  try { box.value = localStorage.getItem('company') || ''; } catch (e) {}
  box.select(); // so typing replaces a remembered name

  // "Acme Supply", "acme-supply.routeboardapp.com" and "ACMESUPPLY" all work.
  function clean(v) {
    v = v.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (v.slice(-ROOT.length) === ROOT) v = v.slice(0, -ROOT.length);
    return v.replace(/[^a-z0-9]/g, '');
  }
  function fail(text) {
    err.textContent = text; btn.disabled = false; btn.textContent = 'Continue'; box.focus(); box.select();
  }
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    err.textContent = '';
    var name = clean(box.value);
    if (!name) return fail('Type your company name to continue.');
    if (name.length > 63 || RESERVED.indexOf(name) >= 0) return fail("We can't find that company. Check the spelling.");
    btn.disabled = true; btn.textContent = 'Checking';
    var url = 'https://' + name + ROOT;
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 20000);
    fetch(url + '/healthz', { mode:'no-cors', cache:'no-store', credentials:'omit', signal:stop.signal })
      .then(function () {
        try { localStorage.setItem('company', name); } catch (e) {}
        location.assign(url);
      })
      .catch(function () {
        fail(navigator.onLine === false ? 'You are offline. Connect and try again.'
                                        : "We can't find that company. Check the spelling.");
      })
      .then(function () { clearTimeout(t); });
  });
  addEventListener('pageshow', function () { btn.disabled = false; btn.textContent = 'Continue'; });
})();
