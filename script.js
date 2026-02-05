import { SKILL_CATEGORIES, calculateLevel, getLevelProgress, getSkillProgress } from "./xp-service.js";

const STORAGE_KEY = "lifexp_state";

const form = document.querySelector("#habit-form");
const input = document.querySelector("#habit-input");
const categorySelect = document.querySelector("#habit-category");
const xpInput = document.querySelector("#habit-xp");
const xpValue = document.querySelector("#xp-value");
const list = document.querySelector("#habit-list");
const template = document.querySelector("#habit-template");
const filterButtons = document.querySelectorAll(".filters__button");
const filterCategory = document.querySelector("#filter-category");

const levelValue = document.querySelector("#level-value");
const xpTotal = document.querySelector("#xp-total");
const xpToday = document.querySelector("#xp-today");
const xpProgress = document.querySelector("#xp-progress");
const xpNext = document.querySelector("#xp-next");
const skillsGrid = document.querySelector("#skills-grid");
const achievementGrid = document.querySelector("#achievement-grid");
const levelUpModal = document.querySelector("#level-up");
const levelUpValue = document.querySelector("#level-up-value");
const levelUpClose = document.querySelector("#level-up-close");
const achievementToast = document.querySelector("#achievement-toast");

const ACHIEVEMENTS = [
  {
    id: "first_habit",
    title: "První výprava",
    description: "Dokončete svůj první návyk.",
  },
  {
    id: "ten_habits",
    title: "Desítka splněno",
    description: "Dokončete 10 návyků.",
  },
  {
    id: "level_five",
    title: "Hrdina level 5",
    description: "Dostaňte se na úroveň 5.",
  },
  {
    id: "streak_three",
    title: "3 dny v řadě",
    description: "Splňte návyk tři dny po sobě.",
  },
];

let state = {
  habits: [],
  totalXp: 0,
  skills: {},
  achievements: [],
};

let activeFilter = "all";

const createEmptySkills = () =>
  SKILL_CATEGORIES.reduce((acc, category) => {
    acc[category] = { xp: 0 };
    return acc;
  }, {});

const getDateKey = (date) => new Date(date).toISOString().split("T")[0];

const loadState = () => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    state.skills = createEmptySkills();
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    state = {
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      totalXp: parsed.totalXp || 0,
      skills: parsed.skills || createEmptySkills(),
      achievements: parsed.achievements || [],
    };
  } catch (error) {
    state.skills = createEmptySkills();
  }

  state.skills = { ...createEmptySkills(), ...state.skills };
};

const saveState = () => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const recalcProgress = () => {
  state.totalXp = 0;
  state.skills = createEmptySkills();

  state.habits.forEach((habit) => {
    if (habit.completed) {
      state.totalXp += habit.xp;
      if (state.skills[habit.category]) {
        state.skills[habit.category].xp += habit.xp;
      }
    }
  });
};

const getXpToday = () => {
  const todayKey = getDateKey(new Date());
  return state.habits
    .filter((habit) => habit.completed && habit.completedAt)
    .filter((habit) => getDateKey(habit.completedAt) === todayKey)
    .reduce((sum, habit) => sum + habit.xp, 0);
};

const hasThreeDayStreak = () => {
  const completedDates = new Set(
    state.habits
      .filter((habit) => habit.completed && habit.completedAt)
      .map((habit) => getDateKey(habit.completedAt))
  );

  for (const dateKey of completedDates) {
    const date = new Date(dateKey);
    const yesterday = new Date(date);
    const dayBefore = new Date(date);
    yesterday.setDate(date.getDate() - 1);
    dayBefore.setDate(date.getDate() - 2);

    if (
      completedDates.has(getDateKey(yesterday)) &&
      completedDates.has(getDateKey(dayBefore))
    ) {
      return true;
    }
  }

  return false;
};

const showLevelUp = (level) => {
  levelUpValue.textContent = level.toString();
  levelUpModal.classList.add("is-visible");
  levelUpModal.setAttribute("aria-hidden", "false");
};

const closeLevelUp = () => {
  levelUpModal.classList.remove("is-visible");
  levelUpModal.setAttribute("aria-hidden", "true");
};

levelUpClose.addEventListener("click", closeLevelUp);
levelUpModal.addEventListener("click", (event) => {
  if (event.target === levelUpModal) {
    closeLevelUp();
  }
});

const showAchievementToast = (achievement) => {
  const toast = document.createElement("div");
  toast.className = "achievement-toast__item";
  toast.innerHTML = `<strong>${achievement.title}</strong><span>${achievement.description}</span>`;
  achievementToast.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("is-visible");
  }, 10);

  setTimeout(() => {
    toast.classList.remove("is-visible");
    toast.addEventListener("transitionend", () => toast.remove(), { once: true });
  }, 3500);
};

const checkAchievements = (currentLevel) => {
  const completedCount = state.habits.filter((habit) => habit.completed).length;
  const unlockedIds = new Set(state.achievements.map((entry) => entry.id));
  const newlyUnlocked = [];

  const conditions = {
    first_habit: completedCount >= 1,
    ten_habits: completedCount >= 10,
    level_five: currentLevel >= 5,
    streak_three: hasThreeDayStreak(),
  };

  ACHIEVEMENTS.forEach((achievement) => {
    if (!unlockedIds.has(achievement.id) && conditions[achievement.id]) {
      const unlocked = {
        id: achievement.id,
        unlockedAt: new Date().toISOString(),
      };
      state.achievements.push(unlocked);
      newlyUnlocked.push(achievement);
    }
  });

  newlyUnlocked.forEach(showAchievementToast);
};

