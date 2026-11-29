// ==========================================
// SKILLBRIDGE AI - APPLICATION LOGIC
// Connected to Python Flask Backend
// ==========================================

const API_URL = "http://127.0.0.1:5000/api";

// Career skills (fallback + roadmap)
const careerSkills = {
    "AI/ML Engineer": [
        "Python", "Statistics", "NumPy", "Pandas", "SQL",
        "Machine Learning", "Data Structures", "Deep Learning", "Git"
    ],

    "Software Developer": [
        "Python", "Java", "C++", "Data Structures",
        "OOP", "SQL", "Git", "Problem Solving"
    ],

    "Data Analyst": [
        "Python", "SQL", "Excel", "Statistics",
        "Data Visualization", "Power BI", "Pandas"
    ],

    "Web Developer": [
        "HTML", "CSS", "JavaScript", "React",
        "Git", "SQL", "Responsive Design"
    ],

    "Data Scientist": [
        "Python", "Statistics", "SQL", "Pandas",
        "NumPy", "Machine Learning", "Data Visualization",
        "Deep Learning"
    ]
};


// ==========================================
// SKILL DESCRIPTIONS
// ==========================================

const skillDescriptions = {
    "Python": "Learn Python fundamentals, functions, OOP and practical programming.",
    "Statistics": "Study probability, distributions, mean, variance and statistical concepts.",
    "NumPy": "Practice arrays, numerical operations and mathematical computations.",
    "Pandas": "Learn data cleaning, data manipulation and DataFrames.",
    "SQL": "Practice queries, joins, grouping, subqueries and database operations.",
    "Machine Learning": "Learn regression, classification, clustering and model evaluation.",
    "Data Structures": "Practice arrays, strings, linked lists, stacks, queues and trees.",
    "Deep Learning": "Understand neural networks and fundamental deep learning concepts.",
    "Git": "Learn version control, commits, branches and GitHub.",
    "Java": "Learn Java programming, OOP and application development.",
    "C++": "Practice C++ fundamentals, STL and problem solving.",
    "OOP": "Understand classes, objects, inheritance, polymorphism and encapsulation.",
    "Problem Solving": "Solve programming problems and improve logical thinking.",
    "Excel": "Practice spreadsheets, formulas, data cleaning and pivot tables.",
    "Data Visualization": "Learn charts, graphs and communicating insights from data.",
    "Power BI": "Build dashboards and interactive reports.",
    "HTML": "Learn website structure and semantic HTML.",
    "CSS": "Practice layouts, styling, Flexbox and Grid.",
    "JavaScript": "Learn DOM, events, functions and modern JavaScript.",
    "React": "Learn components, props, state and React fundamentals.",
    "Responsive Design": "Make websites work on mobile, tablet and desktop."
};


// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const target = document.getElementById(pageName);

    if (target) {
        target.classList.add("active");
    }

    document.querySelectorAll("[data-page]").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );
    });

    if (pageName === "dashboard") {
        renderDashboard();
    }

    if (pageName === "roadmap") {
        renderRoadmap();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


document.querySelectorAll("[data-page]").forEach(button => {

    button.addEventListener("click", function(event) {

        event.preventDefault();

        showPage(this.dataset.page);

    });

});


// ==========================================
// PROFILE STORAGE
// ==========================================

function getProfile() {

    const saved = localStorage.getItem("skillbridgeProfile");

    return saved ? JSON.parse(saved) : null;

}


function saveProfile(profile) {

    localStorage.setItem(
        "skillbridgeProfile",
        JSON.stringify(profile)
    );

}


// ==========================================
// BACKEND CONNECTION
// ==========================================

async function analyzeWithBackend(profile) {

    try {

        const response = await fetch(`${API_URL}/analyze`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(profile)

        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Analysis failed");
        }

        console.log("Backend analysis:", result);

        return result;

    } catch (error) {

        console.error("Backend error:", error);

        return null;

    }

}


// ==========================================
// PROFILE FORM
// ==========================================

const profileForm = document.getElementById("profileForm");

if (profileForm) {

    profileForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const profile = {

            name: document.getElementById("name").value.trim(),

            degree: document.getElementById("degree").value.trim(),

            year: document.getElementById("year").value,

            career: document.getElementById("career").value,

            skills: document.getElementById("skills").value
                .split(",")
                .map(skill => skill.trim())
                .filter(skill => skill.length > 0)

        };

        saveProfile(profile);

        // Reset progress when career changes

        const previousRoadmap = JSON.parse(
            localStorage.getItem("skillbridgeProgress") || "{}"
        );

        if (previousRoadmap.career !== profile.career) {

            localStorage.setItem(
                "skillbridgeProgress",
                JSON.stringify({
                    career: profile.career,
                    completed: []
                })
            );

        }

        // Send profile to Python backend

        const submitButton = profileForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Analyzing...";
        }

        const backendResult = await analyzeWithBackend(profile);

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Submit Profile";
        }

        if (backendResult) {

            localStorage.setItem(
                "skillbridgeAnalysis",
                JSON.stringify(backendResult)
            );

            alert("Profile saved! Python backend analysis completed.");

        } else {

            localStorage.removeItem("skillbridgeAnalysis");

            alert(
                "Profile saved, but the backend is unavailable. " +
                "Please make sure Flask is running."
            );

        }

        showPage("dashboard");

    });

}


