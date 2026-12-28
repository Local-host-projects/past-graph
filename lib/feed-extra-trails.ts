import type { TrailItem } from "./step-feed";

/**
 * More authored multi-step trails that ride the regular feed as normal slides.
 * Every option is a legal-looking move from the current state; wrong moves
 * carry the exact misconception they represent. No generated filler.
 */

const CHEM_MOLE_BRIDGE: TrailItem = {
  id: "chem-mole-bridge",
  kind: "equation",
  subject: "chemistry",
  topic: "stoichiometry",
  kicker: "Chemistry · Stoichiometry",
  title: "From grams to moles to grams",
  goal: "Find the mass of NaCl formed when 8.0 g of NaOH reacts completely with excess HCl. M(NaOH) = 40, M(NaCl) = 58.5 g mol⁻¹.",
  initial: "8.0 g NaOH + excess HCl → ? g NaCl",
  steps: [
    {
      id: "m1",
      title: "Step 1 · Mass to moles",
      prompt: "M(NaOH) = 40 g mol⁻¹. Which move converts 8.0 g of NaOH into moles?",
      options: [
        {
          id: "m1a",
          label: "n(NaOH) = 8.0 ÷ 40 = 0.20 mol",
          result: "n(NaOH) = 8.0 ÷ 40 = 0.20 mol",
          correct: true,
          why: "Moles = mass ÷ molar mass. Dividing 8.0 g by 40 g mol⁻¹ gives 0.20 mol.",
        },
        {
          id: "m1b",
          label: "n(NaOH) = 8.0 × 40 = 320 mol",
          result: "n(NaOH) = 320 mol",
          correct: false,
          why: "That multiplies by the molar mass. The unit check shows the error: g × g mol⁻¹ leaves g² mol⁻¹, not mol.",
        },
        {
          id: "m1c",
          label: "n(NaOH) = 40 ÷ 8.0 = 5.0 mol",
          result: "n(NaOH) = 5.0 mol",
          correct: false,
          why: "The fraction is upside down. Mass ÷ molar mass puts g over g mol⁻¹, so the grams cancel and moles remain.",
        },
      ],
    },
    {
      id: "m2",
      title: "Step 2 · Mole ratio",
      prompt: "The balanced equation is NaOH + HCl → NaCl + H₂O. If 0.20 mol NaOH reacts completely, how many moles of NaCl form?",
      options: [
        {
          id: "m2a",
          label: "0.20 mol NaCl — a 1:1 ratio",
          result: "n(NaCl) = 0.20 mol",
          correct: true,
          why: "One mole of NaOH produces one mole of NaCl. The coefficients are both 1.",
        },
        {
          id: "m2b",
          label: "0.40 mol NaCl — double the NaOH",
          result: "n(NaCl) = 0.40 mol",
          correct: false,
          why: "Doubling would need a coefficient of 2 in front of NaCl in the balanced equation. It is 1.",
        },
        {
          id: "m2c",
          label: "0.10 mol NaCl — half the NaOH",
          result: "n(NaCl) = 0.10 mol",
          correct: false,
          why: "Halving assumes a 2:1 NaOH:NaCl ratio. The equation shows 1 NaOH to 1 NaCl.",
        },
      ],
    },
    {
      id: "m3",
      title: "Step 3 · Moles back to mass",
      prompt: "You have 0.20 mol NaCl and M(NaCl) = 58.5 g mol⁻¹. What mass is formed?",
      options: [
        {
          id: "m3a",
          label: "m = 0.20 × 58.5 = 11.7 g",
          result: "m(NaCl) = 11.7 g",
          correct: true,
          why: "Mass = moles × molar mass: 0.20 mol × 58.5 g mol⁻¹ = 11.7 g.",
        },
        {
          id: "m3b",
          label: "m = 0.20 ÷ 58.5 = 0.0034 g",
          result: "m(NaCl) = 0.0034 g",
          correct: false,
          why: "Dividing moles by molar mass gives g⁻¹ mol², not grams. Multiply when converting moles to grams.",
        },
        {
          id: "m3c",
          label: "m = 0.20 × 40 = 8.0 g",
          result: "m(NaCl) = 8.0 g",
          correct: false,
          why: "40 g mol⁻¹ is the molar mass of NaOH, not NaCl. Use the molar mass of the substance you are finding.",
        },
      ],
    },
  ],
  finale: {
    heading: "11.7 g of NaCl.",
    body: "8.0 g NaOH ÷ 40 g mol⁻¹ = 0.20 mol → 0.20 mol NaCl by the 1:1 ratio → 0.20 × 58.5 = 11.7 g NaCl. Every stoichiometry path crosses the mole bridge: grams → moles → mole ratio → moles → grams.",
  },
};

