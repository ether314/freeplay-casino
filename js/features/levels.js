// Level titles: a cosmetic name for each band of levels. No reward is attached and no number changes.
export const LEVEL_TITLES = [[1, 'Newcomer'], [3, 'Regular'], [5, 'Floor hand'], [8, 'Table veteran'], [10, 'Floor boss'], [15, 'Floor captain'], [20, 'Pit boss'], [30, 'House legend'], [40, 'Grand master']];

export const levelTitle = (level) => {
  let title = LEVEL_TITLES[0][1];
  for (const [from, name] of LEVEL_TITLES) if (level >= from) title = name;
  return title;
};
