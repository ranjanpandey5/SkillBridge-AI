"""Career + skill knowledge base. Edit this file to add careers, skills or resources."""
from urllib.parse import quote_plus

# skill: (est. hours, what you learn, best free website title, url)
LIB = {
 "Python": (40, "Syntax, data types, functions, files, modules and virtual environments.", "Official Python Tutorial", "https://docs.python.org/3/tutorial/"),
 "Problem Solving": (30, "Break problems into steps, trace code by hand and solve beginner coding puzzles.", "HackerRank practice", "https://www.hackerrank.com/"),
 "Git": (10, "Commits, branches, merges, pull requests and working with GitHub.", "Pro Git book (free)", "https://git-scm.com/book/en/v2"),
 "Linux": (10, "Terminal commands, file permissions, processes and shell basics.", "Linux Journey", "https://linuxjourney.com/"),
 "Data Structures": (50, "Arrays, linked lists, stacks, queues, hash maps, trees and graphs.", "GeeksforGeeks Data Structures", "https://www.geeksforgeeks.org/data-structures/"),
 "Algorithms": (50, "Sorting, searching, recursion, dynamic programming and Big-O analysis.", "LeetCode Explore", "https://leetcode.com/explore/"),
 "OOP": (20, "Classes, objects, inheritance, polymorphism, encapsulation and design basics.", "Real Python: OOP", "https://realpython.com/python3-object-oriented-programming/"),
 "SQL": (25, "SELECT, joins, grouping, subqueries, indexes and database design.", "SQLBolt interactive lessons", "https://sqlbolt.com/"),
 "Backend APIs": (35, "Build REST APIs, handle auth, validation, databases and deployment.", "Flask Tutorial", "https://flask.palletsprojects.com/en/stable/tutorial/"),
 "System Design": (30, "Scaling, caching, load balancing, databases and common architecture patterns.", "System Design Primer", "https://github.com/donnemartin/system-design-primer"),
 "HTML": (15, "Semantic page structure, forms, links, media and accessibility.", "MDN Learn Web Development", "https://developer.mozilla.org/en-US/docs/Learn_web_development"),
 "CSS": (25, "Selectors, box model, Flexbox, Grid and animations.", "web.dev Learn CSS", "https://web.dev/learn/css/"),
 "JavaScript": (45, "Variables, functions, the DOM, events, async/await and fetch.", "JavaScript.info", "https://javascript.info/"),
 "Responsive Design": (12, "Mobile-first layouts, media queries and fluid typography.", "web.dev Learn Responsive Design", "https://web.dev/learn/design/"),
 "React": (40, "Components, props, state, hooks and building single-page apps.", "React official tutorial", "https://react.dev/learn"),
 "Excel": (20, "Formulas, lookups, pivot tables, charts and data cleaning.", "Microsoft Excel help", "https://support.microsoft.com/en-us/excel"),
 "Statistics": (30, "Probability, distributions, hypothesis tests, correlation and regression.", "Khan Academy Statistics", "https://www.khanacademy.org/math/statistics-probability"),
 "NumPy": (12, "Arrays, vectorised maths, broadcasting and linear algebra basics.", "NumPy absolute beginners guide", "https://numpy.org/doc/stable/user/absolute_beginners.html"),
 "Pandas": (25, "DataFrames, cleaning, merging, grouping and time series.", "Pandas getting-started tutorials", "https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html"),
 "Data Visualization": (18, "Choose the right chart and tell a story with Matplotlib, Seaborn or Plotly.", "Kaggle Data Visualization", "https://www.kaggle.com/learn/data-visualization"),
 "Power BI": (20, "Data models, DAX basics, dashboards and sharing reports.", "Microsoft Learn: Power BI", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi"),
 "Machine Learning": (60, "Regression, classification, clustering, validation and feature engineering.", "Kaggle Intro to Machine Learning", "https://www.kaggle.com/learn/intro-to-machine-learning"),
 "Deep Learning": (50, "Neural networks, CNNs, RNNs and training with TensorFlow or PyTorch.", "Kaggle Intro to Deep Learning", "https://www.kaggle.com/learn/intro-to-deep-learning"),
 "Projects": (60, "Build and publish portfolio projects with clean READMEs on GitHub.", "Project-based learning list", "https://github.com/practical-tutorials/project-based-learning"),
 "Interview Prep": (30, "Practice coding rounds, explain your projects and prepare HR answers.", "NeetCode practice roadmap", "https://neetcode.io/"),
}

# career: summary, roadmap.sh link, [(skill, phase)], project ideas
CAREERS = {
 "Software Engineer": dict(
  summary="Design, build and maintain software systems.", roadmap="https://roadmap.sh/backend",
  skills=[("Python","Foundation"),("Problem Solving","Foundation"),("Git","Foundation"),("Linux","Foundation"),
          ("Data Structures","Core"),("Algorithms","Core"),("OOP","Core"),("SQL","Core"),
          ("Backend APIs","Advanced"),("System Design","Advanced"),("Projects","Job-ready"),("Interview Prep","Job-ready")],
  projects=["Task manager with login and a REST API","URL shortener with a database","Chat or booking app deployed online"]),
 "AI/ML Engineer": dict(
  summary="Build and ship machine-learning models.", roadmap="https://roadmap.sh/ai-data-scientist",
  skills=[("Python","Foundation"),("Statistics","Foundation"),("Git","Foundation"),
          ("NumPy","Core"),("Pandas","Core"),("SQL","Core"),("Data Structures","Core"),
          ("Machine Learning","Advanced"),("Deep Learning","Advanced"),("Projects","Job-ready"),("Interview Prep","Job-ready")],
  projects=["House price predictor with a web demo","Image classifier with a CNN","Text sentiment analyzer deployed as an API"]),
 "Data Analyst": dict(
  summary="Turn raw data into decisions with reports and dashboards.", roadmap="https://roadmap.sh/data-analyst",
  skills=[("Excel","Foundation"),("SQL","Foundation"),("Statistics","Foundation"),
          ("Python","Core"),("Pandas","Core"),("Data Visualization","Core"),("Power BI","Advanced"),
          ("Projects","Job-ready"),("Interview Prep","Job-ready")],
  projects=["Sales dashboard in Power BI","Cleaned and analysed public dataset (Kaggle)","SQL case study with business insights"]),
 "Web Developer": dict(
  summary="Build fast, accessible websites and web apps.", roadmap="https://roadmap.sh/frontend",
  skills=[("HTML","Foundation"),("CSS","Foundation"),("Git","Foundation"),
          ("JavaScript","Core"),("Responsive Design","Core"),
          ("React","Advanced"),("Backend APIs","Advanced"),("SQL","Advanced"),
          ("Projects","Job-ready"),("Interview Prep","Job-ready")],
  projects=["Personal portfolio site","Weather or movie app using a public API","Full-stack blog with login"]),
 "Data Scientist": dict(
  summary="Use statistics and machine learning to answer hard questions.", roadmap="https://roadmap.sh/ai-data-scientist",
  skills=[("Python","Foundation"),("Statistics","Foundation"),("SQL","Foundation"),
          ("NumPy","Core"),("Pandas","Core"),("Data Visualization","Core"),
          ("Machine Learning","Advanced"),("Deep Learning","Advanced"),("Projects","Job-ready"),("Interview Prep","Job-ready")],
  projects=["Customer churn prediction","Kaggle competition entry","End-to-end analysis with a written report"]),
}

ALIASES = {
 "js":"javascript","ml":"machine learning","dl":"deep learning","ds":"data structures","dsa":"data structures",
 "powerbi":"power bi","stats":"statistics","oops":"oop","object oriented programming":"oop","github":"git",
 "html5":"html","css3":"css","reactjs":"react","react.js":"react","data viz":"data visualization",
 "ms excel":"excel","microsoft excel":"excel","flask":"backend apis","django":"backend apis","node.js":"backend apis",
 "nodejs":"backend apis","express":"backend apis","rest api":"backend apis","fastapi":"backend apis",
 "postgresql":"sql","mysql":"sql","tensorflow":"deep learning","pytorch":"deep learning","scikit-learn":"machine learning",
 "sklearn":"machine learning","bash":"linux","matplotlib":"data visualization","seaborn":"data visualization","tableau":"data visualization",
}

def resources(skill, career):
    _, _, title, url = LIB[skill]
    return [
        {"type": "video", "title": f"{skill} full course for beginners", "url": "https://www.youtube.com/results?search_query=" + quote_plus(skill + " full course for beginners")},
        {"type": "video", "title": f"{skill} crash course", "url": "https://www.youtube.com/results?search_query=" + quote_plus(skill + " crash course")},
        {"type": "website", "title": title, "url": url},
        {"type": "ai", "title": "Ask an AI tutor", "prompt": f"Act as my {skill} tutor. I'm a student who wants to become a {career}. Make a 2-week study plan for {skill} with daily tasks and 5 practice questions, then quiz me one question at a time and explain my mistakes."},
    ]