const PHYS_PROJECTILE_SPLIT: TrailItem = {
  id: "phys-projectile-split",
  kind: "equation",
  subject: "physics",
  topic: "kinematics",
  kicker: "Physics · Projectile motion",
  title: "Split one projectile into two stories",
  goal: "A ball is kicked at 20 m s⁻¹ at 30° above the horizontal. Taking g = 10 m s⁻², find the total time of flight and the horizontal range.",
  initial: "u = 20 m s⁻¹ at 30° · g = 10 m s⁻²",
  steps: [
    {
      id: "p1",
      title: "Step 1 · Components",
      prompt: "Resolve the initial velocity into horizontal and vertical parts.",
      options: [
        {
          id: "p1a",
          label: "uₓ = 20 cos 30° = 17.3 m s⁻¹; u_y = 20 sin 30° = 10 m s⁻¹",
          result: "uₓ = 17.3 m s⁻¹ · u_y = 10 m s⁻¹",
          correct: true,
          why: "The angle is measured from the horizontal, so the adjacent component (horizontal) uses cos and the opposite (vertical) uses sin.",
        },
        {
          id: "p1b",
          label: "uₓ = 20 sin 30° = 10 m s⁻¹; u_y = 20 cos 30° = 17.3 m s⁻¹",
          result: "uₓ = 10 m s⁻¹ · u_y = 17.3 m s⁻¹",
          correct: false,
          why: "The cos/sin roles are swapped. The angle is from the horizontal, so the horizontal part is u cos θ.",
        },
        {
          id: "p1c",
          label: "uₓ = 20 m s⁻¹; u_y = 20 m s⁻¹",
          result: "uₓ = 20 m s⁻¹ · u_y = 20 m s⁻¹",
          correct: false,
          why: "Both components cannot equal the full speed. The parts must satisfy uₓ² + u_y² = u² and here they would not.",
        },
      ],
    },
    {
      id: "p2",
      title: "Step 2 · Time of flight",
      prompt: "The ball returns to the same height it was kicked from. Which calculation gives the total time in the air?",
      options: [
        {
          id: "p2a",
          label: "T = 2u_y ÷ g = (2 × 10) ÷ 10 = 2.0 s",
          result: "T = 2.0 s",
          correct: true,
          why: "Vertical motion decides time: the ball rises for u_y ÷ g = 1 s and falls back for the same 1 s, so T = 2u_y ÷ g.",
        },
        {
          id: "p2b",
          label: "T = u_y ÷ g = 10 ÷ 10 = 1.0 s",
          result: "T = 1.0 s",
          correct: false,
          why: "That is only the time to reach the top. The ball must also fall back to the ground, doubling the time to 2.0 s.",
        },
        {
          id: "p2c",
          label: "T = 2uₓ ÷ g = (2 × 17.3) ÷ 10 = 3.46 s",
          result: "T = 3.46 s",
          correct: false,
          why: "Gravity acts vertically, so it changes u_y, not uₓ. Horizontal velocity does not set the flight time.",
        },
      ],
    },
    {
      id: "p3",
      title: "Step 3 · Horizontal range",
      prompt: "With T = 2.0 s and uₓ = 17.3 m s⁻¹, what horizontal distance does the ball cover?",
      options: [
        {
          id: "p3a",
          label: "R = uₓ × T = 17.3 × 2.0 = 34.6 m",
          result: "R = 34.6 m",
          correct: true,
          why: "Horizontal velocity is constant (ignoring air resistance), so distance = horizontal speed × time.",
        },
        {
          id: "p3b",
          label: "R = u_y × T = 10 × 2.0 = 20.0 m",
          result: "R = 20.0 m",
          correct: false,
          why: "Vertical velocity does not move the ball sideways. Range uses the horizontal component uₓ.",
        },
        {
          id: "p3c",
          label: "R = u × T = 20 × 2.0 = 40.0 m",
          result: "R = 40.0 m",
          correct: false,
          why: "Using the full launch speed treats the velocity as entirely horizontal. Only uₓ carries the ball along the ground.",
        },
      ],
    },
  ],
  finale: {
    heading: "T = 2.0 s, R ≈ 34.6 m.",
    body: "Horizontal and vertical motions are independent stories joined by time. Vertical motion fixes T = 2u sin θ ÷ g = 2.0 s; horizontal motion turns that time into range R = u cos θ × T = 34.6 m.",
  },
};

