"""SkillBridge AI - Flask API (student accounts, learning paths, progress reports, resume analyzer)"""
import hmac, os, re, time
from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import Flask, jsonify, request, g
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from werkzeug.security import check_password_hash, generate_password_hash
from data import LIB, CAREERS, ALIASES, resources

app = Flask(__name__)
ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://127.0.0.1:5500").rstrip("/")
db_url = os.environ.get("DATABASE_URL", "sqlite:///skillbridge.db")
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql://", 1)
app.config.update(SECRET_KEY=os.environ.get("SECRET_KEY", "dev-only-change-me"), SQLALCHEMY_DATABASE_URI=db_url,
                  SQLALCHEMY_ENGINE_OPTIONS={"pool_pre_ping": True}, MAX_CONTENT_LENGTH=5 * 1024 * 1024)
CORS(app, origins=[ORIGIN], allow_headers=["Content-Type", "Authorization"])
db = SQLAlchemy(app)
ser = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="skillbridge-auth")
now = lambda: datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "students"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(300), nullable=False)
    degree = db.Column(db.String(120), default="")
    year = db.Column(db.String(30), default="")
    career = db.Column(db.String(80), default="")
    skills = db.Column(db.Text, default="")
    weekly_hours = db.Column(db.Integer, default=8)
    readiness = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=now)


class Progress(db.Model):
    __tablename__ = "progress"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("students.id"), index=True, nullable=False)
    skill = db.Column(db.String(60), nullable=False)
    status = db.Column(db.String(12), default="todo")
    done_at = db.Column(db.DateTime)
    __table_args__ = (db.UniqueConstraint("user_id", "skill"),)


class StudyLog(db.Model):
    __tablename__ = "study_logs"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("students.id"), index=True, nullable=False)
    skill = db.Column(db.String(60), nullable=False)
    hours = db.Column(db.Float, nullable=False)
    note = db.Column(db.String(300), default="")
    created_at = db.Column(db.DateTime, default=now, index=True)


with app.app_context():
    db.create_all()

# ---------- skills / recommender ----------
CANON = {s.lower(): s for s in LIB}
def canon(s):
    k = re.sub(r"\s+", " ", str(s).strip().lower())
    return CANON.get(ALIASES.get(k, k), k)

_names = list(CAREERS)
_vec = TfidfVectorizer(token_pattern=r"[^,]+")
_mat = _vec.fit_transform([", ".join(s for s, _ in CAREERS[n]["skills"]) for n in _names])
def recommend(skills):
    if not skills: return []
    sims = cosine_similarity(_vec.transform([", ".join(s.lower() for s in skills)]), _mat)[0]
    return [{"career": n, "score": round(float(v) * 100)} for n, v in sorted(zip(_names, sims), key=lambda x: -x[1])[:3] if v > 0]

def skill_list(u): return [s.strip() for s in (u.skills or "").split(",") if s.strip()]

# ---------- auth ----------
def token_for(role, uid=0): return ser.dumps({"role": role, "id": uid})

def auth(role="student"):
    def deco(f):
        @wraps(f)
        def wrapper(*a, **k):
            tok = request.headers.get("Authorization", "")[7:]
            try: data = ser.loads(tok, max_age=8 * 3600 if role == "admin" else 14 * 86400)
            except (BadSignature, SignatureExpired): return jsonify(error="Please log in again."), 401
            if data.get("role") != role: return jsonify(error="Not allowed."), 401
            if role == "student":
                g.user = db.session.get(User, data["id"])
                if not g.user: return jsonify(error="Account not found."), 401
            return f(*a, **k)
        return wrapper
    return deco

_fails = {}
def throttled(key):
    n, until = _fails.get(key, (0, 0)); return n >= 5 and time.time() < until
def fail(key): n, _ = _fails.get(key, (0, 0)); _fails[key] = (n + 1, time.time() + 300)
def ip(): return request.headers.get("X-Forwarded-For", request.remote_addr or "").split(",")[0].strip()

def user_dict(u):
    return dict(id=u.id, name=u.name, email=u.email, degree=u.degree, year=u.year, career=u.career,
                skills=skill_list(u), weekly_hours=u.weekly_hours, readiness=u.readiness)

