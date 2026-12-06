// SkillBridge AI - student app. Change the API address here ONLY (admin.js reuses it).
// Local testing: "http://127.0.0.1:5000"
window.SKILLBRIDGE_API = "https://skillbridge-ai-backend-8mgh.onrender.com";
const API = window.SKILLBRIDGE_API;
const $ = id => document.getElementById(id);
const state = { token: localStorage.getItem("sb_token"), dash: null, careers: [], open: new Set() };

function h(tag, cls, ...kids) {
  const n = document.createElement(tag); if (cls) n.className = cls;
  kids.flat().forEach(k => k != null && n.append(k.nodeType ? k : document.createTextNode(k)));
  return n;
}
function toast(msg, error = false) {
  const t = $("toast"); t.textContent = msg; t.classList.toggle("error", error); t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 4500);
}
async function api(path, opts = {}) {
  const tok = opts.admin ? sessionStorage.getItem("sb_admin") : state.token;
  const isForm = opts.body instanceof FormData;
  const headers = { ...(isForm ? {} : { "Content-Type": "application/json" }), ...(tok ? { Authorization: `Bearer ${tok}` } : {}) };
  let r;
  try { r = await fetch(API + path, { method: opts.method || "GET", headers, body: opts.body }); }
  catch (_) { throw new Error("Cannot reach the server. It may be waking up, so try again in a minute."); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(data.error || "Request failed"); e.status = r.status; throw e; }
  return data;
}
window.SB = { api, h, toast, $ };

// ---------- navigation ----------
const PROTECTED = ["dashboard", "path", "resume", "profile"];
function showPage(name) {
  if (PROTECTED.includes(name) && !state.token) { toast("Log in or create an account first."); name = "auth"; }
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === name));
  document.querySelectorAll(".navbar nav [data-page]").forEach(l => l.classList.toggle("active", l.dataset.page === name));
  if (["dashboard", "path"].includes(name)) loadDash().then(() => name === "dashboard" ? renderDash() : renderPath());
  if (name === "profile") fillProfile();
  if (name === "resume") fillResumeCareers();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
window.showPage = showPage;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-page]"); if (!b) return;
  e.preventDefault();
  if (b.id === "navAuth" && state.token) return logout();
  showPage(b.dataset.page);
});
function setAuthUI() { const b = $("navAuth"); b.textContent = state.token ? "Log out" : "Log in"; b.className = "btn " + (state.token ? "btn-secondary" : "btn-primary"); }
function logout() { state.token = null; state.dash = null; localStorage.removeItem("sb_token"); setAuthUI(); toast("You have been logged out."); showPage("home"); }
function sessionExpired(e) { if (e.status === 401) { logout(); return true; } return false; }

// ---------- auth ----------
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === t));
  $("loginForm").classList.toggle("hidden", t.dataset.tab !== "login"); $("registerForm").classList.toggle("hidden", t.dataset.tab !== "register");
}));
async function authSubmit(e, path, body, msgId) {
  e.preventDefault(); const btn = e.currentTarget.querySelector("button[type=submit]"), label = btn.textContent;
  btn.disabled = true; btn.textContent = "Please wait…"; $(msgId).textContent = ""; $(msgId).classList.remove("error");
  try {
    const d = await api(path, { method: "POST", body: JSON.stringify(body) });
    state.token = d.token; localStorage.setItem("sb_token", d.token); setAuthUI(); e.target.reset();
    await loadDash(); showPage(state.dash.user.career ? "dashboard" : "profile");
  } catch (err) { $(msgId).textContent = err.message; $(msgId).classList.add("error"); }
  finally { btn.disabled = false; btn.textContent = label; }
}
$("loginForm").addEventListener("submit", e => authSubmit(e, "/api/auth/login", { email: $("loginEmail").value, password: $("loginPassword").value }, "loginMsg"));
$("registerForm").addEventListener("submit", e => authSubmit(e, "/api/auth/register", { name: $("regName").value, email: $("regEmail").value, password: $("regPassword").value }, "registerMsg"));

