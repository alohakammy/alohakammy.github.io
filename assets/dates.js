(function () {
  var f = document.getElementById('gdates');
  if (!f) return;
  // Sends sign-ups straight to the Kammy Master Contact List (Google Form).
  var FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScrMVmnTa9hdihMF5fv77cZ110ITWvX0ZIsVZQLFn0sgx0W7g/formResponse';
  var err = document.getElementById('gerr'), btn = document.getElementById('gsend');
  function bad(m) { err.textContent = m; err.hidden = false; }
  f.addEventListener('submit', function (e) {
    e.preventDefault(); err.hidden = true;
    var v = function (n) { return (f.elements[n].value || '').trim(); };
    var reach = [].slice.call(f.querySelectorAll('input[name=reach]:checked')).map(function (x) { return x.value; });
    if (!v('first')) return bad('Please add your first name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) return bad('Please check your email address.');
    if (!reach.length) return bad('Choose email, text or both.');
    if (reach.indexOf('Text me') > -1 && !v('phone')) return bad('Add a phone number so we can text you.');
    var d = new URLSearchParams();
    d.append('entry.160930392', v('first'));
    d.append('entry.316420819', v('last'));
    d.append('entry.182313692', v('email'));
    d.append('entry.922898252', v('phone'));
    d.append('entry.1354405736', v('ig'));
    d.append('entry.111001917', v('island') + ' (Aloha Gives giveaways)');
    d.append('entry.444637504', 'Aloha Kammy: shopping finds + eco picks');
    reach.forEach(function (r) { d.append('entry.1721016461', r); });
    d.append('entry.1472407914', 'Somewhere else');
    btn.disabled = true; btn.textContent = 'Sending…';
    fetch(FORM, { method: 'POST', mode: 'no-cors', body: d }).then(function () {
      f.hidden = true;
      var t = document.getElementById('gthanks'); t.hidden = false;
      t.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'Send me the dates';
      bad('That didn’t go through. Please try again, or email alohakammy@gmail.com.');
    });
  });
})();