const BIO_MONO_HYBRID: TrailItem = {
  id: "bio-mono-hybrid",
  kind: "equation",
  subject: "biology",
  topic: "genetics",
  kicker: "Biology · Genetics",
  title: "Build the Aa × Aa cross",
  goal: "Cross two heterozygous parents (Aa × Aa) and derive the genotype and phenotype ratios of the offspring.",
  initial: "Aa × Aa",
  steps: [
    {
      id: "g1",
      title: "Step 1 · Gametes",
      prompt: "Each parent is Aa. Which gametes can each parent produce?",
      options: [
        {
          id: "g1a",
          label: "A and a — two equally likely gamete types",
          result: "Gametes: A and a",
          correct: true,
          why: "Alleles separate in meiosis, so a heterozygote Aa puts A in half its gametes and a in the other half.",
        },
        {
          id: "g1b",
          label: "Only Aa — the alleles stay together",
          result: "Gametes: Aa only",
          correct: false,
          why: "Gametes are haploid. Homologous alleles separate during meiosis, so a gamete carries one allele, not the pair.",
        },
        {
          id: "g1c",
          label: "AA and aa only",
          result: "Gametes: AA and aa",
          correct: false,
          why: "A gamete cannot carry two copies of the gene. Each gamete gets one allele, A or a.",
        },
      ],
    },
    {
      id: "g2",
      title: "Step 2 · Fertilisation",
      prompt: "Combine the gametes in a Punnett square. Which four offspring genotypes appear?",
      options: [
        {
          id: "g2a",
          label: "AA, Aa, Aa, aa",
          result: "AA · Aa · Aa · aa",
          correct: true,
          why: "A from one parent with A or a from the other, and a with A or a, gives AA, Aa, Aa and aa.",
        },
        {
          id: "g2b",
          label: "AA, AA, aa, aa",
          result: "AA · AA · aa · aa",
          correct: false,
          why: "That is what happens if gametes pair only with their own kind. Aa parents produce both A and a gametes, so mixed pairs give Aa.",
        },
        {
          id: "g2c",
          label: "AA, Aa, Aa, Aa",
          result: "AA · Aa · Aa · Aa",
          correct: false,
          why: "The aa box comes from an a gamete meeting an a gamete. You only get four Aa boxes if the parents are AA × aa.",
        },
      ],
    },
    {
      id: "g3",
      title: "Step 3 · Genotype ratio",
      prompt: "Count the four genotypes. What is the genotypic ratio?",
      options: [
        {
          id: "g3a",
          label: "1 AA : 2 Aa : 1 aa",
          result: "Genotypic ratio 1 : 2 : 1",
          correct: true,
          why: "One AA, two Aa and one aa out of four offspring gives 1:2:1.",
        },
        {
          id: "g3b",
          label: "3 AA : 1 aa",
          result: "Genotypic ratio 3 : 1",
          correct: false,
          why: "3:1 is the phenotype ratio when A is dominant. The genotypes include two heterozygotes Aa.",
        },
        {
          id: "g3c",
          label: "2 AA : 2 aa",
          result: "Genotypic ratio 2 : 2",
          correct: false,
          why: "That forgets the two heterozygous Aa offspring formed when unlike alleles meet.",
        },
      ],
    },
    {
      id: "g4",
      title: "Step 4 · Phenotype ratio",
      prompt: "If A is completely dominant over a, what phenotype ratio do the offspring show?",
      options: [
        {
          id: "g4a",
          label: "3 dominant : 1 recessive",
          result: "Phenotype ratio 3 : 1",
          correct: true,
          why: "AA, Aa and Aa all show the dominant phenotype; only aa shows the recessive one. So 3 dominant to 1 recessive.",
        },
        {
          id: "g4b",
          label: "1 dominant : 2 mixed : 1 recessive",
          result: "Phenotype ratio 1 : 2 : 1",
          correct: false,
          why: "With complete dominance, heterozygotes Aa look the same as AA. The recessive phenotype appears only in aa.",
        },
        {
          id: "g4c",
          label: "1 dominant : 1 recessive",
          result: "Phenotype ratio 1 : 1",
          correct: false,
          why: "1:1 is the outcome of a test cross (Aa × aa), not a cross between two heterozygotes.",
        },
      ],
    },
  ],
  finale: {
    heading: "1 : 2 : 1 genotypes, 3 : 1 phenotypes.",
    body: "Aa × Aa → gametes A and a from both parents → AA, Aa, Aa, aa → genotypic ratio 1 AA : 2 Aa : 1 aa → with complete dominance the phenotype ratio is 3 dominant : 1 recessive.",
  },
};