// ---------- data ----------
async function loadDash() {
  if (!state.token) return;
  try { state.dash = await api("/api/dashboard"); } catch (e) { if (!sessionExpired(e)) toast(e.message, true); }
}
async function loadCareers() {
  try { state.careers = (await api("/api/careers")).careers; } catch (_) { return; }
  const cards = $("careerCards"); cards.replaceChildren();
  state.careers.forEach(c => cards.append(h("div", "feature-card career-card", h("h3", "", c.name), h("p", "muted", c.summary),
    h("div", "chips", c.skills.slice(0, 5).map(s => h("span", "chip", s)), c.skills.length > 5 ? h("span", "chip", `+${c.skills.length - 5} more`) : null))));
  ["career", "resumeCareer"].forEach(id => { const s = $(id); const keep = s.value; s.replaceChildren(...(id === "career" ? [h("option", "", "Select career")] : []));
    s.firstChild && (s.firstChild.value = ""); state.careers.forEach(c => s.append(h("option", "", c.name))); s.value = keep; });
}

// ---------- profile ----------
function fillProfile() {
  const u = state.dash?.user; if (!u) return loadDash().then(fillProfile);
  $("name").value = u.name; $("degree").value = u.degree || ""; $("year").value = u.year || "";
  $("career").value = u.career || ""; $("weekly").value = u.weekly_hours; $("skills").value = u.skills.join(", ");
}
$("profileForm").addEventListener("submit", async e => {
  e.preventDefault(); const btn = e.currentTarget.querySelector("button"); btn.disabled = true; btn.textContent = "Saving…";
  try {
    await api("/api/me/profile", { method: "PUT", body: JSON.stringify({ name: $("name").value, degree: $("degree").value, year: $("year").value,
      career: $("career").value, weekly_hours: $("weekly").value, skills: $("skills").value.split(",").map(s => s.trim()).filter(Boolean) }) });
    toast("Profile saved. Your path is ready."); await loadDash(); showPage("path");
  } catch (err) { if (!sessionExpired(err)) toast(err.message, true); }
  finally { btn.disabled = false; btn.textContent = "Save and build my path"; }
});

// ---------- dashboard / report ----------
const fmtDate = iso => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
function renderDash() {
  const d = state.dash; if (!d) return;
  $("welcomeText").textContent = `Hi ${d.user.name.split(" ")[0]}, here is your progress`;
  $("emptyDashboard").classList.toggle("hidden", !!d.report); $("dashboardContent").classList.toggle("hidden", !d.report);
  $("careerLine").textContent = d.career ? `Target: ${d.career.name}` : "";
  if (!d.report) return;
  const r = d.report;
  $("ring").style.setProperty("--p", r.readiness); $("ringText").textContent = r.readiness + "%";
  $("paceTitle").textContent = r.done === r.total ? "You are job-ready on paper. Now build and apply." : r.eta_weeks ? `About ${r.eta_weeks} week${r.eta_weeks > 1 ? "s" : ""} to go at ${r.weekly_target}h a week` : "Keep going";
  $("paceText").textContent = r.pace;
  const ns = $("nextStep"); ns.replaceChildren();
  if (r.next_skill) { const b = h("button", "btn btn-primary btn-small", "Open"); b.onclick = () => { state.open.add(r.next_skill); showPage("path"); };
    ns.append("Next skill: ", h("strong", "", r.next_skill), b); } else ns.append("All skills complete.");
  $("sDone").textContent = `${r.done} / ${r.total}`; $("sHours").textContent = r.hours_total + "h"; $("sStreak").textContent = r.streak; $("sEta").textContent = r.eta_weeks;
  $("weekNote").textContent = `${r.this_week}h this week, goal ${r.weekly_target}h`;
  const max = Math.max(...r.week.map(w => w.hours), 1), chart = $("weekChart"); chart.replaceChildren();
  r.week.forEach(w => { const i = h("i"); i.style.height = (w.hours / max * 100) + "%";
    chart.append(h("div", "bar" + (w.hours ? "" : " zero"), w.hours ? w.hours + "h" : "", i, new Date(w.date).toLocaleDateString(undefined, { weekday: "short" }))); });
  const pb = $("phaseBars"); pb.replaceChildren();
  r.phases.forEach(p => { const f = h("div"); f.style.width = (p.done / p.total * 100) + "%"; f.style.background = "var(--teal)";
    pb.append(h("div", "phase-row", h("div", "skill-result-header", h("span", "", p.phase), h("span", "muted", `${p.done}/${p.total}`)), h("div", "progress", f))); });
  const tl = $("timeline"); tl.replaceChildren();
  if (!r.events.length) tl.append(h("li", "", "Nothing yet. Log your first study session on the Learning path page."));
  r.events.forEach(e => tl.append(h("li", "", h("time", "", fmtDate(e.date)), e.text)));
  const sc = $("similarCareers"); sc.replaceChildren();
  r.similar_careers.length ? r.similar_careers.forEach(c => sc.append(h("div", "similar", h("span", "", c.career), h("span", "matched", c.score + "% match")))) : sc.append(h("p", "muted", "Add skills to your profile to see matches."));
}

