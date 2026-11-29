from flask import Flask, request, jsonify
from flask_cors import CORS
import os

app = Flask(__name__)
CORS(app, origins=[
    "https://app-file-199772.netlify.app/"
])

CAREER_SKILLS = {
    "AI/ML Engineer": [
        "Python", "Machine Learning", "Deep Learning",
        "NumPy", "Pandas", "SQL", "Statistics",
        "Scikit-learn"
    ],
    "Software Developer": [
        "Python", "Java", "C++", "DSA",
        "OOP", "SQL", "Git"
    ],
    "Data Analyst": [
        "Python", "SQL", "Excel", "Statistics",
        "Power BI", "Pandas", "Data Visualization"
    ],
    "Web Developer": [
        "HTML", "CSS", "JavaScript", "React",
        "Node.js", "SQL", "Git"
    ],
    "Data Scientist": [
        "Python", "Machine Learning", "Statistics",
        "SQL", "Pandas", "NumPy", "Data Visualization"
    ]
}


ROADMAPS = {
    "AI/ML Engineer": [
        "Learn Python fundamentals",
        "Learn NumPy and Pandas",
        "Study Statistics and Mathematics",
        "Learn Machine Learning algorithms",
        "Build ML projects",
        "Learn Deep Learning",
        "Create and deploy an AI project"
    ],
    "Software Developer": [
        "Learn programming fundamentals",
        "Master Data Structures and Algorithms",
        "Learn Object-Oriented Programming",
        "Learn SQL and databases",
        "Build projects",
        "Learn Git and GitHub",
        "Prepare for coding interviews"
    ],
    "Data Analyst": [
        "Learn Excel",
        "Learn SQL",
        "Learn Python",
        "Practice Pandas and NumPy",
        "Learn data visualization",
        "Learn Power BI",
        "Build data analysis projects"
    ],
    "Web Developer": [
        "Learn HTML",
        "Learn CSS",
        "Learn JavaScript",
        "Learn responsive design",
        "Learn React",
        "Learn backend development",
        "Build and deploy websites"
    ],
    "Data Scientist": [
        "Learn Python",
        "Learn Statistics",
        "Learn SQL",
        "Learn Pandas and NumPy",
        "Learn Data Visualization",
        "Learn Machine Learning",
        "Build Data Science projects"
    ]
}


@app.route("/")
def home():
    return jsonify({
        "message": "SkillBridge AI Backend is running!",
        "status": "success"
    })


@app.route("/api/careers", methods=["GET"])
def careers():
    return jsonify({
        "careers": list(CAREER_SKILLS.keys())
    })


@app.route("/api/analyze", methods=["POST"])
def analyze():

    data = request.get_json()

    if not data:
        return jsonify({
            "error": "No profile data received"
        }), 400

    name = data.get("name", "Student")
    career = data.get("career", data.get("targetCareer", "AI/ML Engineer"))
    skills = data.get("skills", [])

    if isinstance(skills, str):
        skills = skills.split(",")

    skills = [
        skill.strip().lower()
        for skill in skills
        if skill.strip()
    ]

    required_skills = CAREER_SKILLS.get(career)

    if required_skills is None:
        return jsonify({
            "error": "Career not found",
            "available_careers": list(CAREER_SKILLS.keys())
        }), 400

    matched = []
    missing = []

    for skill in required_skills:
        if skill.lower() in skills:
            matched.append(skill)
        else:
            missing.append(skill)

    total = len(required_skills)

    readiness = round(
        (len(matched) / total) * 100
    ) if total else 0

    recommendations = [
        f"Learn {skill} to improve your {career} skills."
        for skill in missing[:5]
    ]

    roadmap = ROADMAPS.get(career, [])

    return jsonify({
        "name": name,
        "career": career,
        "readiness": readiness,
        "matched_skills": matched,
        "missing_skills": missing,
        "total_required_skills": total,
        "recommendations": recommendations,
        "roadmap": roadmap,
        "message": f"Career analysis completed for {name}"
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)