const GOV_ELECTION_ORDER: TrailItem = {
  id: "gov-election-order",
  kind: "timeline",
  subject: "government",
  topic: "gov-elections",
  kicker: "Government · Elections & electoral process",
  title: "Order a presidential election, from notice to oath",
  goal: "Arrange the main stages of a Nigerian presidential election in the order the electoral timetable runs them.",
  initial: "No stage recorded yet — the electoral commission is about to publish the timetable.",
  steps: [
    {
      id: "e1",
      title: "Stage 1 of 6 · The starting gun",
      prompt: "Before parties choose candidates or campaigns begin, what must the electoral commission do?",
      options: [
        {
          id: "e1a",
          label: "Publish the election timetable and notice, and display the voters' register",
          result: "1 · Notice & timetable: the commission publishes the election date, timetable and notice of election.",
          correct: true,
          why: "The electoral umpire opens the process by publishing the timetable and notice, which fixes the legal calendar every party follows.",
        },
        {
          id: "e1b",
          label: "Hold party primaries so candidates can start campaigning",
          result: "Party primaries",
          correct: false,
          why: "Primaries happen within the timetable after notice is published; they cannot come before the official calendar opens.",
        },
        {
          id: "e1c",
          label: "Swear in the President-elect",
          result: "Inauguration",
          correct: false,
          why: "Inauguration is the last step, after voting, collation and any petition. It cannot come first.",
        },
      ],
    },
    {
      id: "e2",
      title: "Stage 2 of 6 · After notice",
      prompt: "The timetable is published. What comes next for each political party?",
      options: [
        {
          id: "e2a",
          label: "Party primaries — parties choose their candidates",
          result: "2 · Party primaries: each party nominates its candidate for the election.",
          correct: true,
          why: "Following the notice and timetable, parties conduct primaries and submit their nominated candidates to the commission.",
        },
        {
          id: "e2b",
          label: "Polling day — voters cast their ballots",
          result: "Polling day",
          correct: false,
          why: "No candidate has been nominated yet. Polling comes after campaigns, which come after primaries.",
        },
        {
          id: "e2c",
          label: "Judiciary hears election petitions",
          result: "Election petitions",
          correct: false,
          why: "Election petitions can only follow an election and a declaration of results.",
        },
      ],
    },
    {
      id: "e3",
      title: "Stage 3 of 6 · Winning votes",
      prompt: "Candidates are nominated. What happens in the weeks before polling day?",
      options: [
        {
          id: "e3a",
          label: "Campaigns — parties persuade voters and candidates debate",
          result: "3 · Campaigns: parties hold rallies, advertise and put their manifestos before voters.",
          correct: true,
          why: "After nominations are submitted, the official campaign period runs up to polling day.",
        },
        {
          id: "e3b",
          label: "Collation of results from polling units",
          result: "Collation",
          correct: false,
          why: "You cannot collate results before votes have been cast. Campaigns precede polling.",
        },
        {
          id: "e3c",
          label: "Swearing-in of the winner",
          result: "Inauguration",
          correct: false,
          why: "The winner is not yet known while parties are still campaigning.",
        },
      ],
    },
    {
      id: "e4",
      title: "Stage 4 of 6 · The people vote",
      prompt: "Campaigning has closed. What is the next formal stage?",
      options: [
        {
          id: "e4a",
          label: "Polling day — accreditation, voting and counting at polling units",
          result: "4 · Polling day: accredited voters cast ballots; votes are counted and polling-unit results are recorded.",
          correct: true,
          why: "On polling day accredited voters vote, then the ballots are counted openly at each polling unit and the results recorded.",
        },
        {
          id: "e4b",
          label: "Declaration of the President-elect before any votes are counted",
          result: "Declaration",
          correct: false,
          why: "A declaration must rest on collated results. It cannot precede the voting and counting stages.",
        },
        {
          id: "e4c",
          label: "Party primaries again",
          result: "Primaries (repeat)",
          correct: false,
          why: "Primaries already fixed the candidates. Repeating them now would restart the election.",
        },
      ],
    },
    {
      id: "e5",
      title: "Stage 5 of 6 · Counting to the declaration",
      prompt: "Polling-unit results are counted. What follows?",
      options: [
        {
          id: "e5a",
          label: "Collation of results and declaration of the winner by the commission",
          result: "5 · Collation & declaration: results are collated and the commission declares the winner once the constitutional conditions are met.",
          correct: true,
          why: "Polling-unit results are collated at ward, local and state levels before the electoral commission makes the final declaration.",
        },
        {
          id: "e5b",
          label: "Inauguration of the President-elect",
          result: "Inauguration",
          correct: false,
          why: "Before inauguration there must be a valid declaration and any petitions resolved; collation comes before the declaration.",
        },
        {
          id: "e5c",
          label: "Opening of new party nominations",
          result: "New nominations",
          correct: false,
          why: "Nomination closed before polling day. It is not part of the results stage.",
        },
      ],
    },
    {
      id: "e6",
      title: "Stage 6 of 6 · The final step",
      prompt: "The winner has been declared and any election petition resolved. What closes the process?",
      options: [
        {
          id: "e6a",
          label: "Swearing-in of the President-elect at inauguration",
          result: "6 · Inauguration: the President-elect takes the oath of office and assumes power.",
          correct: true,
          why: "The oath of office transfers executive power to the declared winner and completes the electoral cycle.",
        },
        {
          id: "e6b",
          label: "A fresh voters' register display",
          result: "Voter registration",
          correct: false,
          why: "Voter registration belongs before the election, not after a winner has been declared.",
        },
        {
          id: "e6c",
          label: "Another round of campaigns",
          result: "Campaigns (repeat)",
          correct: false,
          why: "Campaigns ended before polling. Repeating them would undo the result the voters just gave.",
        },
      ],
    },
  ],
  finale: {
    heading: "Notice → primaries → campaigns → polling → collation → inauguration.",
    body: "Notice and timetable → party primaries and nominations → campaigns → polling day → collation and declaration (with any election petitions) → swearing-in. Each stage sets up the next; skipping one breaks the legal chain.",
  },
};