// ---------- learning path ----------
function renderPath() {
  const d = state.dash; if (!d) return;
  $("emptyPath").classList.toggle("hidden", !!d.plan); $("pathContent").classList.toggle("hidden", !d.plan);
  if (!d.plan) return;
  const done = d.plan.filter(s => s.status === "done").length, pct = Math.round(done / d.plan.length * 100);
  $("pathTitle").textContent = `${d.career.name} learning path`; $("pathSummary").textContent = d.career.summary;
  $("pathBar").style.width = pct + "%"; $("pathCount").textContent = `${done} of ${d.plan.length} skills done (${pct}%)`; $("pathRoadmap").href = d.career.roadmap;
  const list = $("phaseList"); list.replaceChildren();
  [...new Set(d.plan.map(s => s.phase))].forEach(phase => {
    const skills = d.plan.filter(s => s.phase === phase);
    list.append(h("div", "phase-title", h("h3", "", phase), h("span", "", `${skills.filter(s => s.status === "done").length} of ${skills.length} done`)));
    skills.forEach(s => list.append(skillCard(s, d.user.career)));
  });
  const pl = $("projectList"); pl.replaceChildren(...d.career.projects.map(p => h("li", "", p)));
}
function skillCard(s) {
  const det = h("details", "skill-card " + s.status); det.open = state.open.has(s.name);
  det.addEventListener("toggle", () => det.open ? state.open.add(s.name) : state.open.delete(s.name));
  const sel = h("select", "status-select"); sel.setAttribute("aria-label", `Status of ${s.name}`);
  [["todo", "To learn"], ["learning", "Learning"], ["done", "Done"]].forEach(([v, t]) => { const o = h("option", "", t); o.value = v; sel.append(o); }); sel.value = s.status;
  sel.addEventListener("click", e => e.stopPropagation());
  sel.addEventListener("change", async () => { try { await api("/api/progress", { method: "POST", body: JSON.stringify({ skill: s.name, status: sel.value }) }); await loadDash(); renderPath(); } catch (e) { toast(e.message, true); } });
  det.append(h("summary", "", h("h3", "", `${s.order}. ${s.name}`), h("small", "", `~${s.hours}h${s.logged ? `, ${s.logged}h logged` : ""}${s.known ? ", from your profile" : ""}`), sel));
  const res = h("ul", "res-list");
  s.resources.forEach(r => {
    if (r.type === "ai") { const b = h("button", "btn btn-secondary btn-small", "Copy prompt"); b.type = "button";
      b.onclick = async () => { try { await navigator.clipboard.writeText(r.prompt); toast("Prompt copied. Paste it into Claude, ChatGPT or Gemini."); } catch (_) { toast("Copy failed. Select the text and copy it.", true); } };
      res.append(h("li", "", h("span", "res-tag ai", "AI"), r.title, b)); }
    else { const a = h("a", "link", r.title); a.href = r.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      res.append(h("li", "", h("span", "res-tag " + r.type, r.type === "video" ? "YouTube" : "Website"), a)); }
  });
  const hrs = h("input", "hrs"); Object.assign(hrs, { type: "number", min: "0.25", max: "24", step: "0.25", placeholder: "Hours" }); hrs.setAttribute("aria-label", "Hours studied");
  const note = h("input", "note"); Object.assign(note, { type: "text", maxLength: 300, placeholder: "What did you learn? (optional)" }); note.setAttribute("aria-label", "Study note");
  const go = h("button", "btn btn-primary btn-small", "Log study time"); go.type = "button";
  go.onclick = async () => { go.disabled = true; try { await api("/api/log", { method: "POST", body: JSON.stringify({ skill: s.name, hours: hrs.value, note: note.value }) }); toast(`Logged ${hrs.value}h on ${s.name}.`); await loadDash(); renderPath(); } catch (e) { toast(e.message, true); go.disabled = false; } };
  det.append(h("div", "skill-body", h("p", "", s.desc), res, h("div", "log-form", hrs, note, go)));
  return det;
}

