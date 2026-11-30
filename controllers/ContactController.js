import { LayoutView } from '../views/LayoutView.js';
import './AppController.js';

/**
 * ContactController - Controla el formulario accesible de contacto
 */
document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contactPageForm');
  if (!contactForm) return;

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;
    let firstInvalid = null;

    const name = document.getElementById('contactFullName');
    const nameErr = document.getElementById('contactFullNameError');
    if (!name.value.trim() || name.value.trim().length < 3) {
      name.classList.add('is-invalid');
      name.setAttribute('aria-invalid', 'true');
      nameErr.style.display = 'flex';
      valid = false;
      if (!firstInvalid) firstInvalid = name;
    } else {
      name.classList.remove('is-invalid');
      name.setAttribute('aria-invalid', 'false');
      nameErr.style.display = 'none';
    }

    const email = document.getElementById('contactEmail');
    const emailErr = document.getElementById('contactEmailError');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.value.trim())) {
      email.classList.add('is-invalid');
      email.setAttribute('aria-invalid', 'true');
      emailErr.style.display = 'flex';
      valid = false;
      if (!firstInvalid) firstInvalid = email;
    } else {
      email.classList.remove('is-invalid');
      email.setAttribute('aria-invalid', 'false');
      emailErr.style.display = 'none';
    }

    const msg = document.getElementById('contactMessage');
    const msgErr = document.getElementById('contactMessageError');
    if (msg.value.trim().length < 10) {
      msg.classList.add('is-invalid');
      msg.setAttribute('aria-invalid', 'true');
      msgErr.style.display = 'flex';
      valid = false;
      if (!firstInvalid) firstInvalid = msg;
    } else {
      msg.classList.remove('is-invalid');
      msg.setAttribute('aria-invalid', 'false');
      msgErr.style.display = 'none';
    }

    if (!valid) {
      firstInvalid?.focus();
      return;
    }

    LayoutView.showToast('¡Tu mensaje ha sido enviado exitosamente! Te responderemos a la brevedad.');
    contactForm.reset();
  });
});
