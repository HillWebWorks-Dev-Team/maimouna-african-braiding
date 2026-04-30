/**
 * Admin dashboard for bookings.
 * Access code is UI-only and not secure; use proper auth for production.
 */
(function () {
  var ACCESS_CODE = "0000";
  var LOCAL_BOOKINGS_KEY = "hairbymypov_bookings_local";
  var gate = document.getElementById("admin-gate");
  var gateForm = document.getElementById("admin-gate-form");
  var gateInput = document.getElementById("admin-code");
  var gateError = document.getElementById("admin-gate-error");
  var rangeEl = document.getElementById("admin-range");
  var monthEl = document.getElementById("admin-month");
  var refreshBtn = document.getElementById("admin-refresh");
  var loadingEl = document.getElementById("admin-loading");
  var errorEl = document.getElementById("admin-error");

  var kpisEl = document.getElementById("admin-kpis");
  var servicesEl = document.getElementById("admin-services");
  var clientsEl = document.getElementById("admin-clients");
  var daysEl = document.getElementById("admin-days");
  var optionsEl = document.getElementById("admin-options");
  var upcomingBody = document.querySelector("#admin-upcoming-table tbody");
  var recentBody = document.querySelector("#admin-recent-table tbody");
  var calendarEl = document.getElementById("admin-calendar");

  function money(value) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value || 0));
  }

  function normalizeRow(row) {
    var date = row.appointment_date ? new Date(row.appointment_date + "T12:00:00") : null;
    var created = row.created_at ? new Date(row.created_at) : null;
    return {
      id: row.id,
      full_name: row.full_name || "Unknown",
      phone: row.phone || "—",
      email: row.email || "—",
      style_name: row.style_name || row.style_id || "Unknown",
      hair_option: row.hair_option || "—",
      hair_length: row.hair_length || "—",
      prewash: row.prewash || "—",
      appointment_date: row.appointment_date || "",
      appointment_slot: row.appointment_slot || "—",
      deposit_amount: Number(row.deposit_amount || 0),
      estimated_total: Number(row.estimated_total || 0),
      source: row.source || "website",
      created_at: created,
      appointmentDateObj: date,
    };
  }

  function parseRangeDays() {
    if (!rangeEl || rangeEl.value === "all") return null;
    return parseInt(rangeEl.value, 10);
  }

  function startOfToday() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addDays(base, n) {
    var d = new Date(base);
    d.setDate(d.getDate() + n);
    return d;
  }

  function formatDate(d) {
    if (!d) return "—";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function formatDateTime(d) {
    if (!d) return "—";
    return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function safeText(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderEmpty(el, message) {
    el.innerHTML = '<p class="admin-empty">' + safeText(message) + "</p>";
  }

  function renderKpis(allRows, scopedRows) {
    if (!kpisEl) return;
    var today = startOfToday();
    var upcoming = allRows.filter(function (r) {
      return r.appointmentDateObj && r.appointmentDateObj >= today;
    });
    var thisMonth = allRows.filter(function (r) {
      return r.appointmentDateObj && r.appointmentDateObj.getMonth() === today.getMonth() && r.appointmentDateObj.getFullYear() === today.getFullYear();
    });

    var totalRevenue = scopedRows.reduce(function (sum, r) { return sum + r.estimated_total; }, 0);
    var totalDeposits = scopedRows.reduce(function (sum, r) { return sum + r.deposit_amount; }, 0);
    var avgValue = scopedRows.length ? totalRevenue / scopedRows.length : 0;

    var cards = [
      { label: "Bookings (range)", value: String(scopedRows.length) },
      { label: "Revenue (range)", value: money(totalRevenue) },
      { label: "Deposits (range)", value: money(totalDeposits) },
      { label: "Avg Booking Value", value: money(avgValue) },
      { label: "Upcoming", value: String(upcoming.length) },
      { label: "This Month", value: String(thisMonth.length) },
      { label: "All-Time Revenue", value: money(allRows.reduce(function (s, r) { return s + r.estimated_total; }, 0)) },
      { label: "All-Time Deposits", value: money(allRows.reduce(function (s, r) { return s + r.deposit_amount; }, 0)) },
    ];

    kpisEl.innerHTML = cards
      .map(function (k) {
        return '<article class="admin-kpi"><p class="admin-kpi__label">' + safeText(k.label) + '</p><p class="admin-kpi__value">' + safeText(k.value) + "</p></article>";
      })
      .join("");
  }

  function countBy(rows, keyFn) {
    var m = new Map();
    rows.forEach(function (row) {
      var key = keyFn(row);
      var item = m.get(key) || { key: key, count: 0, total: 0 };
      item.count += 1;
      item.total += row.estimated_total;
      m.set(key, item);
    });
    return Array.from(m.values());
  }

  function renderBarList(el, items, opts) {
    if (!el) return;
    if (!items.length) {
      renderEmpty(el, "No data in selected range.");
      return;
    }
    var max = Math.max.apply(
      null,
      items.map(function (i) { return i.count; }),
    );
    el.innerHTML = items
      .map(function (i) {
        var percent = max ? Math.max(8, Math.round((i.count / max) * 100)) : 0;
        var right = opts.showRevenue ? money(i.total) : String(i.count);
        return (
          '<div class="admin-list-row">' +
          '<div class="admin-list-row__top"><strong>' +
          safeText(i.key) +
          '</strong><span>' +
          safeText(String(i.count)) +
          " bookings · " +
          safeText(right) +
          "</span></div>" +
          '<div class="admin-bar"><span style="width:' +
          percent +
          '%"></span></div>' +
          "</div>"
        );
      })
      .join("");
  }

  function renderSimpleCounts(el, title, mapEntries) {
    if (!el) return;
    var rows = mapEntries
      .map(function (entry) {
        return '<div class="admin-list-row__top"><strong>' + safeText(entry[0]) + "</strong><span>" + safeText(String(entry[1])) + "</span></div>";
      })
      .join("");
    el.innerHTML = '<div class="admin-inline-list"><h3>' + safeText(title) + "</h3>" + rows + "</div>";
  }

  function renderTables(allRows) {
    if (upcomingBody) {
      var today = startOfToday();
      var upcoming = allRows
        .filter(function (r) { return r.appointmentDateObj && r.appointmentDateObj >= today; })
        .sort(function (a, b) { return a.appointmentDateObj - b.appointmentDateObj; })
        .slice(0, 20);

      upcomingBody.innerHTML = upcoming.length
        ? upcoming
            .map(function (r) {
              return (
                "<tr>" +
                "<td>" + safeText(formatDate(r.appointmentDateObj)) + "</td>" +
                "<td>" + safeText(r.appointment_slot) + "</td>" +
                "<td>" + safeText(r.full_name) + "</td>" +
                "<td>" + safeText(r.style_name) + "</td>" +
                "<td>" + safeText(r.phone) + "</td>" +
                "<td>" + safeText(money(r.deposit_amount)) + "</td>" +
                "</tr>"
              );
            })
            .join("")
        : '<tr><td colspan="6">No upcoming appointments.</td></tr>';
    }

    if (recentBody) {
      var recent = allRows
        .slice()
        .sort(function (a, b) {
          return (b.created_at ? b.created_at.getTime() : 0) - (a.created_at ? a.created_at.getTime() : 0);
        })
        .slice(0, 25);
      recentBody.innerHTML = recent.length
        ? recent
            .map(function (r) {
              return (
                "<tr>" +
                "<td>" + safeText(formatDateTime(r.created_at)) + "</td>" +
                "<td>" + safeText(r.full_name) + "</td>" +
                "<td>" + safeText(r.email) + "</td>" +
                "<td>" + safeText(r.style_name) + "</td>" +
                "<td>" + safeText(money(r.estimated_total)) + "</td>" +
                "<td>" + safeText(r.source) + "</td>" +
                "</tr>"
              );
            })
            .join("")
        : '<tr><td colspan="6">No recent bookings.</td></tr>';
    }
  }

  function renderCalendar(allRows) {
    if (!calendarEl || !monthEl) return;

    var monthVal = monthEl.value;
    var now = new Date();
    var year = now.getFullYear();
    var month = now.getMonth();
    if (monthVal && /^\d{4}-\d{2}$/.test(monthVal)) {
      year = Number(monthVal.slice(0, 4));
      month = Number(monthVal.slice(5, 7)) - 1;
    }
    var first = new Date(year, month, 1);
    var start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    var end = addDays(start, 41);

    var byDate = new Map();
    allRows.forEach(function (r) {
      if (!r.appointment_date) return;
      byDate.set(r.appointment_date, (byDate.get(r.appointment_date) || 0) + 1);
    });

    var cells = [];
    for (var d = new Date(start); d <= end; d = addDays(d, 1)) {
      var iso = d.toISOString().slice(0, 10);
      var inMonth = d.getMonth() === month;
      var count = byDate.get(iso) || 0;
      cells.push(
        '<div class="admin-cal-cell' +
          (inMonth ? "" : " is-out") +
          '">' +
          '<div class="admin-cal-cell__day">' +
          d.getDate() +
          "</div>" +
          '<div class="admin-cal-cell__count">' +
          (count ? count + " bookings" : "—") +
          "</div>" +
          "</div>",
      );
    }

    calendarEl.innerHTML =
      '<div class="admin-cal-head">' +
      safeText(first.toLocaleDateString("en-US", { month: "long", year: "numeric" })) +
      "</div>" +
      '<div class="admin-cal-weekdays"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>' +
      '<div class="admin-cal-grid">' +
      cells.join("") +
      "</div>";
  }

  function filterByRange(rows) {
    var days = parseRangeDays();
    if (!days) return rows.slice();
    var cutoff = startOfToday();
    cutoff.setDate(cutoff.getDate() - days);
    return rows.filter(function (r) {
      return r.created_at && r.created_at >= cutoff;
    });
  }

  async function fetchBookings() {
    var sb = window.hairbymypovSupabaseClient;
    if (!sb) return readLocalBookings();

    var all = [];
    var page = 0;
    var pageSize = 1000;
    while (true) {
      var from = page * pageSize;
      var to = from + pageSize - 1;
      var res = await sb
        .from("bookings")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, to);

      if (res.error) throw res.error;
      var rows = res.data || [];
      all = all.concat(rows);
      if (rows.length < pageSize) break;
      page += 1;
      if (page > 9) break;
    }
    return all.map(normalizeRow);
  }

  function readLocalBookings() {
    try {
      var raw = localStorage.getItem(LOCAL_BOOKINGS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list.map(normalizeRow);
    } catch (e) {
      return [];
    }
  }

  async function refreshDashboard() {
    if (loadingEl) loadingEl.hidden = false;
    if (errorEl) errorEl.hidden = true;

    try {
      var allRows = await fetchBookings();
      var scopedRows = filterByRange(allRows);
      var usingSupabase = !!window.hairbymypovSupabaseClient;

      if (loadingEl) {
        loadingEl.hidden = false;
        loadingEl.textContent = usingSupabase
          ? "Loaded live Supabase booking metrics."
          : "Supabase not configured. Showing locally saved bookings on this browser.";
      }

      renderKpis(allRows, scopedRows);

      var services = countBy(scopedRows, function (r) { return r.style_name; })
        .sort(function (a, b) { return b.count - a.count; })
        .slice(0, 8);
      renderBarList(servicesEl, services, { showRevenue: true });

      var clients = countBy(scopedRows, function (r) { return r.full_name + " (" + r.email + ")"; })
        .sort(function (a, b) { return b.total - a.total; })
        .slice(0, 8);
      renderBarList(clientsEl, clients, { showRevenue: true });

      var dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      var dayCounts = dayNames.map(function (d) { return [d, 0]; });
      scopedRows.forEach(function (r) {
        if (!r.appointmentDateObj) return;
        dayCounts[r.appointmentDateObj.getDay()][1] += 1;
      });
      renderSimpleCounts(daysEl, "Appointment day distribution", dayCounts);

      var optionCounts = [
        ["Human hair", scopedRows.filter(function (r) { return r.hair_option === "human"; }).length],
        ["Synthetic hair", scopedRows.filter(function (r) { return r.hair_option === "synthetic"; }).length],
        ["Long length", scopedRows.filter(function (r) { return r.hair_length === "long"; }).length],
        ["Medium length", scopedRows.filter(function (r) { return r.hair_length === "medium"; }).length],
        ["Pre-wash add-on", scopedRows.filter(function (r) { return r.prewash === "professional"; }).length],
      ];
      renderSimpleCounts(optionsEl, "Add-ons and options", optionCounts);

      renderTables(allRows);
      renderCalendar(allRows);

      if (loadingEl && usingSupabase) loadingEl.hidden = true;
    } catch (err) {
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) {
        var msg = err && err.message ? err.message : String(err || "Unknown error");
        errorEl.hidden = false;
        errorEl.textContent =
          "Could not load admin data. " +
          msg +
          " If this is an RLS error, add a SELECT policy for admins in Supabase.";
      }
    }
  }

  function unlockDashboard() {
    document.body.classList.add("admin-unlocked");
    if (gate) gate.hidden = true;
    refreshDashboard();
  }

  function passcodeFromQuery() {
    var params = new URLSearchParams(window.location.search);
    return params.get("code") || "";
  }

  function initGate() {
    if (!gateForm || !gateInput) {
      unlockDashboard();
      return;
    }

    var queryCode = passcodeFromQuery();
    if (queryCode === ACCESS_CODE) {
      unlockDashboard();
      return;
    }

    gateInput.focus();
    gateForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (gateInput.value === ACCESS_CODE) {
        if (gateError) gateError.textContent = "";
        unlockDashboard();
      } else if (gateError) {
        gateError.textContent = "Incorrect code.";
      }
    });
  }

  function initControls() {
    var now = new Date();
    if (monthEl) monthEl.value = now.toISOString().slice(0, 7);
    if (refreshBtn) refreshBtn.addEventListener("click", refreshDashboard);
    if (rangeEl) rangeEl.addEventListener("change", refreshDashboard);
    if (monthEl) monthEl.addEventListener("change", refreshDashboard);
  }

  initControls();
  initGate();
})();
