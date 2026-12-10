/* ================================================
   BTRC - Contact form 
   Sends to /api/contact; if the server cannot send, offers a
   one-tap email fallback button. (=_=)
   ================================================ */
(function () {
  var form = document.getElementById('contactForm');
  if (!form) return;

  var TO = 'btrcbambili@gmail.com';
  var btn = form.querySelector('.cx-submit');
  var status = form.querySelector('.cx-status');
  var success = document.getElementById('cxSuccess');
  var msg = form.elements.message;
  var counter = document.getElementById('cxCount');

  var rules = {
    name: function (v) { return v.trim().length >= 2 || 'Please enter your full name.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Please enter a valid email address.'; },
    type: function (v) { return !!v || 'Please choose a topic.'; },
    subject: function (v) { return v.trim().length >= 3 || 'Please add a short subject.'; },
    message: function (v) { return v.trim().length >= 10 || 'Please write at least 10 characters.'; }
  };

  function check(name) {
    var field = form.elements[name];
    var result = rules[name](field.value);
    var err = document.getElementById('err-' + name);
    var bad = result !== true;
    field.setAttribute('aria-invalid', bad ? 'true' : 'false');
    err.textContent = bad ? result : '';
    return !bad;
  }

  Object.keys(rules).forEach(function (name) {
    var field = form.elements[name];
    field.addEventListener('blur', function () { check(name); });
    field.addEventListener('input', function () {
      if (field.getAttribute('aria-invalid') === 'true') check(name);
    });
  });

  msg.addEventListener('input', function () {
    counter.textContent = msg.value.length + ' / ' + msg.maxLength;
  });

  var wanted = new URLSearchParams(location.search).get('type');
  if (wanted) {
    Array.prototype.forEach.call(form.elements.type.options, function (o) {
      if (o.value === wanted.toLowerCase()) form.elements.type.value = o.value;
    });
  }

  var prog = new URLSearchParams(location.search).get('program');
  if (prog && !form.elements.subjects.value){
    form.elements.subject.value = ('Application: ' + prog).slice(0, 120);
  }

  function setLoading(on) {
    btn.disabled = on;
    btn.classList.toggle('is-loading', on);
    btn.querySelector('.cx-label').textContent = on ? 'Sending...' : 'Send Message';
  }

  function showSuccess() {
    form.hidden = true;
    form.reset();
    counter.textContent = '0 / ' + msg.maxLength;
    success.hidden = false;
    success.focus();
  }

  function showFallback(payload) {
    var href = 'mailto:' + TO + '?subject=' + encodeURIComponent('Website Contact: ' + payload.subject) +
      '&body=' + encodeURIComponent('Name: ' + payload.name + '\r\nEmail: ' + payload.email + '\r\n\r\n' + payload.message);
    status.className = 'cx-status is-error';
    status.textContent = 'We could not send your message automatically. Your text is still here. ';
    var link = document.createElement('a');
    link.className = 'btn btn-primary';
    link.href = href;
    link.textContent = 'Send it from my email app';
    status.appendChild(document.createElement('br'));
    status.appendChild(link);
  }

  document.getElementById('cxAgain').addEventListener('click', function () {
    success.hidden = true;
    form.hidden = false;
    status.textContent = '';
    status.className = 'cx-status';
    form.elements.name.focus();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    status.className = 'cx-status';

    var firstBad = null;
    Object.keys(rules).forEach(function (name) {
      if (!check(name) && !firstBad) firstBad = form.elements[name];
    });
    if (firstBad) { firstBad.focus(); return; }

    if (form.elements.website.value) { showSuccess(); return; }

    var typeSelect = form.elements.type;
    var label = typeSelect.options[typeSelect.selectedIndex].text;
    var payload = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      subject: '[' + label + '] ' + form.elements.subject.value.trim(),
      message: msg.value.trim()
    };

    setLoading(true);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 15000);

    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    })
      .then(function (res) { return res.json().catch(function () { return { success: false }; }); })
      .then(function (data) { if (data && data.success) showSuccess(); else showFallback(payload); })
      .catch(function () { showFallback(payload); })
      .then(function () { clearTimeout(timer); setLoading(false); });
  });
})();