const ACC_DEPRECIATION_CHARGE: TrailItem = {
  id: "acc-depreciation-charge",
  kind: "equation",
  subject: "accounting",
  topic: "acc-depreciation",
  kicker: "Accounting · Depreciation of fixed assets",
  title: "Charge straight-line depreciation for three years",
  goal: "A machine costs ₦1,200,000, has a residual value of ₦200,000 and a useful life of 5 years. Using straight-line depreciation, find the annual charge and the net book value after 3 years.",
  initial: "Cost ₦1,200,000 · Residual ₦200,000 · Life 5 yrs",
  steps: [
    {
      id: "d1",
      title: "Step 1 · Depreciable amount",
      prompt: "Which figure is spread over the asset's useful life?",
      options: [
        {
          id: "d1a",
          label: "Depreciable amount = Cost − Residual = ₦1,200,000 − ₦200,000 = ₦1,000,000",
          result: "Depreciable amount = ₦1,000,000",
          correct: true,
          why: "The asset is not depreciated below its residual value. Only cost minus residual value is allocated over the useful life.",
        },
        {
          id: "d1b",
          label: "Depreciable amount = Cost = ₦1,200,000",
          result: "Depreciable amount = ₦1,200,000",
          correct: false,
          why: "Using the full cost ignores the residual value the asset will still be worth at the end of its life.",
        },
        {
          id: "d1c",
          label: "Depreciable amount = Residual = ₦200,000",
          result: "Depreciable amount = ₦200,000",
          correct: false,
          why: "The residual is what remains, not what gets used up. Depreciable amount is cost minus residual.",
        },
      ],
    },
    {
      id: "d2",
      title: "Step 2 · Annual depreciation",
      prompt: "The depreciable amount is ₦1,000,000 over 5 years. What is the straight-line charge each year?",
      options: [
        {
          id: "d2a",
          label: "₦1,000,000 ÷ 5 = ₦200,000 per year",
          result: "Annual depreciation = ₦200,000",
          correct: true,
          why: "Straight-line spreads the depreciable amount evenly: ₦1,000,000 over 5 years is ₦200,000 per year.",
        },
        {
          id: "d2b",
          label: "₦1,200,000 ÷ 5 = ₦240,000 per year",
          result: "Annual depreciation = ₦240,000",
          correct: false,
          why: "That divides full cost by life and ignores residual value; it would depreciate the asset below its residual.",
        },
        {
          id: "d2c",
          label: "₦1,000,000 × 5 = ₦5,000,000 per year",
          result: "Annual depreciation = ₦5,000,000",
          correct: false,
          why: "Multiplying by the useful life instead of dividing spreads five years of cost into one. The charge is depreciable amount ÷ life.",
        },
      ],
    },
    {
      id: "d3",
      title: "Step 3 · Net book value after 3 years",
      prompt: "Three years of depreciation have been charged. What is the net book value?",
      options: [
        {
          id: "d3a",
          label: "Accumulated depreciation = 3 × ₦200,000 = ₦600,000; NBV = ₦1,200,000 − ₦600,000 = ₦600,000",
          result: "NBV after 3 years = ₦600,000",
          correct: true,
          why: "Three years at ₦200,000 gives ₦600,000 accumulated depreciation; cost minus accumulated depreciation is ₦600,000.",
        },
        {
          id: "d3b",
          label: "NBV = Cost − Residual = ₦1,200,000 − ₦200,000 = ₦1,000,000",
          result: "NBV after 3 years = ₦1,000,000",
          correct: false,
          why: "That is the depreciable amount, not the net book value. NBV is cost minus the depreciation accumulated so far.",
        },
        {
          id: "d3c",
          label: "NBV = Residual + accumulated depreciation = ₦200,000 + ₦600,000 = ₦800,000",
          result: "NBV after 3 years = ₦800,000",
          correct: false,
          why: "Accumulated depreciation is subtracted from cost, not added to residual value. NBV = Cost − accumulated depreciation = ₦1,200,000 − ₦600,000 = ₦600,000.",
        },
      ],
    },
    {
      id: "d4",
      title: "Step 4 · The final year check",
      prompt: "After 5 full years, how much accumulated depreciation should have been charged, and what is the NBV?",
      options: [
        {
          id: "d4a",
          label: "Accumulated depreciation ₦1,000,000; NBV = ₦1,200,000 − ₦1,000,000 = ₦200,000",
          result: "NBV after 5 years = ₦200,000 (residual value)",
          correct: true,
          why: "Five years × ₦200,000 = ₦1,000,000 accumulated depreciation, leaving the asset at its ₦200,000 residual value — never below it.",
        },
        {
          id: "d4b",
          label: "Accumulated depreciation ₦1,200,000; NBV = ₦0",
          result: "NBV after 5 years = ₦0",
          correct: false,
          why: "Charging the full cost would drive NBV below the ₦200,000 residual value. Residual value is not depreciated.",
        },
        {
          id: "d4c",
          label: "Accumulated depreciation ₦800,000; NBV = ₦400,000",
          result: "NBV after 5 years = ₦400,000",
          correct: false,
          why: "₦800,000 is only 4 years of charge. The fifth year adds another ₦200,000, leaving ₦200,000.",
        },
      ],
    },
  ],
  finale: {
    heading: "₦200,000 a year; NBV ₦600,000 after 3 years, ₦200,000 after 5.",
    body: "Straight-line depreciation = (Cost − Residual) ÷ Useful life = (₦1,200,000 − ₦200,000) ÷ 5 = ₦200,000 per year. After 3 years: ₦1,200,000 − 3(₦200,000) = ₦600,000 NBV. After 5 years NBV lands exactly on the ₦200,000 residual value.",
  },
};

