// Contact popup. Without JavaScript the buttons stay plain mailto: links.
{
  const dialog = document.getElementById("contact-dialog");
  const form = document.getElementById("contact-form");
  const status = document.getElementById("cf-status");
  const submit = document.getElementById("cf-submit");

  const say = (text, kind) => {
    status.textContent = text;
    status.dataset.kind = kind || "";
  };

  if (dialog && typeof dialog.showModal === "function") {
    for (const link of document.querySelectorAll("[data-contact]")) {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        if (form.dataset.sent) {
          form.reset();
          delete form.dataset.sent;
          say("");
          window.turnstile?.reset();
        }
        dialog.showModal();
        document.getElementById("cf-name").focus();
      });
    }
    for (const btn of dialog.querySelectorAll("[data-close]")) {
      btn.addEventListener("click", () => dialog.close());
    }
    // Click on the dimmed backdrop closes it.
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    data.turnstile = data["cf-turnstile-response"] || "";
    delete data["cf-turnstile-response"];
    if (!data.turnstile) {
      say("Please wait a moment for the spam check to finish, then try again.", "error");
      return;
    }

    submit.disabled = true;
    say("Sending…");
    try {
      const res = await fetch(form.dataset.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Something went wrong.");
      form.dataset.sent = "1";
      say("Thanks! Your message is on its way. I'll reply within one business day.", "ok");
      form.reset();
    } catch (err) {
      say(`${err.message} You can also email contact@radiantsoftware.dev.`, "error");
      window.turnstile?.reset();
    } finally {
      submit.disabled = false;
    }
  });
}
