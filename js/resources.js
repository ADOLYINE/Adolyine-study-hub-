const courses = [
    { code: "BME 161", title: "Cell Biology" },
    { code: "ME 161 153", title: "Basic Mechanics" },
    { code: "COE 181", title: "Applied Electricity" },
    { code: "COE 153", title: "Engineering Technology" },
    { code: "CHE 151", title: "General Chemistry" },
    { code: "ENGL 157", title: "Communication Skills 1" }
];

const resourceTypes = [
    {
        type: "textbook",
        label: "Textbook",
        description: (course) => `Find open textbook material related to ${course.title}.`,
        query: (course) => `${course.title} ${course.code} open textbook`
    },
    {
        type: "notes",
        label: "Lecture notes",
        description: (course) => `Search for ${course.title} lecture notes and PDF study material.`,
        query: (course) => `${course.title} ${course.code} lecture notes filetype:pdf`
    },
    {
        type: "past-questions",
        label: "Past questions",
        description: (course) => `Search for KNUST past questions and revision material for ${course.code}.`,
        query: (course) => `KNUST ${course.code} ${course.title} past questions`
    },
    {
        type: "video",
        label: "Videos",
        description: (course) => `Watch lessons covering concepts from ${course.title}.`,
        query: (course) => `${course.title} ${course.code} lessons`
    }
];

const searchInput = document.querySelector("#resource-search");
const courseFilter = document.querySelector("#resource-course");
const typeFilter = document.querySelector("#resource-type");
const resourceList = document.querySelector("#resource-list");
const resourceCount = document.querySelector("#resource-count");
const emptyState = document.querySelector("#resource-empty");
const resourceCards = [];

function createResourceCard(course, resourceType) {
    const card = document.createElement("article");
    card.className = "resource-card";
    card.dataset.course = course.code;
    card.dataset.type = resourceType.type;

    const tag = document.createElement("span");
    tag.className = "resource-tag";
    tag.textContent = `${resourceType.label} · ${course.code}`;

    const title = document.createElement("h3");
    title.textContent = `${course.code} · ${course.title}`;

    const description = document.createElement("p");
    description.textContent = resourceType.description(course);

    const link = document.createElement("a");
    const query = resourceType.query(course);
    link.href = resourceType.type === "video"
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
        : `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = resourceType.type === "past-questions"
        ? "Search past questions"
        : resourceType.type === "video"
            ? "Watch learning videos"
            : `Search ${resourceType.label.toLowerCase()}`;

    card.append(tag, title, description, link);
    resourceList.append(card);
    resourceCards.push(card);
}

courses.forEach((course) => {
    resourceTypes.forEach((resourceType) => createResourceCard(course, resourceType));
});

function filterResources() {
    const query = searchInput.value.trim().toLowerCase();
    const courseCode = courseFilter.value;
    const type = typeFilter.value;
    let visibleCount = 0;

    resourceCards.forEach((card) => {
        const matchesQuery = card.textContent.toLowerCase().includes(query);
        const matchesCourse = courseCode === "all" || card.dataset.course === courseCode;
        const matchesType = type === "all" || card.dataset.type === type;
        const visible = matchesQuery && matchesCourse && matchesType;

        card.hidden = !visible;
        if (visible) visibleCount += 1;
    });

    resourceCount.textContent = `${visibleCount} ${visibleCount === 1 ? "resource" : "resources"} found`;
    emptyState.hidden = visibleCount > 0;
}

searchInput.addEventListener("input", filterResources);
courseFilter.addEventListener("change", filterResources);
typeFilter.addEventListener("change", filterResources);

filterResources();
