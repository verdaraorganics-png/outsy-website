// The little bit of JavaScript on outsyapp.com.
//
// 1. Waitlist forms: sends the email to Supabase (the join_waitlist function in
//    supabase/fix-08-waitlist.sql) and shows a thank-you message.
//    The Supabase address and public key come from config.js, which
//    scripts/make-website.mjs writes from your .env file.
//    If config.js is empty, the form falls back to opening an email to us.
// 2. The suggestions form: sends the idea (and optional email) to Supabase (the
//    send_suggestion function in supabase/fix-12-suggestions.sql).
// 3. The footer's "Delete my account" link opens that FAQ answer.

(function () {
  var config = window.OUTSY_CONFIG || {};
  var canSave = Boolean(config.supabaseUrl && config.supabaseKey);

  document.querySelectorAll('form[data-waitlist]').forEach(function (form) {
    // The message line right after this form.
    var message = form.nextElementSibling;

    form.addEventListener('submit', function (event) {
      if (!canSave) return; // no Supabase details: let the browser open an email instead
      event.preventDefault();

      var input = form.querySelector('input[type="email"]');
      var button = form.querySelector('button');
      var email = input.value.trim();
      if (!email) return;

      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      input.removeAttribute('aria-invalid');
      message.className = 'waitlist-msg';
      message.textContent = 'Adding you...';

      fetch(config.supabaseUrl + '/rest/v1/rpc/join_waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: config.supabaseKey },
        body: JSON.stringify({ p_email: email, p_source: 'website' }),
      })
        .then(function (response) {
          if (!response.ok) throw new Error('status ' + response.status);
          // Swap the form for a thank-you note.
          form.remove();
          message.className = 'waitlist-msg ok';
          message.textContent = "You're on the list. We'll email you once, when Outsy is in the App Store.";
        })
        .catch(function () {
          button.disabled = false;
          form.removeAttribute('aria-busy');
          // Mark the field and put the cursor back in it, so it's quick to fix.
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          message.className = 'waitlist-msg err';
          message.textContent = "That didn't work. Check the email and try again, or email hello@outsyapp.com.";
        });
    });
  });

  document.querySelectorAll('form[data-suggest]').forEach(function (form) {
    var message = form.nextElementSibling;

    form.addEventListener('submit', function (event) {
      if (!canSave) return; // no Supabase details: let the browser open an email instead
      event.preventDefault();

      var box = form.querySelector('textarea');
      var emailInput = form.querySelector('input[type="email"]');
      var trap = form.querySelector('.hp input');
      var button = form.querySelector('button');
      var idea = box.value.trim();
      if (idea.length < 3) return;

      // A bot filled in the hidden box: pretend it worked, send nothing.
      if (trap && trap.value) {
        form.remove();
        message.className = 'waitlist-msg ok';
        message.textContent = 'Thanks! We read every one.';
        return;
      }

      button.disabled = true;
      form.setAttribute('aria-busy', 'true');
      box.removeAttribute('aria-invalid');
      emailInput.removeAttribute('aria-invalid');
      message.className = 'waitlist-msg';
      message.textContent = 'Sending...';

      fetch(config.supabaseUrl + '/rest/v1/rpc/send_suggestion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: config.supabaseKey },
        body: JSON.stringify({ p_suggestion: idea, p_email: emailInput.value.trim() || null }),
      })
        .then(function (response) {
          if (!response.ok) throw new Error('status ' + response.status);
          form.remove();
          message.className = 'waitlist-msg ok';
          message.textContent = 'Thanks! We read every one.';
        })
        .catch(function () {
          button.disabled = false;
          form.removeAttribute('aria-busy');
          message.className = 'waitlist-msg err';
          message.textContent = "That didn't send. Check the email (or leave it empty) and try again.";
        });
    });
  });

  // Open the "How do I delete my account?" answer when someone arrives at #delete.
  function openFromHash() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();
})();
