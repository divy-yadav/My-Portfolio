const form = document.querySelector(".contact-form");
const status = form.querySelector(".contact-status");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const values = new FormData(form);
  const name = values.get("name").replace(/[\r\n]+/g, " ").trim();
  const email = values.get("email").trim();
  const message = values.get("message").trim();
  const interest = values.get("interest");
  const allowedInterests = ["Freelance", "Collaboration", "Just saying hi"];
  const subject = encodeURIComponent(allowedInterests.includes(interest) ? `${interest} — ${name}` : `Portfolio inquiry from ${name}`);
  const body = encodeURIComponent(`${message}\r\n\r\n${name}\r\n${email}`);

  status.textContent = "Your message will open as a draft in your email app.";
  status.hidden = false;
  window.location.href = `mailto:${form.dataset.recipient}?subject=${subject}&body=${body}`;
});
