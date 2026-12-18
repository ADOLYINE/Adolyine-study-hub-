const STORAGE_KEY = "studyTrackData";

const defaultData = {
    tasks: [],
    sessions: [],
    dailyGoal: 60
};

let data = loadData();

const taskForm = document.querySelector("#task-form");
const taskName = document.querySelector("#task-name");
const taskDue = document.querySelector("#task-due");
const taskPriority = document.querySelector("#task-priority");
const taskList = document.querySelector("#task-list");
const sessionForm = document.querySelector("#session-form");
const sessionSubject = document.querySelector("#session-subject");
const sessionMinutes = document.querySelector("#session-minutes");
const toast = document.querySelector("#toast");

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return saved && Array.isArray(saved.tasks) && Array.isArray(saved.sessions)
            ? saved
            : defaultData;
    } catch {
        return defaultData;
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function formatDueDate(date) {
    if (!date) return "No due date";
    const due = new Date(`${date}T00:00:00`);
    return `Due ${due.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

function renderTasks() {
    taskList.innerHTML = "";

    if (data.tasks.length === 0) {
        taskList.innerHTML = '<div class="empty-state">No study tasks yet. Add your first task above.</div>';
        return;
    }

    const sortedTasks = [...data.tasks].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.dueDate || "").localeCompare(b.dueDate || "");
    });

    sortedTasks.forEach((task) => {
        const item = document.createElement("article");
        item.className = `task-item${task.completed ? " completed" : ""}`;

        const checkbox = document.createElement("input");
        checkbox.className = "task-check";
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", `Mark ${task.name} complete`);
        checkbox.addEventListener("change", () => toggleTask(task.id));

        const details = document.createElement("div");
        details.innerHTML = `<span class="task-name"></span><span class="task-meta"></span>`;
        details.querySelector(".task-name").textContent = task.name;
        details.querySelector(".task-meta").textContent = formatDueDate(task.dueDate);

        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = `${task.priority} priority`;

        const remove = document.createElement("button");
        remove.className = "delete-button";
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Delete ${task.name}`);
        remove.addEventListener("click", () => deleteTask(task.id));

        item.append(checkbox, details, priority, remove);
        taskList.append(item);
    });
}

