(function () {
  'use strict';

  var form = document.getElementById('ambassador-application-form');
  var submitButton = document.getElementById('ambassador-submit');
  var status = document.getElementById('ambassador-form-status');
  var applicationSection = document.getElementById('apply');
  var applicationToggle = document.getElementById('ambassador-application-toggle');
  var db;

  applicationToggle.addEventListener('click', function () {
    var opening = applicationSection.hidden;
    applicationSection.hidden = !opening;
    applicationToggle.setAttribute('aria-expanded', String(opening));
    applicationToggle.textContent = opening ? 'Hide the short application' : 'Start the short application';

    if (opening) {
      window.requestAnimationFrame(function () {
        var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        applicationSection.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        document.getElementById('application-heading').focus({ preventScroll: true });
      });
    }
  });

  try {
    db = firebase.firestore();
  } catch (error) {
    console.error('Firebase could not be initialised for ambassador applications:', error);
    status.textContent = 'The application form is temporarily unavailable. Please try again later.';
    submitButton.disabled = true;
    return;
  }

  function setFieldError(field, message) {
    var error = document.getElementById(field.id + '-error');
    if (!error) return;
    error.textContent = message;
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function validateField(field) {
    var message = '';
    if (field.validity.valueMissing) {
      message = 'Please complete this field.';
    } else if (field.validity.typeMismatch) {
      message = field.type === 'email'
        ? 'Enter an email address in a recognised format.'
        : 'Enter a complete web address, including https://.';
    } else if (field.validity.tooLong) {
      message = 'This entry is too long. Please shorten it.';
    }
    setFieldError(field, message);
    return !message;
  }

  form.querySelectorAll('input, select, textarea').forEach(function (field) {
    field.addEventListener('input', function () {
      if (field.hasAttribute('aria-invalid')) validateField(field);
    });
    field.addEventListener('change', function () {
      if (field.hasAttribute('aria-invalid')) validateField(field);
    });
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    status.textContent = '';
    status.classList.remove('is-success', 'is-error');
    var fields = Array.from(form.querySelectorAll('input[required], select[required], textarea[required]'));
    var firstInvalid = null;
    fields.forEach(function (field) {
      if (!validateField(field) && !firstInvalid) firstInvalid = field;
    });
    var optionalLink = document.getElementById('ambassador-link');
    if (!validateField(optionalLink) && !firstInvalid) firstInvalid = optionalLink;
    if (firstInvalid) {
      status.textContent = 'Please check the highlighted fields.';
      firstInvalid.focus();
      return;
    }

    var data = new FormData(form);
    var interests = data.getAll('interests');
    var application = {
      name: String(data.get('name')).trim(),
      email: String(data.get('email')).trim(),
      discord: String(data.get('discord') || '').trim(),
      tier: String(data.get('tier')),
      why: String(data.get('why')).trim(),
      communication: String(data.get('communication')),
      interests: interests,
      link: String(data.get('link') || '').trim(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    submitButton.disabled = true;
    submitButton.textContent = 'Sending application…';
    status.textContent = 'Sending your application securely.';
    try {
      await db.collection('ambassadorApplications').add(application);
      form.hidden = true;
      status.textContent = 'Thank you. Your application has been received. There is no need to do anything else right now.';
      status.classList.add('is-success');
      status.focus();
    } catch (error) {
      console.error('Ambassador application could not be submitted:', error);
      status.textContent = 'Your application could not be sent just now. Your answers are still here. Please try again when you are ready.';
      status.classList.add('is-error');
      submitButton.disabled = false;
      submitButton.textContent = 'Try sending again';
    }
  });
}());