# ---------- plan + report ----------
def build_plan(u):
    spec = CAREERS[u.career]
    declared = {canon(s) for s in skill_list(u)}
    prog = {p.skill: p for p in Progress.query.filter_by(user_id=u.id)}
    logged = dict(db.session.query(StudyLog.skill, db.func.sum(StudyLog.hours)).filter_by(user_id=u.id).group_by(StudyLog.skill))
    out = []
    for i, (name, phase) in enumerate(spec["skills"], 1):
        p = prog.get(name); known = p is None and name in declared
        out.append(dict(name=name, phase=phase, order=i, hours=LIB[name][0], desc=LIB[name][1],
                        status=p.status if p else ("done" if known else "todo"), known=known,
                        logged=round(float(logged.get(name, 0)), 1), resources=resources(name, u.career)))
    return out

def make_report(u, plan):
    total = len(plan); done = [s for s in plan if s["status"] == "done"]; learning = [s for s in plan if s["status"] == "learning"]
    readiness = round((len(done) + 0.5 * len(learning)) / total * 100)
    logs = StudyLog.query.filter_by(user_id=u.id).order_by(StudyLog.created_at.desc()).all()
    today = now().date(); by_day = {}
    for l in logs: by_day[l.created_at.date()] = by_day.get(l.created_at.date(), 0) + l.hours
    week = [dict(date=(today - timedelta(days=i)).isoformat(), hours=round(by_day.get(today - timedelta(days=i), 0), 1)) for i in range(6, -1, -1)]
    d = today if today in by_day else today - timedelta(days=1); streak = 0
    while d in by_day: streak += 1; d -= timedelta(days=1)
    remaining = sum(s["hours"] * (0.5 if s["status"] == "learning" else 1) for s in plan if s["status"] != "done")
    target = max(u.weekly_hours or 8, 1); this_week = round(sum(w["hours"] for w in week), 1)
    phases = {}
    for s in plan:
        p = phases.setdefault(s["phase"], dict(phase=s["phase"], total=0, done=0)); p["total"] += 1; p["done"] += s["status"] == "done"
    events = [dict(date=l.created_at.isoformat(), text=f"Studied {l.skill} for {l.hours:g}h" + (f": {l.note}" if l.note else "")) for l in logs[:10]]
    for p in Progress.query.filter_by(user_id=u.id, status="done"):
        if p.done_at: events.append(dict(date=p.done_at.isoformat(), text=f"Completed {p.skill}"))
    events = sorted(events, key=lambda e: e["date"], reverse=True)[:10]
    nxt = next((s for s in plan if s["status"] == "learning"), None) or next((s for s in plan if s["status"] == "todo"), None)
    pace = "Start by logging your first study session." if not logs else (
        "On track this week." if this_week >= target else f"{round(target - this_week, 1)}h behind your {target}h weekly goal.")
    return dict(readiness=readiness, done=len(done), learning=len(learning), total=total,
                hours_total=round(sum(l.hours for l in logs), 1), this_week=this_week, weekly_target=target, week=week,
                streak=streak, remaining_hours=round(remaining), eta_weeks=-(-round(remaining) // target) if remaining else 0,
                phases=list(phases.values()), events=events, next_skill=nxt["name"] if nxt else None, pace=pace,
                similar_careers=recommend(skill_list(u)))

def refresh(u):
    if u.career in CAREERS: u.readiness = make_report(u, build_plan(u))["readiness"]
    else: u.readiness = 0
    db.session.commit()

# ---------- routes ----------
@app.get("/")
@app.get("/api/health")
def health(): return jsonify(status="ok", service="SkillBridge AI")

@app.get("/api/careers")
def careers():
    return jsonify(careers=[dict(name=n, summary=c["summary"], skills=[s for s, _ in c["skills"]]) for n, c in CAREERS.items()])

@app.post("/api/auth/register")
def register():
    d = request.get_json(silent=True) or {}
    name, email, pw = str(d.get("name", "")).strip()[:120], str(d.get("email", "")).strip().lower()[:160], str(d.get("password", ""))
    if not name or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email): return jsonify(error="Enter your name and a valid email."), 400
    if len(pw) < 8: return jsonify(error="Password must be at least 8 characters."), 400
    if User.query.filter_by(email=email).first(): return jsonify(error="An account with this email already exists. Log in instead."), 409
    u = User(name=name, email=email, password_hash=generate_password_hash(pw)); db.session.add(u); db.session.commit()
    return jsonify(token=token_for("student", u.id), user=user_dict(u)), 201

