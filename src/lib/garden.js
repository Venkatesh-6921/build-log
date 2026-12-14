// The streak as a plant. Pure: the vine only knows how many leaves to grow.

export const VINE_MAX = 12;

export function gardenShape(streak) {
  const count = Math.min(Math.max(streak, 0), VINE_MAX);
  return {
    streak,
    leaves: Array.from({ length: count }, (_, index) => index),
    seed: streak === 0,
    flower: streak >= 7,
    goldFlower: streak >= 30,
    extra: Math.max(0, streak - VINE_MAX),
  };
}
