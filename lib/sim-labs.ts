import type { Sim } from "./types";

/**
 * One lab card per simulation. These are not a second control panel: they are
 * concrete things to try with the handles already on the board, plus the exam
 * idea the board makes visible. Free users keep them on every unlocked sim.
 */
export type SimLab = {
  brief: string;
  challenges: string[];
  note: string;
};

export const SIM_LABS: Record<Sim["kind"], SimLab> = {
  projectile: {
    brief: "Aim with the cannon handle or the sliders, then release. The board is the proof, not the paragraph.",
    challenges: [
      "Hit the target at 140 m with the lowest launch speed you can.",
      "Set the target to 200 m, then find two angles that both hit it with the same speed.",
      "Raise the platform to 40 m; explain why the same speed now lands further.",
      "Turn air resistance on and compare the landing point with the prediction.",
    ],
    note: "Range peaks near 45° only when launch and landing heights match and drag is off. Height, gravity and air resistance all move the best angle.",
  },
  wave: {
    brief: "Use the amplitude handle and the wavelength ruler, not a play button.",
    challenges: [
      "Double the amplitude without moving the wavelength.",
      "Set a wavelength of 2 m and read the frequency the board reports.",
      "Stretch the wavelength until the frequency halves.",
    ],
    note: "The source sets the frequency. In this model v = fλ, so wavelength and frequency trade off at fixed speed.",
  },
  ohm: {
    brief: "Change one quantity at a time so the lamp tells you what the numbers mean.",
    challenges: [
      "Double the cell voltage; predict the current before you release the handle.",
      "Halve the resistance and watch the lamp, not just the ammeter.",
      "Set a current of 0.5 A using both controls.",
    ],
    note: "V = IR is the map, but a real lamp's resistance rises with temperature, so the current is not perfectly linear.",
  },
  punnett: {
    brief: "Cycle the parent cards and read the grid, the colours and the tally together.",
    challenges: [
      "Cross two heterozygotes and read the expected ratio.",
      "Find a cross with no recessive offspring.",
      "Make a 1:1 ratio and name both parent genotypes.",
    ],
    note: "Expected ratios are probabilities per offspring, not guarantees for a small family.",
  },
  demand: {
    brief: "Move a curve, then read the crossing. A shift is not the same as a slide along the curve.",
    challenges: [
      "Shift demand up; mark the new price and quantity before moving anything else.",
      "Move supply down without touching demand; explain the price change.",
      "Make equilibrium quantity fall while demand stays put.",
    ],
    note: "A shift moves the whole curve. A movement along the curve is a response to price, not a change in demand.",
  },
  snell: {
    brief: "Drag the source, then swap the media. The normal is the line every angle is measured from.",
    challenges: [
      "Find the angle where the ray runs along the boundary.",
      "Swap the media and find the new critical angle.",
      "Set the angle of incidence to 0° and check what actually bends.",
    ],
    note: "n₁ sin θ₁ = n₂ sin θ₂. Total internal reflection only happens going from the denser to the less dense medium.",
  },
};