const MAT_INDEX_MATCH: TrailItem = {
  id: "mat-index-match",
  kind: "equation",
  subject: "mathematics",
  topic: "indices-logs",
  kicker: "Mathematics · Indices & logarithms",
  title: "Solve 2^(x + 1) = 32 by matching bases",
  goal: "Solve 2^(x + 1) = 32 without guessing: express both sides with the same base and equate the indices.",
  initial: "2ˣ⁺¹ = 32",
  steps: [
    {
      id: "i1",
      title: "Step 1 · Same base",
      prompt: "The left side has base 2. Write 32 as a power of 2.",
      options: [
        {
          id: "i1a",
          label: "32 = 2⁵",
          result: "2ˣ⁺¹ = 2⁵",
          correct: true,
          why: "2 × 2 × 2 × 2 × 2 = 32, so 32 = 2⁵. Both sides now share base 2.",
        },
        {
          id: "i1b",
          label: "32 = 2⁴",
          result: "2ˣ⁺¹ = 2⁴",
          correct: false,
          why: "2⁴ = 16, not 32. One more factor of 2 gives 2⁵ = 32.",
        },
        {
          id: "i1c",
          label: "32 = 4 × 8, so leave it as 2 × 16",
          result: "2ˣ⁺¹ = 32 (unchanged)",
          correct: false,
          why: "Factor form is not a power of 2. To compare indices, write 32 as a single power of 2.",
        },
      ],
    },
    {
      id: "i2",
      title: "Step 2 · Equate indices",
      prompt: "You have 2^(x + 1) = 2⁵. Since the bases are equal and positive, what follows?",
      options: [
        {
          id: "i2a",
          label: "x + 1 = 5",
          result: "x + 1 = 5",
          correct: true,
          why: "If equal powers of the same base are equal, their indices must be equal: x + 1 = 5.",
        },
        {
          id: "i2b",
          label: "2(x + 1) = 5",
          result: "2x + 2 = 5",
          correct: false,
          why: "Multiplying the index by the base confuses the base with a coefficient. Only the powers are equated.",
        },
        {
          id: "i2c",
          label: "x + 1 = 2 × 5 = 10",
          result: "x + 1 = 10",
          correct: false,
          why: "Multiplying the index by 5 has no basis; the equation is 2 to a single power on each side.",
        },
      ],
    },
    {
      id: "i3",
      title: "Step 3 · Solve and check",
      prompt: "x + 1 = 5. Solve for x and check the original equation.",
      options: [
        {
          id: "i3a",
          label: "x = 4; check 2^(4 + 1) = 2⁵ = 32 ✓",
          result: "x = 4",
          correct: true,
          why: "Subtract 1 from both sides: x = 4. Substituting gives 2⁵ = 32, which matches the right side.",
        },
        {
          id: "i3b",
          label: "x = 5; check 2^(5 + 1) = 64 ✗",
          result: "x = 5",
          correct: false,
          why: "x = 5 forgets to subtract 1. The check shows 2⁶ = 64, not 32.",
        },
        {
          id: "i3c",
          label: "x = 6; check 2^(6 + 1) = 128 ✗",
          result: "x = 6",
          correct: false,
          why: "Adding instead of subtracting 1 goes the wrong way. From x + 1 = 5, x must be 4.",
        },
      ],
    },
  ],
  finale: {
    heading: "x = 4.",
    body: "2^(x + 1) = 32 → 2^(x + 1) = 2⁵ → x + 1 = 5 → x = 4. Always check by substituting: 2⁵ = 32 ✓. Matching bases turns an exponential equation into a simple linear one.",
  },
};

export const EXTRA_TRAILS: TrailItem[] = [
  CHEM_MOLE_BRIDGE,
  PHYS_PROJECTILE_SPLIT,
  BIO_MONO_HYBRID,
  GOV_ELECTION_ORDER,
  ACC_DEPRECIATION_CHARGE,
  MAT_INDEX_MATCH,
];
