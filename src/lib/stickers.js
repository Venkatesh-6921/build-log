// Milestones as stickers. Pure: the board says which are earned and what the
// next one asks for.

const nightHour = (timestamp) => {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return false;
  const hour = date.getHours();
  return hour >= 20 || hour < 5;
};

export const STICKERS = [
  {
    id: "first-mark",
    name: "First mark",
    hint: "Write one line",
    earned: ({ entries }) => entries.length > 0,
  },
  {
    id: "seven-days",
    name: "Seven days",
    hint: "Seven days in a row",
    earned: ({ longest }) => longest >= 7,
  },
  {
    id: "three-projects",
    name: "Three projects",
    hint: "Write for three projects",
    earned: ({ projectCount }) => projectCount >= 3,
  },
  {
    id: "first-backup",
    name: "Backup",
    hint: "Export your log once",
    earned: ({ lastExport }) => Boolean(lastExport),
  },
  {
    id: "night-owl",
    name: "Night owl",
    hint: "Write after 8pm",
    earned: ({ entries }) => entries.some((entry) => nightHour(entry.addedAt)),
  },
];

export function stickerBoard(input) {
  return STICKERS.map((sticker) => ({
    id: sticker.id,
    name: sticker.name,
    hint: sticker.hint,
    earned: sticker.earned(input),
  }));
}
