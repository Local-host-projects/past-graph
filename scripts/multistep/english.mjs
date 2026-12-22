import { P, M, S, W } from "./_kit.mjs";

export default P("english", [
  M(
    "lexis-structure",
    "You are planning an argumentative essay on a national issue. Work through the plan for a coherent essay: the first move is",
    [
      S(
        "State a clear thesis",
        "text",
        "Open with a hook and a precise thesis that states your position, then signal the line of argument.",
        "The thesis is the controlling idea; every paragraph must serve it.",
        [
          W(
            "List every point on both sides",
            "Begin by listing all the points for and against without taking a position.",
            "An argumentative essay needs a clear stand; a neutral list has no thesis to develop.",
          ),
          W(
            "Open with the conclusion",
            "Start with the concluding paragraph, then supply the argument afterwards.",
            "A conclusion sums up an argument already made; opening with it confuses the structure and reveals no reasoning.",
          ),
        ],
      ),
      S(
        "Build claim + evidence + explanation",
        "text",
        "Each body paragraph states a claim, supports it with evidence or example, and explains how the evidence proves the claim.",
        "Keep one main idea per paragraph and tie it back to the thesis (PEEL).",
        [
          W(
            "Pile examples without explanation",
            "Give as many examples as possible without linking them to the claim.",
            "Examples alone do not prove a claim; the writer must explain how the evidence supports the point.",
          ),
          W(
            "Use one long paragraph",
            "Put all claims and examples in a single paragraph with no topic sentences.",
            "Examiners expect paragraphing; one block of text hides the structure of the argument.",
          ),
        ],
      ),
      S(
        "Address and refute the counterargument",
        "text",
        "Acknowledge the strongest opposing view, then refute it or concede its limits, showing why your position still stands.",
        "A counterargument handled fairly strengthens an argumentative essay.",
        [
          W(
            "Ignore the opposing view",
            "Never mention the other side so the essay looks one-sided.",
            "Ignoring counterarguments weakens the essay; addressing and refuting them shows critical thinking.",
          ),
          W(
            "Sit on the fence",
            "Agree with both sides and conclude that every view is equally right.",
            "A concession is not surrender; the essay must still return to and defend its thesis.",
          ),
        ],
      ),
      S(
        "Conclude by reinforcing the thesis",
        "text",
        "Conclude by restating the thesis in fresh words, summarising the main lines of support and ending with a clear takeaway.",
        "Do not introduce a new argument in the conclusion.",
        [
          W(
            "Raise a brand-new argument",
            "Use the conclusion to raise a fresh argument that was never developed.",
            "A new point in the conclusion is undeveloped and unbalances the essay; the conclusion should synthesise what has been argued.",
          ),
          W(
            "Copy the introduction word for word",
            "Repeat the opening paragraph verbatim as the conclusion.",
            "Slavish repetition adds nothing; the conclusion should synthesise the argument rather than duplicate the introduction.",
          ),
        ],
      ),
    ],
    "Open with a hook and a precise thesis that states your position.",
    [
      "List all the points for and against without stating a position.",
      "Begin with the conclusion and then supply supporting points.",
      "Start with a long series of examples before stating any claim.",
    ],
    "An argumentative essay is built from a clear thesis, body paragraphs that prove claims with explained evidence, a counterargument that is addressed and refuted, and a conclusion that reinforces the thesis without introducing new material.",
  ),
]);