@app.post("/api/auth/login")
def login():
    d = request.get_json(silent=True) or {}; email = str(d.get("email", "")).strip().lower(); key = ip() + email
    if throttled(key): return jsonify(error="Too many attempts. Try again in a few minutes."), 429
    u = User.query.filter_by(email=email).first()
    if not u or not check_password_hash(u.password_hash, str(d.get("password", ""))): fail(key); return jsonify(error="Incorrect email or password."), 401
    _fails.pop(key, None)
    return jsonify(token=token_for("student", u.id), user=user_dict(u))

@app.put("/api/me/profile")
@auth()
def update_profile():
    d, u = request.get_json(silent=True) or {}, g.user
    if "name" in d and str(d["name"]).strip(): u.name = str(d["name"]).strip()[:120]
    if "degree" in d: u.degree = str(d["degree"]).strip()[:120]
    if "year" in d: u.year = str(d["year"]).strip()[:30]
    if d.get("career") in CAREERS: u.career = d["career"]
    if "skills" in d and isinstance(d["skills"], list):
        u.skills = ", ".join(dict.fromkeys(str(s).strip()[:60] for s in d["skills"] if str(s).strip()))[:2000]
    if "weekly_hours" in d:
        try: u.weekly_hours = min(max(int(d["weekly_hours"]), 1), 80)
        except (TypeError, ValueError): return jsonify(error="Weekly hours must be a number."), 400
    refresh(u); return jsonify(user=user_dict(u))

@app.get("/api/dashboard")
@auth()
def dashboard():
    u = g.user
    if u.career not in CAREERS: return jsonify(user=user_dict(u), plan=None, report=None)
    plan = build_plan(u); c = CAREERS[u.career]
    return jsonify(user=user_dict(u), plan=plan, report=make_report(u, plan),
                   career=dict(name=u.career, summary=c["summary"], roadmap=c["roadmap"], projects=c["projects"]))

@app.post("/api/progress")
@auth()
def set_progress():
    d, u = request.get_json(silent=True) or {}, g.user
    if u.career not in CAREERS or d.get("skill") not in [s for s, _ in CAREERS[u.career]] or d.get("status") not in ("todo", "learning", "done"):
        return jsonify(error="Invalid skill or status."), 400
    p = Progress.query.filter_by(user_id=u.id, skill=d["skill"]).first() or Progress(user_id=u.id, skill=d["skill"])
    p.status = d["status"]; p.done_at = now() if d["status"] == "done" else None
    db.session.add(p); db.session.commit(); refresh(u); return jsonify(ok=True)

@app.post("/api/log")
@auth()
def log_study():
    d, u = request.get_json(silent=True) or {}, g.user
    try: hours = round(float(d.get("hours")), 2)
    except (TypeError, ValueError): return jsonify(error="Enter the hours you studied."), 400
    if not 0.25 <= hours <= 24 or d.get("skill") not in LIB: return jsonify(error="Hours must be between 0.25 and 24."), 400
    db.session.add(StudyLog(user_id=u.id, skill=d["skill"], hours=hours, note=str(d.get("note", "")).strip()[:300]))
    p = Progress.query.filter_by(user_id=u.id, skill=d["skill"]).first()
    if not p and d["skill"] not in {canon(s) for s in skill_list(u)}: db.session.add(Progress(user_id=u.id, skill=d["skill"], status="learning"))
    elif p and p.status == "todo": p.status = "learning"
    db.session.commit(); refresh(u); return jsonify(ok=True)

