// TakeoffAlert site: hero RTO demo, click-to-load video, support form.
// ---- RTO demo: mirrors the app's logic (Extensions.swift) ----
// Distance until RTO = TODA - stop distance - safety margin - distance rolled.
// Amber at 50% remaining ("Fifty percent remaining"), red at 25%, reject at 0.
(function () {
  "use strict";
  var screen = document.getElementById("rto-screen");
  if (!screen) return;
  var TODA = 2808, STOP = 709, MARGIN = 100, ROLL = 995;
  var AVAIL = TODA - STOP - MARGIN;           // 1999
  var A_NORMAL = 2 * ROLL / (5 * 5);          // demo time: by-the-book liftoff after 5 s
  var A_SLOW = A_NORMAL * 0.42;               // sluggish: never reaches 995' before the reject point
  var value = document.getElementById("rto-value");
  var fill = document.getElementById("ring-fill");
  var callout = document.getElementById("rto-callout");
  var go = document.getElementById("rto-go");
  var reject = document.getElementById("rto-reject");
  var sound = document.getElementById("rto-sound");
  var raf = null, state = "ready";

  function say(t) {
    if (!sound.checked || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.rate = 1.05;
    speechSynthesis.speak(u);
  }
  function show(rolled) {
    var left = Math.max(0, Math.round(AVAIL - rolled));
    value.textContent = left + "\u2032";
    fill.style.strokeDasharray = Math.min(100, rolled / AVAIL * 100).toFixed(2) + " 100";
    fill.style.opacity = rolled > 0 ? 1 : 0;  // a round cap would show a dot at zero length
    return left;
  }
  function setClass(c) {
    screen.classList.remove("is-amber", "is-red");
    if (c) screen.classList.add(c);
  }
  function reset() {
    if (raf) cancelAnimationFrame(raf);
    raf = null; state = "ready";
    if (window.speechSynthesis) speechSynthesis.cancel();
    screen.classList.remove("is-rolling", "is-rejected", "blink");
    setClass(null);
    reject.hidden = true; screen.classList.remove("blink");
    show(0);
    go.textContent = "In takeoff position";
    callout.textContent = "Lined up on runway 19 at A. Choose how the airplane accelerates, then start the roll.";
  }
  function roll() {
    var slow = screen.querySelector("input[name=accel]:checked").value === "slow";
    var a = slow ? A_SLOW : A_NORMAL;
    var t0 = performance.now(), stage = 0;
    state = "rolling";
    screen.classList.add("is-rolling");
    go.textContent = "Cancel takeoff";
    callout.textContent = "Rolling. Distance until RTO counts down from the point where you tapped.";
    function frame(now) {
      var t = (now - t0) / 1000, rolled = 0.5 * a * t * t;
      if (!slow && rolled >= ROLL) {
        show(ROLL);
        raf = null; state = "done";
        go.textContent = "Reset";
        callout.innerHTML = "Airborne with " + (AVAIL - ROLL) + "\u2032 to spare before the reject point. Still green: this one went by the book.";
        return;
      }
      var left = show(rolled);
      if (stage < 1 && left <= AVAIL * 0.5) {
        stage = 1; setClass("is-amber"); say("Fifty percent remaining");
        callout.innerHTML = "<q>Fifty percent remaining.</q> Half the distance to the reject point is gone.";
      }
      if (stage < 2 && left <= AVAIL * 0.25) {
        stage = 2; setClass("is-red"); say("Twenty five percent remaining");
        callout.innerHTML = "<q>Twenty five percent remaining.</q> Still not flying.";
      }
      if (left <= 0) {
        raf = null; state = "done";
        screen.classList.add("is-rejected");
        reject.hidden = false; screen.classList.add("blink");
        say("Reject! Reject! Reject!");
        go.textContent = "Reset";
        callout.innerHTML = "<q>Reject, reject, reject.</q> This is the last point where the airplane can still stop on the runway left, with your 100\u2032 margin.";
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  go.addEventListener("click", function () { if (state === "ready") roll(); else reset(); });
  screen.querySelectorAll("input[name=accel]").forEach(function (r) { r.addEventListener("change", reset); });
  reset();
})();

// ---- Click-to-load YouTube (no cookies until someone presses play) ----
(function () {
  document.querySelectorAll("[data-yt]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + a.dataset.yt + "?autoplay=1&rel=0";
      f.title = a.querySelector(".play").textContent;
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      a.replaceChildren(f);
    });
  });
})();

// ---- Contact / support form ----
(function () {
  "use strict";
  var form = document.getElementById("support-form");
  if (!form) return;

  var errorsBox = document.getElementById("form-errors");
  var status = document.getElementById("form-status");
  var sendBtn = document.getElementById("send");
  var messageLabel = document.getElementById("message-label");
  var APP = form.dataset.app || "AltitudeAlert";
  var LABELS = {
    Problem: "What's happening?",
    Question: "Your question",
    Suggestion: "Your idea"
  };
  var NAMES = {
    device: "Device", model: "Model", os: "iOS or iPadOS version", appVersion: APP + " version",
    subject: "Summary", message: "Details", name: "Name", email: "Email", email2: "Confirm email"
  };

  function topic() { return form.querySelector("input[name=topic]:checked").value; }

  function applyTopic() {
    var t = topic();
    form.classList.toggle("is-not-problem", t !== "Problem");
    messageLabel.textContent = LABELS[t];
    form.querySelectorAll("[data-required-for]").forEach(function (el) {
      el.required = el.dataset.requiredFor === t;
    });
  }
  form.querySelectorAll("input[name=topic]").forEach(function (r) { r.addEventListener("change", applyTopic); });
  applyTopic();

  function validate() {
    var problems = [];
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      if (el.required && !el.value.trim()) problems.push([el, NAMES[el.name] + " is required."]);
    });
    var email = form.email.value.trim(), email2 = form.email2.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push([form.email, "Email doesn't look like a complete address."]);
    else if (email && email2 && email.toLowerCase() !== email2.toLowerCase()) problems.push([form.email2, "The two email addresses don't match."]);
    problems.forEach(function (p) { p[0].setAttribute("aria-invalid", "true"); });
    if (problems.length) {
      errorsBox.innerHTML = "<strong>Please fix " + (problems.length === 1 ? "this" : "these") + " before sending:</strong><ul>" +
        problems.map(function (p) { return '<li><a href="#' + p[0].id + '">' + p[1] + "</a></li>"; }).join("") + "</ul>";
      errorsBox.hidden = false;
      errorsBox.focus && errorsBox.setAttribute("tabindex", "-1");
      errorsBox.focus();
      return false;
    }
    errorsBox.hidden = true;
    return true;
  }

  function payload() {
    var d = {};
    ["app", "device", "model", "os", "appVersion", "altRef", "externalGps", "subject", "message", "steps", "name", "email", "website"].forEach(function (k) {
      d[k] = (form[k] && form[k].value || "").trim();
    });
    d.topic = topic();
    d.page = location.href;
    return d;
  }

  function mailtoFor(d) {
    var lines = [
      "Topic: " + d.topic,
      "Device: " + [d.device, d.model].filter(Boolean).join(", "),
      "iOS/iPadOS: " + d.os,
      APP + ": " + d.appVersion,
      d.altRef ? "Altitude reference: " + d.altRef : "",
      d.externalGps ? "External GPS: " + d.externalGps : "",
      "",
      d.message,
      d.steps ? "\nWhat I was doing:\n" + d.steps : "",
      "",
      d.name
    ].filter(function (l, i) { return l !== "" || i === 6 || i === 9; });
    return "mailto:" + form.dataset.to + "?subject=" + encodeURIComponent(APP + " " + d.topic.toLowerCase() + ": " + d.subject) +
      "&body=" + encodeURIComponent(lines.join("\n"));
  }

  function done(d) {
    form.querySelectorAll("fieldset, .form-actions").forEach(function (el) { el.hidden = true; });
    status.className = "form-status ok";
    status.innerHTML = "<strong>Thanks, " + escapeHtml(d.name.split(" ")[0]) + ". Your message is in.</strong> I'll reply to " + escapeHtml(d.email) + ".";
    status.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function escapeHtml(s) { return s.replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  function fallback(d, reason) {
    status.className = "form-status";
    status.innerHTML = reason + ' <a class="btn btn-quiet" href="' + mailtoFor(d) + '">Send it by email instead</a>';
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;
    var d = payload();
    if (d.website) { done(d); return; }  // spam trap: pretend success
    var endpoint = form.dataset.endpoint;
    if (!endpoint) {
      location.href = mailtoFor(d);
      status.className = "form-status";
      status.textContent = "Your mail app should open with your message filled in. Press Send there to deliver it.";
      return;
    }
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";
    fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j.ok) { done(d); return; }
        fallback(d, res.j.error || "Your message couldn't be sent right now.");
      })
      .catch(function () { fallback(d, "Your message couldn't be sent. Check your connection and try again, or"); })
      .finally(function () { sendBtn.disabled = false; sendBtn.textContent = "Send message"; });
  });
})();