// ---------- resume ----------
function fillResumeCareers() { if (!$("resumeCareer").value && state.dash?.user.career) $("resumeCareer").value = state.dash.user.career; }
$("resumeForm").addEventListener("submit", async e => {
  e.preventDefault(); const file = $("resumeFile").files[0], out = $("resumeResult"); if (!file) return;
  if (file.size > 5 * 1024 * 1024) return toast("File is larger than 5 MB.", true);
  const btn = e.currentTarget.querySelector("button"); btn.disabled = true; btn.textContent = "Analyzing…";
  const fd = new FormData(); fd.append("resume", file); fd.append("career", $("resumeCareer").value);
  try {
    const r = await api("/api/resume", { method: "POST", body: fd }); out.replaceChildren(); out.classList.remove("hidden");
    const score = (label, v) => h("div", "stat-card", h("small", "", label), h("h3", "", v + "%"));
    const chips = h("div", "chips"); r.detected_skills.length ? r.detected_skills.forEach(s => chips.append(h("span", "chip " + (r.matched_skills.includes(s) ? "known" : "gap"), s))) : chips.append(h("p", "muted", "No supported skill keywords found."));
    const checks = h("ul", "check-list"); r.checks.forEach(c => checks.append(h("li", c.ok ? "ok" : "no", (c.ok ? "✓ " : "✗ ") + c.label)));
    const panel = h("div", "panel mt", h("h3", "", `Skills found (${r.word_count} words)`), h("p", "muted", `Green chips are required for ${r.career}.`), chips,
      h("h3", "mt", "Resume checklist"), checks, h("h3", "mt", "What to improve"), h("ul", "plain", r.tips.length ? r.tips.map(t => h("li", "", t)) : [h("li", "", "Looks strong. Keep it to one page and tailor it to each job.")]));
    const add = h("button", "btn btn-primary mt", "Add detected skills to my profile"); add.onclick = async () => {
      const merged = [...new Set([...(state.dash?.user.skills || []), ...r.detected_skills])];
      try { await api("/api/me/profile", { method: "PUT", body: JSON.stringify({ skills: merged }) }); await loadDash(); toast("Skills added to your profile and path."); } catch (err) { toast(err.message, true); } };
    out.append(h("div", "score-row", score("Skill match for " + r.career, r.readiness), score("Resume completeness", r.ats_score)), panel, add, h("p", "muted mt", r.note));
  } catch (err) { if (!sessionExpired(err)) { out.classList.remove("hidden"); out.replaceChildren(h("p", "admin-message error", err.message)); } }
  finally { btn.disabled = false; btn.textContent = "Analyze resume"; }
});

// ---------- init ----------
setAuthUI(); loadCareers();
if (state.token) loadDash().then(() => { if (state.dash) fillResumeCareers(); });