@app.post("/api/resume")
@auth()
def resume():
    from pypdf import PdfReader
    u, f = g.user, request.files.get("resume"); career = request.form.get("career") or u.career
    if not f or career not in CAREERS: return jsonify(error="Choose a PDF and a target career."), 400
    if not f.filename.lower().endswith(".pdf"): return jsonify(error="Only PDF files are supported."), 400
    try: raw = " ".join((p.extract_text() or "") for p in PdfReader(f.stream).pages)
    except Exception: return jsonify(error="Could not read this PDF. It may be corrupted or password protected."), 400
    if len(raw.strip()) < 30: return jsonify(error="No selectable text found. Scanned PDFs need OCR, which isn't supported."), 400
    text = raw.lower(); terms = {s: [s.lower()] for s in LIB if s not in ("Projects", "Interview Prep")}
    for a, c in ALIASES.items():
        if CANON.get(c) in terms: terms[CANON[c]].append(a)
    found = sorted(s for s, ts in terms.items() if any(re.search(r"(?<![a-z0-9+])" + re.escape(t) + r"(?![a-z0-9+])", text) for t in ts))
    required = [s for s, _ in CAREERS[career]["skills"] if s not in ("Projects", "Interview Prep")]
    matched, missing = [s for s in required if s in found], [s for s in required if s not in found]
    words = len(text.split())
    checks = [("Email address", bool(re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", text))), ("Phone number", bool(re.search(r"\+?\d[\d\s().-]{8,}\d", text))),
              ("Education section", "education" in text), ("Skills section", "skills" in text),
              ("Projects section", "project" in text), ("Experience or internship", bool(re.search(r"experience|internship|intern\b", text))),
              ("Measurable results (numbers or %)", bool(re.search(r"\d+\s?%|\b\d{2,}\+?\b", text))), ("Sensible length (150-900 words)", 150 <= words <= 900)]
    tips = [f"Add: {n.lower()}." for n, ok in checks if not ok] + [f"Add {s} to your resume if you know it, or learn it next." for s in missing[:3]]
    return jsonify(detected_skills=found, matched_skills=matched, missing_skills=missing, career=career,
                   readiness=round(len(matched) / len(required) * 100), ats_score=round(sum(ok for _, ok in checks) / len(checks) * 100),
                   checks=[dict(label=n, ok=ok) for n, ok in checks], tips=tips, word_count=words,
                   note="Your PDF was analyzed in memory and not stored.")

# ---------- admin ----------
@app.post("/api/admin/login")
def admin_login():
    if throttled(ip()): return jsonify(error="Too many attempts. Try again in a few minutes."), 429
    pw = (request.get_json(silent=True) or {}).get("password", ""); h = os.environ.get("ADMIN_PASSWORD_HASH"); p = os.environ.get("ADMIN_PASSWORD")
    ok = isinstance(pw, str) and ((h and check_password_hash(h, pw)) or (not h and p and hmac.compare_digest(p.encode(), pw.encode())))
    if not ok: fail(ip()); return jsonify(error="Incorrect password."), 401
    _fails.pop(ip(), None); return jsonify(token=token_for("admin"))

@app.get("/api/admin/overview")
@auth("admin")
def admin_overview():
    users = User.query.order_by(User.created_at.desc()).limit(500).all()
    hrs = dict(db.session.query(StudyLog.user_id, db.func.sum(StudyLog.hours)).group_by(StudyLog.user_id))
    last = dict(db.session.query(StudyLog.user_id, db.func.max(StudyLog.created_at)).group_by(StudyLog.user_id))
    week_ago = now().replace(tzinfo=None) - timedelta(days=7)
    mix = {}
    for u in users: mix[u.career or "Not chosen"] = mix.get(u.career or "Not chosen", 0) + 1
    return jsonify(total=len(users), average_readiness=round(sum(u.readiness or 0 for u in users) / len(users)) if users else 0,
                   active_week=sum(1 for t in last.values() if t.replace(tzinfo=None) >= week_ago), careers=mix,
                   students=[dict(name=u.name, email=u.email, degree=u.degree, year=u.year, career=u.career, readiness=u.readiness,
                                  hours=round(float(hrs.get(u.id, 0)), 1), last_active=last[u.id].isoformat() if u.id in last else None,
                                  created_at=u.created_at.isoformat()) for u in users])

@app.errorhandler(413)
def too_big(_): return jsonify(error="File is larger than 5 MB."), 413

if __name__ == "__main__": app.run(debug=True, port=5000)
