const STORAGE_KEY = "appka_tasks";

const form = document.querySelector("#task-form");
const input = document.querySelector("#task-input");
const list = document.querySelector("#task-list");
const template = document.querySelector("#task-template");
const totalCount = document.querySelector("#total-count");
const doneCount = document.querySelector("#done-count");
const filterButtons = document.querySelectorAll(".filters__button");

let tasks = [];
let activeFilter = "all";

const loadTasks = () => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    tasks = [];
    return;
  }

  try {
    tasks = JSON.parse(raw);
  } catch (error) {
    tasks = [];
  }
};

const saveTasks = () => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
};

const updateStats = () => {
  const total = tasks.length;
  const done = tasks.filter((task) => task.done).length;
  totalCount.textContent = total.toString();
  doneCount.textContent = done.toString();
};

const createTaskElement = (task) => {
  const item = template.content.firstElementChild.cloneNode(true);
  const checkbox = item.querySelector("input");
  const text = item.querySelector(".task__text");
  const removeButton = item.querySelector(".task__delete");

  checkbox.checked = task.done;
  text.textContent = task.title;
  if (task.done) {
    text.classList.add("is-done");
  }

  checkbox.addEventListener("change", () => {
    task.done = checkbox.checked;
    text.classList.toggle("is-done", task.done);
    saveTasks();
    updateStats();
    renderTasks();
  });

  removeButton.addEventListener("click", () => {
    tasks = tasks.filter((entry) => entry.id !== task.id);
    saveTasks();
    updateStats();
    renderTasks();
  });

  return item;
};

const renderTasks = () => {
  list.innerHTML = "";

  const filtered = tasks.filter((task) => {
    if (activeFilter === "done") {
      return task.done;
    }

    if (activeFilter === "open") {
      return !task.done;
    }

    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "task task--empty";
    empty.textContent = "Žádné úkoly k zobrazení.";
    list.appendChild(empty);
    return;
  }

  filtered.forEach((task) => {
    list.appendChild(createTaskElement(task));
  });
};

const setFilter = (filter) => {
  activeFilter = filter;
  filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  });
  renderTasks();
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) {
    return;
  }

  tasks.unshift({
    id: crypto.randomUUID(),
    title,
    done: false,
    createdAt: new Date().toISOString(),
  });

  input.value = "";
  saveTasks();
  updateStats();
  renderTasks();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
  });
});

loadTasks();
updateStats();
renderTasks();
