/**
 * Booking lookup page: search, view, cancel, reschedule.
 */
(function () {
  var LOCAL_BOOKINGS_KEY = "hairbymypov_bookings_local";
  var SLOT_OPTIONS = [
    "9:00 AM",
    "9:30 AM",
    "10:00 AM",
    "10:30 AM",
    "11:00 AM",
    "11:30 AM",
    "12:00 PM",
    "12:30 PM",
    "1:00 PM",
    "1:30 PM",
    "2:00 PM",
    "2:30 PM",
    "3:00 PM",
    "3:30 PM",
    "4:00 PM",
    "4:30 PM",
    "5:00 PM",
    "5:30 PM",
    "6:00 PM",
    "6:30 PM",
    "7:00 PM",
  ];

  var els = {
    form: document.getElementById("lookup-form"),
    name: document.getElementById("lookup-name"),
    contact: document.getElementById("lookup-contact"),
    feedback: document.getElementById("lookup-feedback"),
    results: document.getElementById("lookup-results"),
  };

  var lastQuery = { name: "", contact: "" };

  function money(n) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(n || 0));
  }

  function safeText(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function normalizeText(v) {
    return String(v || "").trim().toLowerCase();
  }

  function normalizePhone(v) {
    return String(v || "").replace(/\D/g, "");
  }

  function readLocalBookings() {
    try {
      var raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function writeLocalBookings(list) {
    try {
      localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn("Could not update local bookings", e);
    }
  }

  function mergeById(remoteRows, localRows) {
    var map = new Map();
    remoteRows.forEach(function (r) {
      map.set(r.id || crypto.randomUUID(), r);
    });
    localRows.forEach(function (r) {
      map.set(r.id || crypto.randomUUID(), r);
    });
    return Array.from(map.values());
  }

  function formatDate(v) {
    if (!v) return "—";
    var d = new Date(v + "T12:00:00");
    if (Number.isNaN(d.getTime())) return v;
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  function formatDateTime(v) {
    if (!v) return "—";
    var d = new Date(v);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function isCancelled(row) {
    var slot = normalizeText(row.appointment_slot);
    var notes = normalizeText(row.notes);
    return slot === "cancelled" || notes.indexOf("[cancelled]") >= 0;
  }

  function setFeedback(message, kind) {
    if (!els.feedback) return;
    els.feedback.hidden = !message;
    els.feedback.textContent = message || "";
    els.feedback.classList.remove("booking-feedback--error", "booking-feedback--success");
    if (message && kind === "error") els.feedback.classList.add("booking-feedback--error");
    if (message && kind === "success") els.feedback.classList.add("booking-feedback--success");
  }

  function matchesQuery(row, name, contact) {
    var rowName = normalizeText(row.full_name);
    var rowEmail = normalizeText(row.email);
    var rowPhone = normalizePhone(row.phone);
    var qName = normalizeText(name);
    var qContactText = normalizeText(contact);
    var qContactPhone = normalizePhone(contact);

    var nameMatches = rowName === qName;
    var contactMatches = qContactText.indexOf("@") >= 0 ? rowEmail === qContactText : !!qContactPhone && rowPhone === qContactPhone;
    return nameMatches && contactMatches;
  }

  async function fetchRemoteCandidates(name) {
    var sb = window.hairbymypovSupabaseClient;
    if (!sb) return [];

    var q = normalizeText(name);
    var res = await sb.from("bookings").select("*").ilike("full_name", q).order("created_at", { ascending: false }).limit(100);
    if (res.error) {
      console.warn("Remote lookup failed", res.error);
      return [];
    }
    return res.data || [];
  }

  async function lookupBookings(name, contact) {
    var local = readLocalBookings();
    var remote = await fetchRemoteCandidates(name);
    var merged = mergeById(remote, local);
    return merged.filter(function (row) {
      return matchesQuery(row, name, contact);
    });
  }

  function renderResults(rows) {
    if (!els.results) return;
    if (!rows.length) {
      els.results.innerHTML = '<p class="lookup-empty">No bookings found. Use the exact full name and email/phone used when booking.</p>';
      return;
    }

    els.results.innerHTML = rows
      .map(function (row) {
        var cancelled = isCancelled(row);
        return (
          '<article class="lookup-card" data-booking-id="' +
          safeText(row.id) +
          '">' +
          '<div class="lookup-card__top">' +
          "<h3>" +
          safeText(row.style_name || "Appointment") +
          "</h3>" +
          '<span class="lookup-status ' +
          (cancelled ? "is-cancelled" : "is-active") +
          '">' +
          (cancelled ? "Cancelled" : "Active") +
          "</span>" +
          "</div>" +
          '<p class="lookup-card__meta"><strong>Date:</strong> ' +
          safeText(formatDate(row.appointment_date)) +
          " at " +
          safeText(row.appointment_slot || "—") +
          "</p>" +
          '<p class="lookup-card__meta"><strong>Name:</strong> ' +
          safeText(row.full_name) +
          " · <strong>Email:</strong> " +
          safeText(row.email || "—") +
          " · <strong>Phone:</strong> " +
          safeText(row.phone || "—") +
          "</p>" +
          '<p class="lookup-card__meta"><strong>Total:</strong> ' +
          safeText(money(row.estimated_total)) +
          " · <strong>Deposit:</strong> " +
          safeText(money(row.deposit_amount)) +
          "</p>" +
          '<p class="lookup-card__meta"><strong>Booked:</strong> ' +
          safeText(formatDateTime(row.created_at)) +
          "</p>" +
          '<div class="lookup-actions">' +
          '<button type="button" class="btn btn-outline lookup-view-btn">View appointment</button>' +
          '<button type="button" class="btn btn-outline lookup-cancel-btn" ' +
          (cancelled ? "disabled" : "") +
          ">Cancel</button>" +
          '<button type="button" class="btn btn-primary lookup-reschedule-toggle"' +
          (cancelled ? " disabled" : "") +
          ">Reschedule</button>" +
          "</div>" +
          '<div class="lookup-detail" hidden>' +
          '<p><strong>Hair option:</strong> ' +
          safeText(row.hair_option || "—") +
          " · <strong>Length:</strong> " +
          safeText(row.hair_length || "—") +
          " · <strong>Pre-wash:</strong> " +
          safeText(row.prewash || "—") +
          "</p>" +
          '<p><strong>Notes:</strong> ' +
          safeText(row.notes || "None") +
          "</p>" +
          '<form class="lookup-reschedule-form" hidden>' +
          '<div class="field-row">' +
          '<div class="field"><label>New date</label><input type="date" name="new-date" required /></div>' +
          '<div class="field"><label>New time slot</label><select name="new-slot">' +
          SLOT_OPTIONS.map(function (slot) {
            return '<option value="' + safeText(slot) + '">' + safeText(slot) + "</option>";
          }).join("") +
          "</select></div>" +
          "</div>" +
          '<button type="submit" class="btn btn-primary">Save new appointment</button>' +
          "</form>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function updateLocalBooking(bookingId, changes) {
    var list = readLocalBookings();
    var next = list.map(function (row) {
      if (row.id !== bookingId) return row;
      return Object.assign({}, row, changes);
    });
    writeLocalBookings(next);
  }

  async function updateRemoteBooking(bookingId, changes) {
    var sb = window.hairbymypovSupabaseClient;
    if (!sb) return false;
    var res = await sb.from("bookings").update(changes).eq("id", bookingId);
    return !res.error;
  }

  function appendNotes(existing, marker) {
    var base = String(existing || "").trim();
    if (base.toLowerCase().indexOf(marker.toLowerCase()) >= 0) return base;
    return base ? base + " " + marker : marker;
  }

  async function rerunLookup() {
    if (!lastQuery.name || !lastQuery.contact) return;
    var rows = await lookupBookings(lastQuery.name, lastQuery.contact);
    renderResults(rows);
  }

  async function handleActionClick(e) {
    var card = e.target.closest(".lookup-card");
    if (!card) return;
    var bookingId = card.getAttribute("data-booking-id");

    if (e.target.classList.contains("lookup-view-btn")) {
      var detail = card.querySelector(".lookup-detail");
      if (detail) detail.hidden = !detail.hidden;
      return;
    }

    if (e.target.classList.contains("lookup-reschedule-toggle")) {
      var form = card.querySelector(".lookup-reschedule-form");
      if (form) form.hidden = !form.hidden;
      return;
    }

    if (e.target.classList.contains("lookup-cancel-btn")) {
      var okay = window.confirm("Cancel this appointment?");
      if (!okay) return;

      var notesEl = card.querySelector(".lookup-detail p:last-of-type");
      var notesText = notesEl ? notesEl.textContent.replace(/^Notes:\s*/i, "") : "";
      var changes = {
        appointment_slot: "Cancelled",
        notes: appendNotes(notesText, "[CANCELLED]"),
      };

      updateLocalBooking(bookingId, changes);
      var remoteOk = await updateRemoteBooking(bookingId, changes);
      setFeedback(remoteOk ? "Appointment cancelled." : "Cancelled locally. Remote update may require additional database policy.", remoteOk ? "success" : "error");
      await rerunLookup();
    }
  }

  async function handleRescheduleSubmit(e) {
    if (!e.target.classList.contains("lookup-reschedule-form")) return;
    e.preventDefault();
    var card = e.target.closest(".lookup-card");
    if (!card) return;
    var bookingId = card.getAttribute("data-booking-id");
    var dateInput = e.target.querySelector('input[name="new-date"]');
    var slotInput = e.target.querySelector('select[name="new-slot"]');
    var newDate = dateInput ? dateInput.value : "";
    var newSlot = slotInput ? slotInput.value : "";
    if (!newDate || !newSlot) return;

    var changes = { appointment_date: newDate, appointment_slot: newSlot };
    updateLocalBooking(bookingId, changes);
    var remoteOk = await updateRemoteBooking(bookingId, changes);
    setFeedback(
      remoteOk
        ? "Appointment rescheduled."
        : "Rescheduled locally. Remote update may require additional database policy.",
      remoteOk ? "success" : "error",
    );
    await rerunLookup();
  }

  async function onSubmit(e) {
    e.preventDefault();
    var name = (els.name && els.name.value ? els.name.value : "").trim();
    var contact = (els.contact && els.contact.value ? els.contact.value : "").trim();
    if (!name || !contact) {
      setFeedback("Please enter full name and email/phone.", "error");
      return;
    }

    lastQuery = { name: name, contact: contact };
    setFeedback("", null);
    var rows = await lookupBookings(name, contact);
    renderResults(rows);
    if (rows.length) {
      setFeedback("Booking found. You can view, cancel, or reschedule below.", "success");
    } else {
      setFeedback("No matching booking found.", "error");
    }
  }

  function init() {
    if (!els.form || !els.results) return;
    els.form.addEventListener("submit", onSubmit);
    els.results.addEventListener("click", handleActionClick);
    els.results.addEventListener("submit", handleRescheduleSubmit);
  }

  init();
})();
