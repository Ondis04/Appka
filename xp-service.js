export const SKILL_CATEGORIES = [
  "Fitness",
  "Learning",
  "Productivity",
  "Mental Health",
  "Social",
];

const LEVEL_DIVISOR = 100;

export const calculateLevel = (totalXp) => Math.floor(Math.sqrt(totalXp / LEVEL_DIVISOR));

export const getLevelProgress = (totalXp) => {
  const level = calculateLevel(totalXp);
  const currentLevelXp = Math.pow(level, 2) * LEVEL_DIVISOR;
  const nextLevelXp = Math.pow(level + 1, 2) * LEVEL_DIVISOR;
  const progress = totalXp - currentLevelXp;
  const needed = nextLevelXp - currentLevelXp;

  return {
    level,
    progress,
    needed,
    currentLevelXp,
    nextLevelXp,
    percent: needed === 0 ? 0 : Math.min(100, Math.max(0, (progress / needed) * 100)),
  };
};

export const getSkillProgress = (xp) => getLevelProgress(xp);