// ==========================================
// SKILL ANALYSIS
// ==========================================

function normalizeSkill(skill) {

    return skill.toLowerCase().trim();

}


function getSkillAnalysis(profile) {

    const required = careerSkills[profile.career] || [];

    const studentSkills = (profile.skills || []).map(normalizeSkill);

    const matched = [];

    const missing = [];

    required.forEach(skill => {

        const exists = studentSkills.some(studentSkill => {

            return studentSkill === normalizeSkill(skill);

        });

        if (exists) {
            matched.push(skill);
        } else {
            missing.push(skill);
        }

    });

    const percentage = required.length > 0
        ? Math.round((matched.length / required.length) * 100)
        : 0;

    return {
        required,
        matched,
        missing,
        percentage
    };

}


// ==========================================
// DASHBOARD
// ==========================================

async function renderDashboard() {

    const profile = getProfile();

    const empty = document.getElementById("emptyDashboard");

    const content = document.getElementById("dashboardContent");

    if (!profile) {

        if (empty) empty.classList.remove("hidden");

        if (content) content.classList.add("hidden");

        return;

    }

    if (empty) empty.classList.add("hidden");

    if (content) content.classList.remove("hidden");

    // Ask Python backend for analysis again

    const backendResult = await analyzeWithBackend(profile);

    let analysis;

    if (backendResult) {

        localStorage.setItem(
            "skillbridgeAnalysis",
            JSON.stringify(backendResult)
        );

        analysis = {

            required: careerSkills[profile.career] || [],

            matched: backendResult.matched_skills || [],

            missing: backendResult.missing_skills || [],

            percentage: backendResult.readiness || 0

        };

    } else {

        analysis = getSkillAnalysis(profile);

    }

    // Dashboard statistics

    const welcomeText = document.getElementById("welcomeText");

    if (welcomeText) {
        welcomeText.textContent = "Welcome, " + profile.name + "!";
    }

    const careerStat = document.getElementById("careerStat");

    if (careerStat) {
        careerStat.textContent = profile.career;
    }

    const matchedStat = document.getElementById("matchedStat");

    if (matchedStat) {
        matchedStat.textContent =
            analysis.matched.length + " / " + analysis.required.length;
    }

    const readinessStat = document.getElementById("readinessStat");

    if (readinessStat) {
        readinessStat.textContent = analysis.percentage + "%";
    }

    const missingStat = document.getElementById("missingStat");

    if (missingStat) {
        missingStat.textContent = analysis.missing.length;
    }


    // ======================================
    // REQUIRED SKILLS
    // ======================================

    const skillResults = document.getElementById("skillResults");

    if (skillResults) {

        skillResults.innerHTML = "";

        analysis.required.forEach(skill => {

            const isMatched = analysis.matched.includes(skill);

            const item = document.createElement("div");

            item.className = "skill-result";

            item.innerHTML = `
                <div class="skill-result-header">
                    <span>${skill}</span>

                    <span class="${isMatched ? "matched" : "missing"}">
                        ${isMatched ? "✓ Known" : "○ To Learn"}
                    </span>
                </div>

                <div class="progress">
                    <div style="
                        width:${isMatched ? 100 : 0}%;
                        background:${isMatched ? "var(--green)" : "var(--primary)"};
                    ">
                    </div>
                </div>
            `;

            skillResults.appendChild(item);

        });

    }


    // ======================================
    // RECOMMENDATIONS
    // ======================================

    const recommendationBox = document.getElementById("recommendations");

    if (recommendationBox) {

        recommendationBox.innerHTML = "";

        const recommendations = analysis.missing.slice(0, 5);

        if (recommendations.length === 0) {

            recommendationBox.innerHTML = `
                <div class="recommendation-item">
                    <strong>Excellent progress!</strong>

                    <p>
                        You have listed all the required skills for this career.
                        Now focus on projects, practice and improving your knowledge.
                    </p>
                </div>
            `;

        } else {

            recommendations.forEach(skill => {

                const item = document.createElement("div");

                item.className = "recommendation-item";

                item.innerHTML = `
                    <strong>Learn ${skill}</strong>

                    <p>
                        ${skillDescriptions[skill] ||
                        "Practice this skill regularly."}
                    </p>
                `;

                recommendationBox.appendChild(item);

            });

        }

    }

}


