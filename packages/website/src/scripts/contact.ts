type Errors = Record<'limit' | 'server' | 'invalid' | 'email' | 'required', string>;

const form = document.querySelector<HTMLFormElement>('form[data-errors]');
const statusMessage = form?.querySelector<HTMLElement>('.status');
const button = form?.querySelector<HTMLButtonElement>('button');

if (form && statusMessage && button) {
  const errors: Errors = JSON.parse(form.dataset['errors'] ?? '{}');
  const fields = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.field input, .field textarea')];

  const showError = (field: (typeof fields)[number], message: string) => {
    form.querySelector(`#${field.id}-error`)?.replaceChildren(message);
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  };

  const showStatus = (message: string, isFailure = false) => {
    statusMessage.textContent = message;
    statusMessage.toggleAttribute('data-failed', isFailure);
  };

  const describe = (field: (typeof fields)[number]) => {
    if (field.required && !field.value.trim()) return errors.required;
    return field.validity.valid ? '' : errors.email;
  };

  /** Shows the messages and goes to the first field to correct */
  const report = (messages: [(typeof fields)[number], string][]) => {
    messages.forEach(([field, message]) => showError(field, message));
    const first = messages.find(([, message]) => message);
    if (!first) return false;
    showStatus(errors.invalid, true);
    first[0].focus();
    return true;
  };

  fields.forEach((field) => field.addEventListener('input', () => showError(field, '')));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (report(fields.map((field) => [field, describe(field)]))) return;

    button.setAttribute('aria-disabled', 'true');
    showStatus(form.dataset['sending'] ?? '');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (response.status === 201) {
        form.reset();
        showStatus(form.dataset['sent'] ?? '');
      } else if (response.status === 429) {
        showStatus(errors.limit, true);
      } else if (response.status === 400) {
        const refused = await response.json();
        report(fields.map((field) => [field, refused[field.name] ? describe(field) || errors.invalid : '']));
      } else {
        showStatus(errors.server, true);
      }
    } catch {
      showStatus(errors.server, true);
    } finally {
      button.removeAttribute('aria-disabled');
    }
  });
}
