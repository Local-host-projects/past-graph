import { P, M, S, W } from "./_kit.mjs";

export default P("civic", [
  M(
    "civ-constitution",
    "A bill to amend an ordinary (non-entrenched) provision of the 1999 Constitution is introduced in the National Assembly. Work through the amendment procedure: the first requirement is",
    [
      S(
        "Two-thirds of each chamber",
        "text",
        "The amendment bill is passed by a two-thirds majority of all members of each chamber of the National Assembly.",
        "Section 9(2) requires a two-thirds majority in each House for an ordinary amendment.",
        [
          W(
            "Simple majority in one chamber",
            "Only the House of Representatives needs a simple majority to pass the amendment.",
            "Both chambers must pass the amendment, each by a two-thirds majority of all its members.",
          ),
          W(
            "Four-fifths of each chamber",
            "The bill needs a four-fifths majority of each chamber to pass.",
            "Four-fifths is required only for entrenched provisions under s.9(3); an ordinary provision needs two-thirds.",
          ),
        ],
      ),
      S(
        "State Houses of Assembly approve",
        "text",
        "The amendment is approved by resolution of the Houses of Assembly of at least two-thirds of all the states.",
        "Two-thirds of the 36 State Houses of Assembly — at least 24 states — must approve.",
        [
          W(
            "Simple majority of state assemblies",
            "At least half of the State Houses of Assembly must approve the amendment.",
            "The threshold is two-thirds of all the states, not a simple majority.",
          ),
          W(
            "State governors approve instead",
            "The governors of the states sign the amendment resolution.",
            "Approval is by resolution of the State Houses of Assembly, not by the state governors.",
          ),
        ],
      ),
      S(
        "Present to the President for assent",
        "text",
        "The amendment bill is presented to the President for assent; with assent it becomes part of the Constitution.",
        "Under s.9(2), the bill is presented to the President for assent after the state assemblies approve it.",
        [
          W(
            "Chief Justice proclaims it",
            "The Chief Justice declares the amendment part of the Constitution.",
            "The President assents to the amendment after the state assemblies' approval; the Chief Justice is not part of the amendment process.",
          ),
          W(
            "INEC holds a referendum",
            "INEC conducts a national referendum to ratify the amendment.",
            "The Constitution's amendment process uses parliamentary and state-assembly approval plus presidential assent, not a referendum.",
          ),
        ],
      ),
      S(
        "The amendment takes effect",
        "text",
        "Once the President assents, the amendment is part of the Constitution and takes effect according to its terms; no further ratification is required for this ordinary amendment.",
        "Entrenched provisions such as fundamental rights would also need four-fifths majorities in each chamber under s.9(3).",
        [
          W(
            "Four-fifths needed for every amendment",
            "Even an ordinary amendment needs four-fifths of each chamber before it can pass.",
            "Four-fifths applies only to entrenched provisions; this ordinary amendment needs the two-thirds thresholds.",
          ),
          W(
            "A referendum is needed after assent",
            "A national referendum must approve the amendment after presidential assent.",
            "No referendum is required by the s.9 procedure for amending the Constitution; approval is by the National Assembly and the State Houses of Assembly.",
          ),
        ],
      ),
    ],
    "Two-thirds of all members of each chamber of the National Assembly pass the bill.",
    [
      "A simple majority of the House of Representatives alone passes the bill.",
      "Four-fifths of all members of each chamber pass the bill.",
      "A national referendum approves the amendment before it goes to the states.",
    ],
    "Under s.9(2) of the 1999 Constitution, an ordinary amendment needs a two-thirds majority in each chamber of the National Assembly, approval by resolutions of at least two-thirds of the State Houses of Assembly, and the President's assent. Entrenched provisions under s.9(3) require four-fifths in each chamber instead.",
  ),
]);
