/**
 * Booking pricing: service total + required 10% deposit (non-refundable policy shown in UI).
 * Submits to Supabase when `window.hairbymypovSupabaseClient` is configured (see js/supabase-config*.js).
 * Google Calendar ID: `window.__HAIRBYMYPOV_GOOGLE_CALENDAR` (js/google-calendar-config.js).
 */

(function () {
  const STORAGE_BUCKET = "booking-photos";
  const GCAL = window.__HAIRBYMYPOV_GOOGLE_CALENDAR || {};
  const LOCAL_BOOKINGS_KEY = "hairbymypov_bookings_local";
  const STYLES = [
    { id: "ponytail-hair-included", name: "Ponytail — hair included", base: 85 },
    { id: "quick-weave-mixed-blend", name: "Quick weave — mixed blend, hair included", base: 125 },
    { id: "quick-weave-human", name: "Quick weave — hair included (100% human)", base: 350 },
    { id: "sew-in-human-included", name: "Sew-In — hair included (100% human)", base: 450 },
    { id: "sew-in", name: "Sew in", base: 150 },
    { id: "wig-install-braid-down", name: "Wig install + braid down", base: 100 },
    { id: "wig-install-come-braided", name: "Wig install — come braided", base: 80 },
    { id: "wig-install-style", name: "Wig install + style", base: 135 },
    { id: "lash-clusters", name: "Lash clusters", base: 35 },
    { id: "other", name: "Other / consultation", base: 0 },
  ];

  const HAIR_LENGTH = { medium: 0, long: 35 };
  const HAIR_OPTION = { synthetic: 0, human: 50 };
  const PREWASH = { none: 0, professional: 20 };

  const BOOKING_LEAD_HOURS = 48;

  const els = {
    form: document.getElementById("booking-form"),
    styleSelect: document.getElementById("style-select"),
    hairLength: document.getElementById("hair-length"),
    hairOption: document.getElementById("hair-option"),
    prewash: document.getElementById("prewash"),
    appointmentDate: document.getElementById("appointment-date"),
    calRoot: document.getElementById("booking-calendar"),
    calGrid: document.getElementById("booking-cal-grid"),
    calMonth: document.getElementById("booking-cal-month"),
    calPrev: document.getElementById("booking-cal-prev"),
    calNext: document.getElementById("booking-cal-next"),
    calSelected: document.getElementById("booking-cal-selected"),
    timeSlots: document.getElementById("time-slots"),
    slotHint: document.getElementById("slot-hint"),
    durationEst: document.getElementById("duration-est"),
    subtotalOut: document.getElementById("line-subtotal"),
    addonsOut: document.getElementById("line-addons"),
    totalOut: document.getElementById("line-total"),
    depositOut: document.getElementById("line-deposit"),
    sideSubtotal: document.getElementById("side-subtotal"),
    sideAddons: document.getElementById("side-addons"),
    sideTotal: document.getElementById("side-total"),
    sideDeposit: document.getElementById("side-deposit"),
    paymentBox: document.getElementById("payment-section"),
    photoHair: document.getElementById("photo-hair"),
    photoRef: document.getElementById("photo-ref"),
    photoHairPreview: document.getElementById("photo-hair-preview"),
    photoRefPreview: document.getElementById("photo-ref-preview"),
    promoInput: document.getElementById("promo-code"),
    feedback: document.getElementById("booking-feedback"),
  };
  const calendarState = { viewYear: null, viewMonth: null, minDate: null };

  function money(n) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function populateStyles() {
    if (!els.styleSelect) return;
    els.styleSelect.innerHTML =
      '<option value="">Choose a service</option>' +
      STYLES.map((s) => `<option value="${s.id}" data-base="${s.base}">${s.name}</option>`).join("");
  }

  function getSelectedStyle() {
    const opt = els.styleSelect?.selectedOptions[0];
    if (!opt || !opt.value) return null;
    const base = parseFloat(opt.getAttribute("data-base"), 10);
    return { id: opt.value, name: opt.textContent, base: Number.isFinite(base) ? base : 0 };
  }

  function estimateDurationHours(styleId) {
    if (styleId === "other") return "Varies";
    if (styleId === "lash-clusters") return "30–60 min";
    if (styleId === "ponytail-hair-included") return "1–3 hrs";
    if (styleId === "quick-weave-mixed-blend" || styleId === "quick-weave-human") return "2–5 hrs";
    if (styleId === "sew-in-human-included" || styleId === "sew-in") return "3–7 hrs";
    if (
      styleId === "wig-install-braid-down" ||
      styleId === "wig-install-come-braided" ||
      styleId === "wig-install-style"
    )
      return "1–4 hrs";
    return "2–6 hrs";
  }

  function computeTotals() {
    const style = getSelectedStyle();
    let subtotal = style ? style.base : 0;

    const lenKey = els.hairLength?.value || "medium";
    const optKey = els.hairOption?.value || "synthetic";
    const washKey = els.prewash?.value || "none";

    let addons = 0;
    addons += HAIR_LENGTH[lenKey] ?? 0;
    addons += HAIR_OPTION[optKey] ?? 0;
    addons += PREWASH[washKey] ?? 0;

    const promo = (els.promoInput?.value || "").trim().toUpperCase();
    let promoOff = 0;
    if (promo === "MYPOV10") promoOff = round2(subtotal * 0.1);

    const total = Math.max(0, round2(subtotal + addons - promoOff));
    const deposit = round2(total * 0.1);

    return { subtotal, addons: addons - promoOff, total, deposit, style };
  }

  function renderPricing() {
    const { subtotal, addons, total, deposit, style } = computeTotals();

    if (els.durationEst) els.durationEst.textContent = style ? estimateDurationHours(style.id) : "TBD";
    if (els.subtotalOut) els.subtotalOut.textContent = money(subtotal);
    if (els.addonsOut) els.addonsOut.textContent = money(addons);
    if (els.totalOut) els.totalOut.textContent = money(total);
    if (els.depositOut) els.depositOut.textContent = money(deposit);
    if (els.sideSubtotal) els.sideSubtotal.textContent = money(subtotal);
    if (els.sideAddons) els.sideAddons.textContent = money(addons);
    if (els.sideTotal) els.sideTotal.textContent = money(total);
    if (els.sideDeposit) els.sideDeposit.textContent = money(deposit);

    const complete = isFormCompleteForPayment();
    if (els.paymentBox) {
      els.paymentBox.classList.toggle("hidden", !complete);
      els.paymentBox.setAttribute("aria-hidden", complete ? "false" : "true");
    }
  }

  function isFormCompleteForPayment() {
    const style = getSelectedStyle();
    const name = document.getElementById("full-name")?.value?.trim();
    const phone = document.getElementById("phone")?.value?.trim();
    const email = document.getElementById("email")?.value?.trim();
    const dateVal = els.appointmentDate?.value;
    const slotSelected = document.querySelector(".time-slot.selected");

    const photoOk = els.photoHair?.files?.length > 0;
    return !!(style && name && phone && email && dateVal && slotSelected && photoOk);
  }

  function minBookingDate() {
    const d = new Date();
    d.setHours(d.getHours() + BOOKING_LEAD_HOURS);
    return d.toISOString().slice(0, 10);
  }

  function setDateConstraints() {
    if (!els.appointmentDate) return;
    els.appointmentDate.min = minBookingDate();
    calendarState.minDate = new Date(els.appointmentDate.min + "T12:00:00");
    els.appointmentDate.addEventListener("change", () => {
      buildTimeSlots();
      renderPricing();
      renderBookingCalendar();
    });
  }

  function toISODate(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseISODate(dateVal) {
    if (!dateVal || !/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) return null;
    const [y, m, d] = dateVal.split("-").map((x) => parseInt(x, 10));
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }

  function formatSelectedDate(dateObj) {
    return dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function isSelectableDate(dateObj) {
    if (!dateObj) return false;
    if (dateObj.getDay() === 0) return false;
    if (!calendarState.minDate) return true;
    return dateObj >= calendarState.minDate;
  }

  function updateCalendarSelectedText() {
    if (!els.calSelected) return;
    const selected = parseISODate(els.appointmentDate?.value || "");
    els.calSelected.textContent = selected ? `Selected date: ${formatSelectedDate(selected)}` : "Selected date: none";
  }

  function shiftCalendarMonth(delta) {
    if (!Number.isFinite(calendarState.viewMonth) || !Number.isFinite(calendarState.viewYear)) {
      const base = parseISODate(els.appointmentDate?.value || "") || calendarState.minDate || new Date();
      calendarState.viewYear = base.getFullYear();
      calendarState.viewMonth = base.getMonth();
    }
    const d = new Date(calendarState.viewYear, calendarState.viewMonth + delta, 1);
    calendarState.viewYear = d.getFullYear();
    calendarState.viewMonth = d.getMonth();
    renderBookingCalendar();
  }

  function renderBookingCalendar() {
    if (!els.calGrid || !els.calMonth) return;
    const selectedDate = parseISODate(els.appointmentDate?.value || "");
    if (!Number.isFinite(calendarState.viewMonth) || !Number.isFinite(calendarState.viewYear)) {
      const base = selectedDate || calendarState.minDate || new Date();
      calendarState.viewYear = base.getFullYear();
      calendarState.viewMonth = base.getMonth();
    }

    const first = new Date(calendarState.viewYear, calendarState.viewMonth, 1, 12, 0, 0, 0);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    els.calMonth.textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    els.calGrid.innerHTML = "";

    for (let i = 0; i < 42; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = toISODate(d);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "booking-calendar__day";
      btn.textContent = String(d.getDate());
      btn.setAttribute("role", "gridcell");
      btn.dataset.date = iso;

      if (d.getMonth() !== calendarState.viewMonth) btn.classList.add("is-outside");
      if (selectedDate && iso === toISODate(selectedDate)) btn.classList.add("is-selected");

      if (!isSelectableDate(d)) {
        btn.disabled = true;
        btn.classList.add("is-disabled");
      }

      btn.addEventListener("click", () => {
        if (btn.disabled || !els.appointmentDate) return;
        els.appointmentDate.value = iso;
        buildTimeSlots();
        renderPricing();
        updateCalendarSelectedText();
        renderBookingCalendar();
      });

      els.calGrid.appendChild(btn);
    }
    updateCalendarSelectedText();
  }

  function initBookingCalendar() {
    if (!els.calRoot || !els.calGrid || !els.appointmentDate) return;
    if (els.calPrev) els.calPrev.addEventListener("click", () => shiftCalendarMonth(-1));
    if (els.calNext) els.calNext.addEventListener("click", () => shiftCalendarMonth(1));
    renderBookingCalendar();
  }

  /**
   * Demo slots; when `GCAL.availabilityUrl` is set, replace this with a fetch to your
   * backend (must use Calendar ID server-side with OAuth).
   */
  function buildTimeSlots() {
    if (!els.timeSlots) return;
    const dateVal = els.appointmentDate?.value;
    els.timeSlots.innerHTML = "";
    if (!dateVal) {
      if (els.slotHint) els.slotHint.textContent = "Select a date to see time slots.";
      return;
    }

    const day = new Date(dateVal + "T12:00:00").getDay();
    if (day === 0) {
      els.timeSlots.innerHTML =
        "<p class=\"field\"><small>Sunday: closed. Please pick Mon–Sat.</small></p>";
      if (els.slotHint) els.slotHint.textContent = "";
      return;
    }

    const proper = [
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

    const seed = dateVal.split("-").reduce((a, b) => a + parseInt(b, 10), 0);
    proper.forEach((label, i) => {
      const state = (seed + i) % 7;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "time-slot";
      btn.textContent = label;
      if (state === 0) {
        btn.disabled = true;
        btn.classList.add("time-slot--full");
        btn.title = "Fully booked";
      } else if (state === 1) {
        btn.classList.add("time-slot--limited");
        btn.dataset.limited = "1";
        btn.title = "Limited availability";
      } else {
        btn.classList.add("time-slot--open");
      }
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        els.timeSlots.querySelectorAll(".time-slot").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        renderPricing();
      });
      els.timeSlots.appendChild(btn);
    });

    if (els.slotHint) {
      els.slotHint.textContent =
        "Green slots are open; some days show limited availability. Final confirmation after deposit.";
    }
  }

  function bindFilePreview(input, previewEl) {
    if (!input || !previewEl) return;
    input.addEventListener("change", () => {
      const f = input.files?.[0];
      previewEl.textContent = f ? `Selected: ${f.name}` : "";
      renderPricing();
    });
  }

  function setBookingFeedback(message, kind) {
    const el = els.feedback;
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || "";
    el.classList.remove("booking-feedback--error", "booking-feedback--success");
    if (message && kind === "error") el.classList.add("booking-feedback--error");
    if (message && kind === "success") el.classList.add("booking-feedback--success");
  }

  function sanitizeFilename(name) {
    const base = name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
    return base || "upload";
  }

  function getSelectedSlotLabel() {
    const btn = document.querySelector(".time-slot.selected");
    return btn?.textContent?.trim() || "";
  }

  function saveLocalBooking(row) {
    try {
      const raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const next = Array.isArray(list) ? list : [];
      next.unshift({
        ...row,
        id: row.id || crypto.randomUUID(),
        created_at: row.created_at || new Date().toISOString(),
      });
      localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(next.slice(0, 500)));
    } catch (e) {
      console.warn("Local booking save failed:", e);
    }
  }

  async function uploadBookingFiles(sb, bookingId, hairFile, refFile) {
    const out = { photo_hair_path: null, photo_ref_path: null };
    if (!hairFile) return out;

    const uploadOne = async (file, kind) => {
      const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")) : "";
      const safeBase = sanitizeFilename(file.name.replace(/\.[^.]+$/, ""));
      const path = `${bookingId}/${kind}-${safeBase}${ext}`;
      const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, file, {
        upsert: false,
        contentType: file.type || "application/octet-stream",
      });
      if (error) throw error;
      return path;
    };

    out.photo_hair_path = await uploadOne(hairFile, "hair");
    if (refFile) out.photo_ref_path = await uploadOne(refFile, "ref");
    return out;
  }

  async function submitBookingRequest(sb) {
    const style = getSelectedStyle();
    if (!style) return;

    const bookingId = crypto.randomUUID();
    const hairFile = els.photoHair?.files?.[0];
    const refFile = els.photoRef?.files?.[0] || null;

    let paths = { photo_hair_path: null, photo_ref_path: null };
    try {
      paths = await uploadBookingFiles(sb, bookingId, hairFile, refFile);
    } catch (uploadErr) {
      console.warn(uploadErr);
      throw new Error(
        "Photos could not be uploaded. Create the Storage bucket and policies in Supabase (see supabase/schema.sql), or try again.",
      );
    }

    const slotLabel = getSelectedSlotLabel();
    const notes = document.getElementById("notes")?.value?.trim() || null;
    const promo = (els.promoInput?.value || "").trim() || null;
    const { total, deposit } = computeTotals();

    const row = {
      id: bookingId,
      full_name: document.getElementById("full-name")?.value?.trim(),
      phone: document.getElementById("phone")?.value?.trim(),
      email: document.getElementById("email")?.value?.trim(),
      style_id: style.id,
      style_name: style.name,
      hair_length: els.hairLength?.value || "medium",
      hair_option: els.hairOption?.value || "synthetic",
      prewash: els.prewash?.value || "none",
      appointment_date: els.appointmentDate?.value,
      appointment_slot: slotLabel,
      notes,
      promo_code: promo,
      estimated_total: total,
      deposit_amount: deposit,
      source: "website",
      google_calendar_id: GCAL.calendarId || null,
      ...paths,
    };

    const { data, error } = await sb.from("bookings").insert(row).select("id").single();
    if (error) throw error;
    const id = data?.id;
    if (!id) throw new Error("No booking id returned");
    return id;
  }

  function bindForm() {
    [
      els.styleSelect,
      els.hairLength,
      els.hairOption,
      els.prewash,
      els.promoInput,
      document.getElementById("full-name"),
      document.getElementById("phone"),
      document.getElementById("email"),
    ]
      .filter(Boolean)
      .forEach((el) => el.addEventListener("input", renderPricing));
    [
      els.styleSelect,
      els.hairLength,
      els.hairOption,
      els.prewash,
      document.getElementById("full-name"),
      document.getElementById("phone"),
      document.getElementById("email"),
    ]
      .filter(Boolean)
      .forEach((el) => el.addEventListener("change", renderPricing));

    if (els.form) {
      els.form.addEventListener("submit", async (e) => {
        e.preventDefault();
        setBookingFeedback("", null);

        if (!isFormCompleteForPayment()) {
          alert("Please complete all required fields, choose a date and time, and upload your hair photo.");
          return;
        }

        const sb = window.hairbymypovSupabaseClient;
        const submitBtn = els.form.querySelector('button[type="submit"]');

        if (!sb) {
          const style = getSelectedStyle();
          const slotLabel = getSelectedSlotLabel();
          const notes = document.getElementById("notes")?.value?.trim() || null;
          const promo = (els.promoInput?.value || "").trim() || null;
          const { total, deposit } = computeTotals();
          const localId = crypto.randomUUID();
          saveLocalBooking({
            id: localId,
            created_at: new Date().toISOString(),
            full_name: document.getElementById("full-name")?.value?.trim(),
            phone: document.getElementById("phone")?.value?.trim(),
            email: document.getElementById("email")?.value?.trim(),
            style_id: style?.id || "other",
            style_name: style?.name || "Other / consultation",
            hair_length: els.hairLength?.value || "medium",
            hair_option: els.hairOption?.value || "synthetic",
            prewash: els.prewash?.value || "none",
            appointment_date: els.appointmentDate?.value,
            appointment_slot: slotLabel,
            notes,
            promo_code: promo,
            estimated_total: total,
            deposit_amount: deposit,
            source: "website-local",
            google_calendar_id: GCAL.calendarId || null,
          });
          setBookingFeedback(
            `Saved locally. Reference: ${String(localId).slice(0, 8)}… — Estimated total ${money(total)}, deposit ${money(deposit)}.`,
            "success",
          );
          els.form.reset();
          if (els.photoHairPreview) els.photoHairPreview.textContent = "";
          if (els.photoRefPreview) els.photoRefPreview.textContent = "";
          populateStyles();
          if (els.timeSlots) els.timeSlots.innerHTML = "";
          if (els.slotHint) els.slotHint.textContent = "Select a date to see time slots.";
          buildTimeSlots();
          renderBookingCalendar();
          renderPricing();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.dataset.originalText = submitBtn.textContent;
          submitBtn.textContent = "Sending…";
        }

        try {
          const bookingId = await submitBookingRequest(sb);
          const shortRef = String(bookingId).slice(0, 8);
          const { total, deposit } = computeTotals();
          const selectedStyle = getSelectedStyle();
          saveLocalBooking({
            id: bookingId,
            created_at: new Date().toISOString(),
            full_name: document.getElementById("full-name")?.value?.trim(),
            phone: document.getElementById("phone")?.value?.trim(),
            email: document.getElementById("email")?.value?.trim(),
            style_id: selectedStyle?.id || "other",
            style_name: selectedStyle?.name || "Other / consultation",
            hair_length: els.hairLength?.value || "medium",
            hair_option: els.hairOption?.value || "synthetic",
            prewash: els.prewash?.value || "none",
            appointment_date: els.appointmentDate?.value,
            appointment_slot: getSelectedSlotLabel(),
            notes: document.getElementById("notes")?.value?.trim() || null,
            promo_code: (els.promoInput?.value || "").trim() || null,
            estimated_total: total,
            deposit_amount: deposit,
            source: "website",
            google_calendar_id: GCAL.calendarId || null,
          });
          setBookingFeedback(
            `Request received. Reference: ${shortRef}… — Estimated total ${money(total)}, deposit ${money(deposit)}. We will follow up to confirm and collect your deposit.`,
            "success",
          );
          els.form.reset();
          if (els.photoHairPreview) els.photoHairPreview.textContent = "";
          if (els.photoRefPreview) els.photoRefPreview.textContent = "";
          populateStyles();
          const presetStyle = new URLSearchParams(window.location.search).get("style");
          if (presetStyle && els.styleSelect) {
            const hasOption = Array.from(els.styleSelect.options).some((o) => o.value === presetStyle);
            if (hasOption) els.styleSelect.value = presetStyle;
          }
          if (els.timeSlots) els.timeSlots.innerHTML = "";
          if (els.slotHint) els.slotHint.textContent = "Select a date to see time slots.";
          buildTimeSlots();
          renderBookingCalendar();
          renderPricing();
        } catch (err) {
          console.error(err);
          const msg =
            err && typeof err === "object" && "message" in err && err.message
              ? String(err.message)
              : String(err || "Unknown error");
          setBookingFeedback(
            `Could not save your booking. ${msg}. If this persists, confirm the \`bookings\` table and RLS in Supabase (see supabase/schema.sql).`,
            "error",
          );
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = submitBtn.dataset.originalText || "Submit booking request";
          }
        }
      });
    }
  }

  populateStyles();

  const presetStyle = new URLSearchParams(window.location.search).get("style");
  if (presetStyle && els.styleSelect) {
    const hasOption = Array.from(els.styleSelect.options).some((o) => o.value === presetStyle);
    if (hasOption) els.styleSelect.value = presetStyle;
  }

  setDateConstraints();
  initBookingCalendar();
  bindFilePreview(els.photoHair, els.photoHairPreview);
  bindFilePreview(els.photoRef, els.photoRefPreview);
  bindForm();
  buildTimeSlots();
  renderPricing();
})();