const renderDashboard = () => {
  const progress = getLevelProgress(state.totalXp);
  levelValue.textContent = progress.level.toString();
  xpTotal.textContent = state.totalXp.toString();
  xpToday.textContent = getXpToday().toString();
  xpNext.textContent = `${progress.progress} / ${progress.needed} XP`;
  xpProgress.style.width = `${progress.percent}%`;
  xpProgress.parentElement?.setAttribute("aria-valuenow", progress.percent.toFixed(0));
};

const createHabitElement = (habit) => {
  const item = template.content.firstElementChild.cloneNode(true);
  const checkbox = item.querySelector("input");
  const text = item.querySelector(".habit__text");
  const removeButton = item.querySelector(".habit__delete");
  const category = item.querySelector(".habit__category");
  const xpLabel = item.querySelector(".habit__xp");

  checkbox.checked = habit.completed;
  text.textContent = habit.name;
  category.textContent = habit.category;
  xpLabel.textContent = `${habit.xp} XP`;
  item.dataset.category = habit.category;

  if (habit.completed) {
    text.classList.add("is-done");
  }

  checkbox.addEventListener("change", () => {
    const previousLevel = calculateLevel(state.totalXp);
    habit.completed = checkbox.checked;
    habit.completedAt = habit.completed ? new Date().toISOString() : null;
    text.classList.toggle("is-done", habit.completed);

    if (habit.completed) {
      const xpFloat = document.createElement("span");
      xpFloat.className = "xp-float";
      xpFloat.textContent = `+${habit.xp} XP`;
      item.appendChild(xpFloat);
      xpFloat.addEventListener("animationend", () => xpFloat.remove());
    }

    recalcProgress();
    const currentLevel = calculateLevel(state.totalXp);
    checkAchievements(currentLevel);
    saveState();
    renderAll();

    if (currentLevel > previousLevel) {
      showLevelUp(currentLevel);
    }
  });

  removeButton.addEventListener("click", () => {
    state.habits = state.habits.filter((entry) => entry.id !== habit.id);
    recalcProgress();
    const currentLevel = calculateLevel(state.totalXp);
    checkAchievements(currentLevel);
    saveState();
    renderAll();
  });

  return item;
};

const renderHabitList = () => {
  list.innerHTML = "";

  const filtered = state.habits.filter((habit) => {
    const matchesStatus =
      activeFilter === "all" ||
      (activeFilter === "active" && !habit.completed) ||
      (activeFilter === "completed" && habit.completed);
    const matchesCategory =
      filterCategory.value === "all" || habit.category === filterCategory.value;
    return matchesStatus && matchesCategory;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "habit habit--empty";
    empty.textContent = "Žádné návyky k zobrazení.";
    list.appendChild(empty);
    return;
  }

  filtered.forEach((habit) => {
    list.appendChild(createHabitElement(habit));
  });
};

const renderSkills = () => {
  skillsGrid.innerHTML = "";

  SKILL_CATEGORIES.forEach((category) => {
    const skill = state.skills[category] || { xp: 0 };
    const progress = getSkillProgress(skill.xp);

    const card = document.createElement("article");
    card.className = "skill-card";
    card.dataset.category = category;
    card.innerHTML = `
      <div class="skill-card__header">
        <h3>${category}</h3>
        <span>Level ${progress.level}</span>
      </div>
      <p class="skill-card__xp">${skill.xp} XP</p>
      <div class="skill-card__progress">
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100">
          <div class="progress__fill" style="width:${progress.percent}%"></div>
        </div>
        <span>${progress.progress} / ${progress.needed} XP</span>
      </div>
    `;

    skillsGrid.appendChild(card);
  });
};

const renderAchievements = () => {
  achievementGrid.innerHTML = "";
  const unlockedIds = new Set(state.achievements.map((entry) => entry.id));

  ACHIEVEMENTS.forEach((achievement) => {
    const card = document.createElement("article");
    card.className = "achievement";
    card.classList.toggle("is-unlocked", unlockedIds.has(achievement.id));
    card.innerHTML = `
      <div>
        <h3>${achievement.title}</h3>
        <p>${achievement.description}</p>
      </div>
      <span>${unlockedIds.has(achievement.id) ? "Unlocked" : "Locked"}</span>
    `;
    achievementGrid.appendChild(card);
  });
};

const renderAll = () => {
  renderDashboard();
  renderSkills();
  renderAchievements();
  renderHabitList();
};

const setFilter = (filter) => {
  activeFilter = filter;
  filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  });
  renderHabitList();
};

xpInput.addEventListener("input", () => {
  xpValue.textContent = `${xpInput.value} XP`;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) {
    return;
  }

  state.habits.unshift({
    id: crypto.randomUUID(),
    name,
    category: categorySelect.value,
    xp: Number(xpInput.value),
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null,
  });

  input.value = "";
  recalcProgress();
  saveState();
  renderAll();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
  });
});

filterCategory.addEventListener("change", renderHabitList);

loadState();
recalcProgress();
renderAll();