// ==========================================
// ROADMAP PROGRESS
// ==========================================

function getProgress() {

    return JSON.parse(
        localStorage.getItem("skillbridgeProgress") || "{}"
    );

}


function saveProgress(progress) {

    localStorage.setItem(
        "skillbridgeProgress",
        JSON.stringify(progress)
    );

}


// ==========================================
// ROADMAP
// ==========================================

function renderRoadmap() {

    const profile = getProfile();

    const empty = document.getElementById("emptyRoadmap");

    const content = document.getElementById("roadmapContent");

    if (!profile) {

        if (empty) empty.classList.remove("hidden");

        if (content) content.classList.add("hidden");

        return;

    }

    if (empty) empty.classList.add("hidden");

    if (content) content.classList.remove("hidden");

    const analysis = getSkillAnalysis(profile);

    let progress = getProgress();

    // Reset progress if career changed

    if (progress.career !== profile.career) {

        progress = {
            career: profile.career,
            completed: []
        };

        saveProgress(progress);

    }

    const roadmapCareer = document.getElementById("roadmapCareer");

    if (roadmapCareer) {
        roadmapCareer.textContent = profile.career + " Roadmap";
    }

    const roadmapDescription = document.getElementById("roadmapDescription");

    if (roadmapDescription) {
        roadmapDescription.textContent =
            "Your learning roadmap is based on your target career: " +
            profile.career + ".";
    }


    // Render roadmap skills

    const roadmapList = document.getElementById("roadmapList");

    if (!roadmapList) return;

    roadmapList.innerHTML = "";

    analysis.required.forEach((skill, index) => {

        const completed =
            progress.completed.includes(skill) ||
            analysis.matched.includes(skill);

        const item = document.createElement("div");

        item.className = "roadmap-item" +
            (completed ? " completed" : "");

        item.innerHTML = `
            <input
                type="checkbox"
                ${completed ? "checked" : ""}
                ${analysis.matched.includes(skill) ? "disabled" : ""}
                data-skill="${skill}"
            >

            <div>
                <h3>${index + 1}. ${skill}</h3>

                <p>
                    ${skillDescriptions[skill] ||
                    "Practice this skill regularly."}
                </p>

                <p>
                    ${completed ? "Completed / Already known" : "Not completed yet"}
                </p>
            </div>
        `;

        roadmapList.appendChild(item);

    });


    // Checkbox events

    roadmapList.querySelectorAll("input[type=checkbox]").forEach(checkbox => {

        checkbox.addEventListener("change", function() {

            const skill = this.dataset.skill;

            let current = getProgress();

            if (!current.completed) {
                current.completed = [];
            }

            if (this.checked) {

                if (!current.completed.includes(skill)) {
                    current.completed.push(skill);
                }

            } else {

                current.completed = current.completed.filter(
                    item => item !== skill
                );

            }

            current.career = profile.career;

            saveProgress(current);

            renderRoadmap();

        });

    });


    // Calculate roadmap completion

    const total = analysis.required.length;

    const completedCount = analysis.required.filter(skill => {

        return progress.completed.includes(skill) ||
               analysis.matched.includes(skill);

    }).length;

    const percentage = total > 0
        ? Math.round((completedCount / total) * 100)
        : 0;

    const progressBar = document.getElementById("roadmapProgressBar");

    if (progressBar) {
        progressBar.style.width = percentage + "%";
    }

    const progressText = document.getElementById("roadmapProgressText");

    if (progressText) {
        progressText.textContent =
            completedCount + " out of " + total +
            " skills completed (" + percentage + "%)";
    }

}


// ==========================================
// LOAD SAVED PROFILE
// ==========================================

function loadSavedProfile() {

    const profile = getProfile();

    if (!profile) return;

    const name = document.getElementById("name");

    const degree = document.getElementById("degree");

    const year = document.getElementById("year");

    const career = document.getElementById("career");

    const skills = document.getElementById("skills");

    if (name) name.value = profile.name || "";

    if (degree) degree.value = profile.degree || "";

    if (year) year.value = profile.year || "";

    if (career) career.value = profile.career || "";

    if (skills) {
        skills.value = (profile.skills || []).join(", ");
    }

}


// ==========================================
// INITIALIZE
// ==========================================

loadSavedProfile();

renderDashboard();

renderRoadmap();