function toggleTask(id) {
    const task = data.tasks.find((item) => item.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveData();
    renderAll();
    showToast(task.completed ? "Task completed" : "Task reopened");
}

function deleteTask(id) {
    data.tasks = data.tasks.filter((item) => item.id !== id);
    saveData();
    renderAll();
    showToast("Task deleted");
}

function renderStats() {
    const completed = data.tasks.filter((task) => task.completed).length;
    const remaining = data.tasks.filter((task) => !task.completed).length;
    const totalMinutes = data.sessions.reduce((sum, session) => sum + session.minutes, 0);
    const percent = data.tasks.length ? Math.round((completed / data.tasks.length) * 100) : 0;

    document.querySelector("#completed-stat").textContent = completed;
    document.querySelector("#remaining-stat").textContent = remaining;
    document.querySelector("#hours-stat").textContent = `${(totalMinutes / 60).toFixed(totalMinutes % 60 ? 1 : 0)}h`;
    document.querySelector("#progress-value").textContent = `${percent}%`;
    document.querySelector("#progress-ring").style.setProperty("--progress", `${percent}%`);
    document.querySelector("#streak-stat").textContent = calculateStreak();
    renderDailyGoal();
}

function renderDailyGoal() {
    const goalInput = document.querySelector("#goal-minutes");
    const goalSummary = document.querySelector("#goal-summary");
    const goalProgress = document.querySelector("#goal-progress");
    const goalFill = document.querySelector("#goal-fill");
    if (!goalInput || !goalSummary || !goalProgress || !goalFill) return;

    const goal = Math.max(1, Number(data.dailyGoal) || 60);
    const todayKey = new Date().toLocaleDateString("en-CA");
    const minutesToday = data.sessions
        .filter((session) => new Date(session.createdAt).toLocaleDateString("en-CA") === todayKey)
        .reduce((sum, session) => sum + session.minutes, 0);
    const percent = Math.min(100, Math.round((minutesToday / goal) * 100));

    goalInput.value = goal;
    goalSummary.textContent = `${minutesToday} of ${goal} minutes studied today`;
    goalProgress.setAttribute("aria-valuenow", percent);
    goalFill.style.width = `${percent}%`;
}

function calculateStreak() {
    if (!data.sessions.length) return 0;
    const studiedDays = new Set(
        data.sessions.map((session) => new Date(session.createdAt).toISOString().slice(0, 10))
    );
    let streak = 0;
    const cursor = new Date();

    while (studiedDays.has(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
}

function renderWeeklyBars() {
    const container = document.querySelector("#weekly-bars");
    container.innerHTML = "";
    const today = new Date();
    const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let index = 6; index >= 0; index -= 1) {
        const day = new Date(today);
        day.setDate(today.getDate() - index);
        const key = day.toISOString().slice(0, 10);
        const minutes = data.sessions
            .filter((session) => new Date(session.createdAt).toISOString().slice(0, 10) === key)
            .reduce((sum, session) => sum + session.minutes, 0);
        const height = Math.min(100, Math.round((minutes / 120) * 100));

        const column = document.createElement("div");
        column.className = "bar-column";
        column.innerHTML = `<div class="bar-track"><div class="bar${index === 0 ? " today" : ""}" style="height:${height}%"></div></div><span class="bar-label">${labels[day.getDay()]}</span>`;
        container.append(column);
    }
}

function renderSubjects() {
    const container = document.querySelector("#subject-list");
    container.innerHTML = "";
    const subjects = {};

    data.sessions.forEach((session) => {
        const name = session.subject.trim();
        subjects[name] = (subjects[name] || 0) + session.minutes;
    });

    const entries = Object.entries(subjects).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (!entries.length) {
        container.innerHTML = '<div class="empty-state">Log a session to see subject progress.</div>';
        return;
    }

    const maximum = Math.max(...entries.map((entry) => entry[1]));
    entries.forEach(([name, minutes]) => {
        const row = document.createElement("div");
        row.className = "subject-row";
        const percent = Math.max(8, Math.round((minutes / maximum) * 100));
        row.innerHTML = `<div class="subject-info"><strong></strong><span>${Math.round(minutes / 60 * 10) / 10}h</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>`;
        row.querySelector("strong").textContent = name;
        container.append(row);
    });
}

const biomedicalCourses = {
    "1": [
        ["BME 161", "Cell Biology"],
        ["ME 161 153", "Basic Mechanics"],
        ["COE 181", "Applied Electricity"],
        ["COE 153", "Engineering Technology"],
        ["CHE 151", "General Chemistry"],
        ["ENGL 157", "Communication Skills 1"]
    ]
};

function renderCourses() {
    const year = document.querySelector("#course-year").value;
    const container = document.querySelector("#course-list");
    container.innerHTML = "";

    const courses = biomedicalCourses[year] || [];

    courses.forEach(([code, name]) => {
        const card = document.createElement("article");
        card.className = "course-card";
        card.innerHTML = `<div><strong></strong><span class="course-code"></span></div><button class="course-add" type="button" aria-label="Add course to tasks">+</button>`;
        card.querySelector("strong").textContent = name;
        card.querySelector(".course-code").textContent = `${code} · Level ${year}00`;
        card.querySelector(".course-add").addEventListener("click", () => addCourseToTasks(name));
        container.append(card);
    });
}

function addCourseToTasks(name) {
    const exists = data.tasks.some((task) => task.name === name);
    if (exists) {
        showToast("Course is already in your tasks");
        return;
    }
    data.tasks.push({
        id: crypto.randomUUID(),
        name,
        dueDate: today.toISOString().slice(0, 10),
        priority: "medium",
        completed: false
    });
    saveData();
    renderAll();
    showToast("Course added to study tasks");
}

function renderAll() {
    renderTasks();
    renderStats();
    renderWeeklyBars();
    renderSubjects();
    renderCourses();
}

taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = taskName.value.trim();
    if (!name) return;

    data.tasks.push({
        id: crypto.randomUUID(),
        name,
        dueDate: taskDue.value,
        priority: taskPriority.value,
        completed: false
    });
    saveData();
    taskForm.reset();
    taskPriority.value = "medium";
    renderAll();
    showToast("Task added");
});

sessionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const subject = sessionSubject.value.trim();
    const minutes = Number(sessionMinutes.value);
    if (!subject || !minutes) return;

    data.sessions.push({
        id: crypto.randomUUID(),
        subject,
        minutes,
        createdAt: new Date().toISOString()
    });
    saveData();
    sessionForm.reset();
    renderAll();
    showToast("Study session logged");
});

document.querySelector("#course-year").addEventListener("change", renderCourses);

document.querySelector("#goal-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const goal = Number(document.querySelector("#goal-minutes").value);
    if (!Number.isInteger(goal) || goal < 1 || goal > 1440) {
        showToast("Choose a daily goal between 1 and 1440 minutes");
        return;
    }

    data.dailyGoal = goal;
    saveData();
    renderDailyGoal();
    showToast("Daily study goal saved");
});

document.querySelector("#clear-completed").addEventListener("click", () => {
    const completedCount = data.tasks.filter((task) => task.completed).length;
    if (!completedCount) {
        showToast("No completed tasks");
        return;
    }
    data.tasks = data.tasks.filter((task) => !task.completed);
    saveData();
    renderAll();
    showToast("Completed tasks cleared");
});

document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
    });
});

const today = new Date();
document.querySelector("#today-label").textContent = today.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
});
taskDue.value = today.toISOString().slice(0, 10);

renderAll();
