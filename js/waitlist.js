(function () {
  var KEY = "trustdraft.waitlist";
  var form = document.getElementById("waitlist-form");
  if (!form) return;

  var success = document.getElementById("waitlist-success");
  var alertBox = document.getElementById("waitlist-alert");

  function readList() {
    try {
      var raw = localStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function setError(id, message) {
    var input = document.getElementById(id);
    var slot = document.getElementById(id + "-error");
    if (slot) {
      slot.hidden = !message;
      slot.textContent = message || "";
    }
    if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    success.hidden = true;
    var name = form.name.value.trim();
    var email = form.email.value.trim();
    var company = form.company.value.trim();
    var role = form.role.value.trim();
    var errors = [];

    var nameError = name.length < 2 ? "Enter your name (at least 2 characters)." : "";
    var emailError = !email ? "Enter your work email." : !validEmail(email) ? "Enter an email like name@company.com." : "";
    var companyError = company.length < 2 ? "Enter your company name." : "";
    setError("waitlist-name", nameError);
    setError("waitlist-email", emailError);
    setError("waitlist-company", companyError);
    if (nameError) errors.push(nameError);
    if (emailError) errors.push(emailError);
    if (companyError) errors.push(companyError);

    if (errors.length) {
      alertBox.hidden = false;
      alertBox.textContent = errors[0];
      var first = form.querySelector("[aria-invalid='true']");
      if (first) first.focus();
      return;
    }
    alertBox.hidden = true;

    var list = readList();
    var existing = list.some(function (item) {
      return String(item.email || "").toLowerCase() === email.toLowerCase();
    });
    if (existing) {
      success.hidden = false;
      success.textContent = email + " is already on the waitlist in this browser. Nothing was sent to a server.";
      return;
    }

    var entry = {
      name: name,
      email: email,
      company: company,
      role: role,
      createdAt: new Date().toISOString()
    };
    list.push(entry);
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch (err) {
      alertBox.hidden = false;
      alertBox.textContent = "This browser blocked local storage, so the request was not saved.";
      return;
    }
    form.reset();
    setError("waitlist-name", "");
    setError("waitlist-email", "");
    setError("waitlist-company", "");
    success.hidden = false;
    success.textContent = "You're on the list. This browser saved a request for " + name + " at " + company + ". Nothing was sent to a server.";
    success.focus();
  });
})();
