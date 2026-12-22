import { P, M, S, W } from "./_kit.mjs";

export default P("literature", [
  M(
    "lit-tragedy",
    "In the conventional structure of a five-act tragedy, the turning point at which the protagonist's fortunes reverse is",
    [
      S(
        "Open with the exposition",
        "text",
        "The exposition introduces the setting, the protagonist and the initial situation; the seed of the conflict is planted.",
        "The exposition orients the audience before the conflict develops.",
        [
          W(
            "Begin with the catastrophe",
            "The play opens with the hero's death and explains it later in flashback.",
            "Classical tragedy begins with exposition, not the catastrophe; the ending resolves what the exposition sets up.",
          ),
          W(
            "Start at the climax",
            "The play opens at the moment of highest tension.",
            "Opening at the climax would remove the rising action that gives the climax its force; the exposition comes first.",
          ),
        ],
      ),
      S(
        "Build the rising action",
        "text",
        "A series of decisions and complications builds tension and draws the protagonist towards the crisis.",
        "The protagonist's hamartia (tragic flaw) often drives these choices.",
        [
          W(
            "Resolve the conflict here",
            "The rising action ends with the conflict already settled.",
            "Rising action heightens the conflict; resolution belongs to the falling action and denouement.",
          ),
          W(
            "Introduce the setting for the first time",
            "The rising action pauses to introduce the characters and setting.",
            "Introducing characters and setting is the exposition, which precedes rising action.",
          ),
        ],
      ),
      S(
        "Reach the climax",
        "text",
        "The climax is the turning point: the protagonist's fortunes reverse and the outcome becomes inevitable.",
        "In tragedy this is often the moment of recognition (anagnorisis) or reversal (peripeteia).",
        [
          W(
            "Call the denouement the turning point",
            "The denouement is the turning point where the hero's fortunes reverse.",
            "The denouement unties the plot after the climax; it is the resolution, not the turning point.",
          ),
          W(
            "Treat falling action as the peak",
            "The falling action is the moment of reversal and highest tension.",
            "Falling action follows the climax and shows its consequences; the reversal itself is the climax.",
          ),
        ],
      ),
      S(
        "Unwind through falling action and denouement",
        "text",
        "The falling action shows the consequences of the turning point, and the denouement resolves the remaining tensions, often ending in the hero's downfall.",
        "The denouement or catastrophe closes the tragic action.",
        [
          W(
            "Start a new subplot",
            "The falling action introduces a fresh complication for the next act.",
            "New complications belong to rising action; falling action releases tension already created.",
          ),
          W(
            "Return to the opening situation",
            "The denouement repeats the opening situation with no change.",
            "The denouement resolves the conflict; it does not reset the play to its opening state.",
          ),
        ],
      ),
    ],
    "The climax",
    ["The exposition", "The falling action", "The denouement"],
    "Tragic plot structure moves from exposition through rising action to the climax — the turning point where the protagonist's fortunes reverse — then through falling action to the denouement, which resolves the conflict.",
  ),
]);
