(() => {
  const { api, h, $ } = window.SB;
  const say = (t, err = false) => { const e = $("adminLoginMessage"); e.textContent = t; e.classList.toggle("error", err); };
  const show = on => { $("adminLoginPanel").classList.toggle("hidden", on); $("adminPanel").classList.toggle("hidden", !on); };
  const date = iso => iso ? new Date(iso).toLocaleDateString() : "-";

  async function load() {
    const d = await api("/api/admin/overview", { admin: true });
    $("adminTotal").textContent = d.total; $("adminAverage").textContent = d.average_readiness + "%"; $("adminActive").textContent = d.active_week;
    $("adminTop").textContent = Object.entries(d.careers).sort((a, b) => b[1] - a[1])[0]?.[0] || "-";
    const body = $("adminStudents"); body.replaceChildren();
    d.students.forEach(s => body.append(h("tr", "", [s.name, s.email, s.career || "Not chosen", (s.readiness || 0) + "%", s.hours + "h", date(s.last_active), date(s.created_at)].map(v => h("td", "", v)))));
    $("adminDataMessage").textContent = d.students.length ? `${d.students.length} student(s).` : "No students have registered yet.";
  }
  if (sessionStorage.getItem("sb_admin")) { show(true); load().catch(() => { sessionStorage.removeItem("sb_admin"); show(false); }); }

  $("adminLoginForm").addEventListener("submit", async e => {
    e.preventDefault(); const btn = e.currentTarget.querySelector("button"); btn.disabled = true; btn.textContent = "Signing in…";
    try {
      const d = await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password: $("adminPassword").value }) });
      sessionStorage.setItem("sb_admin", d.token); $("adminPassword").value = ""; say(""); show(true); await load();
    } catch (err) { say(err.message, true); } finally { btn.disabled = false; btn.textContent = "Sign in"; }
  });
  $("adminLogout").addEventListener("click", () => { sessionStorage.removeItem("sb_admin"); show(false); say("You have been logged out."); });
})();
