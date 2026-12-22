import { P, M, S, W } from "./_kit.mjs";

export default P("government", [
  M(
    "gov-institutions",
    "A bill introduced in the House of Representatives has just passed its second reading. Work through the legislative procedure: the next stage is",
    [
      S(
        "Commit to the standing committee",
        "text",
        "After the second reading, the bill is committed to the relevant standing committee, which examines it clause by clause and may amend it.",
        "Committee stage is where the detail is scrutinised; the second reading debate has already settled the general principle.",
        [
          W(
            "Send it straight for assent",
            "The Clerk forwards the bill directly to the President after the second reading.",
            "The bill must still pass committee, report and third-reading stages in both chambers before it can go for assent.",
          ),
          W(
            "Call a national referendum",
            "The Speaker calls a national referendum on the bill after the second reading.",
            "A referendum is not part of the ordinary National Assembly law-making process; the bill continues to the committee stage.",
          ),
        ],
      ),
      S(
        "Report stage and third reading",
        "text",
        "The committee reports its amendments to the whole House; the House debates the report and takes the third reading, voting on the bill as amended.",
        "Third reading is the final vote on the bill in the originating chamber.",
        [
          W(
            "Restart from first reading",
            "The House sends the bill back to first reading after committee scrutiny.",
            "First reading is only formal introduction; after committee scrutiny the bill proceeds to the report and third reading.",
          ),
          W(
            "Treat amendments as killing the bill",
            "The bill lapses automatically because the committee amended some clauses.",
            "Amendments do not kill a bill; the House considers the committee's report at third reading.",
          ),
        ],
      ),
      S(
        "Seek the Senate's concurrence",
        "text",
        "The bill is sent to the Senate, which follows its own readings and committee stages; the Senate must concur on the same text before the bill goes to the President.",
        "Both chambers must pass the identical bill; a disagreement over amendments goes to a conference committee.",
        [
          W(
            "Present to the President while the Senate waits",
            "The Speaker sends the bill to the President immediately after the House's third reading.",
            "Except for the limited money-bill convention, bills must pass both chambers before presentation for assent; the Senate must concur.",
          ),
          W(
            "Let the Senate rewrite it alone",
            "The Senate rewrites the bill and sends its version straight to the President without the House agreeing.",
            "If the Senate amends the bill, the House must agree to the amendment; both chambers must concur on the final text.",
          ),
        ],
      ),
      S(
        "Presidential assent",
        "text",
        "The Clerk presents the bill to the President, who signifies assent within 30 days; with the President's signature the bill becomes law.",
        "Under the 1999 Constitution the President has 30 days to signify assent; if assent is withheld, the National Assembly may override by two-thirds in each chamber.",
        [
          W(
            "Chief Justice signs it",
            "The Chief Justice of Nigeria signs the bill into law.",
            "Assent is the President's constitutional role, not the Chief Justice's; the judiciary interprets laws rather than enacting them.",
          ),
          W(
            "One chamber is enough",
            "A bill passed by the House of Representatives becomes law on its own.",
            "After both chambers pass it, the bill still needs presidential assent, or a two-thirds override in each chamber.",
          ),
        ],
      ),
    ],
    "The bill is committed to the relevant standing committee for clause-by-clause scrutiny.",
    [
      "The bill is sent directly to the President for assent.",
      "The bill is debated for the first time on the floor of the House.",
      "A national referendum is held to approve the bill.",
    ],
    "After the second reading the House commits the bill to committee for detailed scrutiny, then takes the report and third reading, seeks the Senate's concurrence, and presents the bill to the President for assent (or overrides a withheld assent by two-thirds in each chamber).",
  ),

  M(
    "gov-elections",
    "A losing candidate wants to challenge the declaration of a presidential election result. Work through the legal process: the first step is",
    [
      S(
        "File the petition within 21 days",
        "text",
        "An aggrieved candidate files a presidential election petition at the Presidential Election Petition Court within 21 days after the result is declared.",
        "The Electoral Act sets a strict 21-day window after the declaration of the result.",
        [
          W(
            "Wait until after inauguration",
            "The petitioner waits until the winner is sworn in, then files within 180 days.",
            "The Electoral Act sets a strict 21-day window after the declaration of result; delay defeats the petition.",
          ),
          W(
            "Petition INEC to cancel the result",
            "The candidate writes a petition to INEC asking it to nullify the declared result.",
            "INEC declares results; only an election petition court can nullify an election, and the court petition must be filed within 21 days.",
          ),
        ],
      ),
      S(
        "Hear the petition at the tribunal",
        "text",
        "The petition is heard by a panel of judges of the Presidential Election Petition Court, which takes evidence and arguments from the petitioner, INEC and the returned candidate.",
        "The court sits as a panel; all parties are given a hearing before any relief is granted.",
        [
          W(
            "One judge decides alone",
            "A single judge of the Court of Appeal hears the petition without a panel.",
            "The Presidential Election Petition Court sits as a panel; a single judge is not the trial body for a presidential petition.",
          ),
          W(
            "The Senate decides the winner",
            "The Senate hears the petition and votes on the result.",
            "The Senate has no power to try an election petition; that is the job of the election petition court.",
          ),
        ],
      ),
      S(
        "Deliver judgment",
        "text",
        "The court delivers its judgment, either dismissing the petition or nullifying the election and ordering a fresh one where the grounds are proved.",
        "Grounds include non-compliance with the Electoral Act and corrupt practices that substantially affected the result.",
        [
          W(
            "Rewrite the result without a hearing",
            "The court orders INEC to change the declared figures without taking evidence.",
            "The court must hear evidence and argument from all parties before granting any relief; it cannot act without a hearing.",
          ),
          W(
            "Leave INEC to approve the judgment",
            "The judgment takes effect only after INEC reviews and approves it.",
            "INEC is a party to the petition and is bound by the court's judgment; it does not review it.",
          ),
        ],
      ),
      S(
        "Appeal to the Supreme Court",
        "text",
        "A party dissatisfied with the judgment may appeal to the Supreme Court within 14 days of the judgment, and the Supreme Court's decision is final.",
        "Appeals on presidential election petitions go directly to the Supreme Court and must be resolved within 60 days of filing.",
        [
          W(
            "Appeal to the Court of Appeal",
            "The losing party appeals from the petition court to the Court of Appeal.",
            "For presidential election petitions, the appeal goes from the trial court directly to the Supreme Court.",
          ),
          W(
            "No appeal is allowed",
            "The petition court's judgment is final and cannot be appealed.",
            "The Constitution provides for an appeal to the Supreme Court in presidential election petitions.",
          ),
        ],
      ),
    ],
    "An aggrieved candidate files a petition at the Presidential Election Petition Court within 21 days of the declaration of result.",
    [
      "The candidate petitions INEC to cancel the election before going to court.",
      "The Senate investigates the result and orders a fresh election.",
      "The losing candidate waits until after the inauguration, then files a petition within 180 days.",
    ],
    "A presidential election petition is filed within 21 days of the declaration of result, heard by the Presidential Election Petition Court, decided by judgment, and appealable within 14 days directly to the Supreme Court, which gives a final decision.",
  ),

  M(
    "gov-federalism",
    "A State House of Assembly wants to create a new local government area. Under the 1999 Constitution, the first step in the procedure is",
    [
      S(
        "Pass the bill by two-thirds in the State House",
        "text",
        "The bill for the creation of a local government area is read three times and passed by a two-thirds majority of members of the State House of Assembly.",
        "Section 8(3) requires more than a simple majority in the state legislature.",
        [
          W(
            "Hold the referendum before the bill",
            "The State House first conducts a referendum in the proposed area, then begins the bill.",
            "The law places the State House's three readings and two-thirds passage ahead of the referendum.",
          ),
          W(
            "Ask the National Assembly to create it directly",
            "The National Assembly passes a law creating the new local government area.",
            "Local government areas are created by a law of the State House of Assembly under s.8(3), following the prescribed procedure; the National Assembly does not create it directly.",
          ),
        ],
      ),
      S(
        "Approve the bill by referendum",
        "text",
        "The bill is then approved by a referendum by a majority of people in the area that will be affected by the creation of the new local government area.",
        "The referendum is held in the affected area, not across the whole state.",
        [
          W(
            "Hold a statewide referendum",
            "Voters in every local government area of the state decide the question in a statewide referendum.",
            "The Constitution requires majority approval by the people of the affected area, not the whole state.",
          ),
          W(
            "Let the state electoral commission decide",
            "The State Independent Electoral Commission approves the creation by resolution.",
            "The Constitution specifies a referendum of the people of the affected area, not a decision by an electoral commission.",
          ),
        ],
      ),
      S(
        "Present the bill to the Governor",
        "text",
        "The bill, having passed the House and the referendum, is presented to the Governor, who assents to it.",
        "A bill becomes a state law only with the Governor's assent.",
        [
          W(
            "Send the bill to the President",
            "The bill goes to the President of Nigeria for assent.",
            "Creating a local government area is a state law matter; the Governor assents, not the President.",
          ),
          W(
            "Send the bill to INEC for registration",
            "The state sends the bill to INEC to register the new council.",
            "INEC does not assent to state laws; the Governor's assent completes the law.",
          ),
        ],
      ),
      S(
        "The state law creates the new LGA",
        "text",
        "The assented bill becomes a state law establishing the new local government area, with its headquarters and boundaries as defined in the law.",
        "Once the law is made, the new local government area exists as provided in it.",
        [
          W(
            "An existing council can veto it",
            "The law fails if any existing local government council passes a resolution against it.",
            "There is no veto by an existing council in s.8(3); the enumerated steps complete the creation.",
          ),
          W(
            "The National Assembly must ratify it",
            "The new local government area exists only after the National Assembly ratifies the state law.",
            "No further National Assembly ratification is required under s.8(3); the State House bill, referendum and Governor's assent complete the process.",
          ),
        ],
      ),
    ],
    "The State House of Assembly reads the bill three times and passes it by a two-thirds majority.",
    [
      "A referendum is held in the proposed area before the bill is introduced.",
      "The National Assembly passes a resolution approving the new local government area.",
      "INEC conducts a delimitation exercise and registers the new council.",
    ],
    "Section 8(3) of the 1999 Constitution requires the State House of Assembly to pass the bill by a two-thirds majority, the affected area's people to approve it by referendum, and the Governor to assent before the new local government area is created by state law.",
  ),

  M(
    "gov-constitution",
    "The President withholds assent to a bill passed by the National Assembly. Work through the constitutional override: the first step is",
    [
      S(
        "Return the bill with reasons",
        "text",
        "Where the President withholds assent, the President returns the bill to the National Assembly with a statement of reasons within 30 days.",
        "The Constitution requires the President to return the bill with reasons so the legislature can reconsider it.",
        [
          W(
            "Dissolve the National Assembly",
            "The President dissolves the National Assembly and calls a fresh election.",
            "Withholding assent does not dissolve the legislature; the President must return the bill with reasons within 30 days.",
          ),
          W(
            "Let it become law after 30 days",
            "The bill automatically becomes law after 30 days even if the President does nothing.",
            "The Constitution's remedy is legislative reconsideration and a two-thirds override; mere delay does not turn a bill into law.",
          ),
        ],
      ),
      S(
        "Originating chamber re-passes by two-thirds",
        "text",
        "The chamber in which the bill originated reconsiders it and passes it again by a two-thirds majority of its members.",
        "If the bill was introduced in the House of Representatives, the House votes first.",
        [
          W(
            "Use a simple majority",
            "The chamber passes the bill again by a simple majority of members present.",
            "An override requires a two-thirds majority of all members of each chamber, not a simple majority.",
          ),
          W(
            "Only the Senate votes",
            "The Senate alone votes to override and sends the bill back to the President.",
            "Each chamber must separately pass the bill again by a two-thirds majority; one chamber alone cannot override.",
          ),
        ],
      ),
      S(
        "Other chamber re-passes by two-thirds",
        "text",
        "The other chamber also reconsiders the bill and passes it by a two-thirds majority of its members.",
        "Both chambers must independently muster two-thirds.",
        [
          W(
            "Joint sitting decides by simple majority",
            "A joint sitting of both chambers votes on the override by simple majority.",
            "The Constitution requires each chamber to pass the bill again by a two-thirds majority; there is no joint-sitting override.",
          ),
          W(
            "Hold a referendum",
            "The override must be approved by a referendum of voters.",
            "The constitutional override is parliamentary: two-thirds in each chamber, with no referendum required.",
          ),
        ],
      ),
      S(
        "Bill becomes law without assent",
        "text",
        "Once both chambers pass the bill again by two-thirds, it becomes law without the President's assent.",
        "The Constitution treats the two-thirds re-passage by each chamber as completing the law.",
        [
          W(
            "President can refuse a second time",
            "The President may withhold assent again and the bill fails.",
            "After a two-thirds override by each chamber, the President's assent is no longer required; the bill becomes law.",
          ),
          W(
            "Chief Justice signs instead",
            "The Chief Justice signs the bill when the President refuses assent.",
            "The Constitution does not give the Chief Justice a signing role; the legislative override itself makes the bill law.",
          ),
        ],
      ),
    ],
    "The President returns the bill to the National Assembly with a statement of reasons within 30 days.",
    [
      "The National Assembly is immediately dissolved for a fresh election.",
      "The bill automatically becomes law after 30 days without any further vote.",
      "The Supreme Court orders the President to sign the bill.",
    ],
    "Under s.58 of the 1999 Constitution, the President returns a bill with reasons within 30 days; each chamber may then re-pass it by a two-thirds majority, after which it becomes law without the President's assent.",
  ),
]);
