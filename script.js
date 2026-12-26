
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskDate = document.getElementById("taskDate");
const taskCategory = document.getElementById("taskCategory");
const taskPriority = document.getElementById("taskPriority");
const taskList = document.getElementById("taskList");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortSelect = document.getElementById("sortSelect");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");

const totalTasks = document.getElementById("totalTasks");
const pendingTasks = document.getElementById("pendingTasks");
const completedTasks = document.getElementById("completedTasks");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");

const emptyMessage = document.getElementById("emptyMessage");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");

const filterButtons = document.querySelectorAll(".filter-btn");
function loadTasks() {
    try {
        const raw = JSON.parse(localStorage.getItem("tasks"));
        if (!Array.isArray(raw)) return [];
        return raw.map(t => ({
            id: t.id ?? createTaskId(),
            name: String(t.name ?? ""),
            date: t.date || "",
            category: t.category || "General",
            priority: t.priority || "Medium",
            completed: Boolean(t.completed)
        }));
    } catch {
        return [];
    }
}

function createTaskId() {
    if (window.crypto && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}


let tasks = loadTasks();
let currentFilter = "all";
let currentCategory = "all";
let currentSort = "newest";
let editingTaskId = null;


function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}


function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}


function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    totalTasks.textContent = total;
    pendingTasks.textContent = pending;
    completedTasks.textContent = completed;
    progressText.textContent = `${percent}%`;
    progressFill.style.width = `${percent}%`;
}


function sortTasks(list) {
    const priorityRank = { High: 3, Medium: 2, Low: 1 };
    const copy = [...list];

    if (currentSort === "priority") {
        copy.sort((a, b) => (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0));
    } else if (currentSort === "deadline") {
        copy.sort((a, b) => {
            if (!a.date && !b.date) return 0;
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date.localeCompare(b.date);
        });
    }

    return copy;
}


function displayTasks() {
    taskList.innerHTML = "";

    const searchText = searchInput.value.trim().toLowerCase();
    const today = getTodayISO();

    const filteredTasks = tasks.filter(task => {
        const matchesSearch =
            task.name.toLowerCase().includes(searchText) ||
            task.category.toLowerCase().includes(searchText);

        const matchesFilter =
            currentFilter === "all" ||
            (currentFilter === "pending" && !task.completed) ||
            (currentFilter === "completed" && task.completed);

        const matchesCategory =
            currentCategory === "all" || task.category === currentCategory;

        return matchesSearch && matchesFilter && matchesCategory;
    });

    const sortedTasks = sortTasks(filteredTasks);
    emptyMessage.style.display = sortedTasks.length === 0 ? "block" : "none";

    sortedTasks.forEach(task => {
        const li = document.createElement("li");
        li.className = "task-item";

        if (task.completed) {
            li.classList.add("completed");
        }

        const isOverdue = !task.completed && task.date && task.date < today;
        const isDueToday = !task.completed && task.date && task.date === today;

        if (isOverdue) li.classList.add("overdue");
        if (isDueToday) li.classList.add("due-today");

        const info = document.createElement("div");
        info.className = "task-info";

        const name = document.createElement("p");
        name.className = "task-name";
        name.textContent = task.name;

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const dateSpan = document.createElement("span");
        dateSpan.textContent = task.date ? `Deadline: ${task.date}` : "No deadline";
        meta.appendChild(dateSpan);

        const categoryBadge = document.createElement("span");
        categoryBadge.className = "badge category";
        categoryBadge.textContent = task.category;
        meta.appendChild(categoryBadge);

        if (isOverdue) {
            const badge = document.createElement("span");
            badge.className = "badge overdue";
            badge.textContent = "Overdue";
            meta.appendChild(badge);
        } else if (isDueToday) {
            const badge = document.createElement("span");
            badge.className = "badge due-today";
            badge.textContent = "Due Today";
            meta.appendChild(badge);
        }

        const priorityWrap = document.createElement("span");
        priorityWrap.textContent = "Priority: ";

        const priority = document.createElement("span");
        priority.className = `priority ${task.priority}`;
        priority.textContent = task.priority;

        priorityWrap.appendChild(priority);
        meta.appendChild(priorityWrap);

        info.appendChild(name);
        info.appendChild(meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeBtn = document.createElement("button");
        completeBtn.type = "button";
        completeBtn.className = "complete-btn";
        completeBtn.textContent = task.completed ? "Undo" : "Complete";
        completeBtn.addEventListener("click", () => toggleTask(task.id));

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "edit-btn";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => editTask(task.id));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", () => deleteTask(task.id));

        actions.appendChild(completeBtn);
        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        li.appendChild(info);
        li.appendChild(actions);
        taskList.appendChild(li);
    });

    updateDashboard();
}


taskForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = taskInput.value.trim();
    if (name === "") {
        alert("Please enter a task!");
        return;
    }

    if (editingTaskId !== null) {
        const task = tasks.find(t => t.id === editingTaskId);
        if (task) {
            task.name = name;
            task.date = taskDate.value;
            task.category = taskCategory.value;
            task.priority = taskPriority.value;
        }
        resetFormMode();
    } else {
        tasks.unshift({
            id: createTaskId(),
            name,
            date: taskDate.value,
            category: taskCategory.value,
            priority: taskPriority.value,
            completed: false
        });
    }

    saveTasks();
    displayTasks();
    taskForm.reset();
});

function resetFormMode() {
    editingTaskId = null;
    submitBtn.textContent = "Add Task";
    formTitle.textContent = "Add New Task";
    cancelBtn.hidden = true;
}


function toggleTask(id) {
    tasks = tasks.map(task =>
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    displayTasks();
}


function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    taskInput.value = task.name;
    taskDate.value = task.date;
    taskCategory.value = task.category;
    taskPriority.value = task.priority;

    editingTaskId = id;
    submitBtn.textContent = "Update Task";
    formTitle.textContent = "Edit Task";
    cancelBtn.hidden = false;
    taskInput.focus();
}


cancelBtn.addEventListener("click", function () {
    resetFormMode();
    taskForm.reset();
});


function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    tasks = tasks.filter(task => task.id !== id);
    if (editingTaskId === id) {
        resetFormMode();
        taskForm.reset();
    }

    saveTasks();
    displayTasks();
}


clearCompletedBtn.addEventListener("click", function () {
    const hasCompleted = tasks.some(task => task.completed);
    if (!hasCompleted) {
        alert("No completed tasks to clear.");
        return;
    }

    if (!confirm("Remove all completed tasks?")) return;

    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    displayTasks();
});
searchInput.addEventListener("input", displayTasks);

categoryFilter.addEventListener("change", function () {
    currentCategory = this.value;
    displayTasks();
});

sortSelect.addEventListener("change", function () {
    currentSort = this.value;
    displayTasks();
});

filterButtons.forEach(button => {
    button.addEventListener("click", function () {
        filterButtons.forEach(btn => btn.classList.remove("active"));
        this.classList.add("active");
        currentFilter = this.dataset.filter;
        displayTasks();
    });
});


displayTasks();