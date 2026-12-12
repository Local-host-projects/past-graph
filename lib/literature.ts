/**
 * Literature study notes — licence-safe by construction.
 *
 * These notes are written from Past Graph's own English novel question bank
 * (2022–2025) and from public chapter summaries for the 2027 prescribed text.
 * They reproduce no passage, dialogue or chapter text. The source block below
 * travels with the notes wherever they are rendered.
 */

export type LiteratureSection = {
  title: string;
  body: string;
  bullets?: string[];
  /** which checkpoint question in the club deck this section prepares */
  checkpoint?: number;
};

export type LiteratureText = {
  slug: string;
  title: string;
  author: string;
  form: "prose" | "drama" | "poetry";
  seasons: string;
  source: string;
  licence: string;
  note: string;
  sections: LiteratureSection[];
  examFacts: string[];
};

export const LITERATURE_TEXTS: Record<string, LiteratureText> = {
  "wounds-to-wings": {
    slug: "wounds-to-wings",
    title: "Wounds to Wings: A Journey of Reclamation and Rise",
    author: "Samuel Adekoya",
    form: "prose",
    seasons: "JAMB prescribed Use of English novel, 2027 UTME",
    source:
      "Original Past Graph study notes compiled from public chapter summaries and the 2027 JAMB season announcement (December 2026). No novel text is reproduced.",
    licence:
      "No passage, dialogue or chapter text from Wounds to Wings is reproduced. Every paragraph below is an original study summary.",
    note:
      "JAMB replaced The Lekki Headmaster with this novel for the 2027 UTME. MySchoolGist reported the change on 7 December 2026. Check that the printed copy issued at your CBT centre carries this title and author before relying on the season label.",
    sections: [
      {
        title: "The book at a glance",
        body:
          "Wounds to Wings is a first-person novel about Ade Deji, a boy whose comfortable future is interrupted by his father's sudden death. The title frames the book's central argument: hardship wounds him, but the values and habits he builds afterwards become wings. The story follows his education, his eviction from his uncle's home, a chance recording that changes a trial, and his eventual career as an ophthalmologist.",
        bullets: [
          "Author: Samuel Adekoya.",
          "Form: prose fiction, eleven chapters.",
          "Narrator and protagonist: Ade Deji.",
          "Target season: 2027 UTME Use of English.",
          "Central arc: loss, displacement, service and restoration.",
        ],
        checkpoint: 0,
      },
      {
        title: "Reality Check and Fragility (Chapters 1–2)",
        body:
          "Ade earns eight As and one B in his WAEC examinations. His father, Mr Mike, and Uncle Deji take him to the zoo to celebrate, but Mr Mike has a seizure at the wheel. Uncle Deji takes control of the car and gets him to hospital. The family soon learns that Mr Mike could not be saved; the autopsy identifies asphyxia after a laryngospasm. Ade's old fear that the outing caused the death is answered by the medical finding.",
        bullets: [
          "The celebration turns into an emergency on the road.",
          "Mr Mike dies of asphyxia after a laryngospasm.",
          "A blind drummer Ade once admired gives his ambition a personal aim: ophthalmology.",
          "Ade moves into Uncle Deji's home with Mrs Deji, David and Simi.",
        ],
        checkpoint: 1,
      },
      {
        title: "The Tides and Reasons and Reality (Chapters 3–4)",
        body:
          "Ade chooses graphic design training because it connects colour and light to a marketable skill. He plans to buy a used laptop for ₦50,000, but Mrs Deji spends his saved wages on food and shows him a receipt for ₦46,000. He leaves the training and hawks drinks. Simi keeps bringing him medical books and introduces him to Mr Fredrick, the school counsellor, who teaches him to set small, time-bound goals.",
        bullets: [
          "The laptop is a symbol of Ade's plan to keep studying.",
          "Mrs Deji's control of the household money blocks that plan.",
          "Simi is the relative who keeps Ade connected to medicine.",
          "Mr Fredrick teaches SMART goals and gives Ade a Nokia phone.",
          "A false cocaine allegation leads to Ade's eviction from the house.",
        ],
        checkpoint: 2,
      },
      {
        title: "Through the Milestone and Gratitude (Chapters 5–6)",
        body:
          "Homeless, Ade refuses Jerry's offer of shelter because Jerry says his money comes from armed robbery. Later he shelters beside a hotel gate and switches on his phone recorder to distract himself with singing. The recorder captures Dominic Otche admitting to a killing. Nagoma Maikasua, Mrs Bunmi's driver, finds Ade asleep outside the hotel, feeds him and offers him work in his poultry and water businesses.",
        bullets: [
          "Jerry's offer is a test of the values the two boys discussed earlier.",
          "Ade refuses the offer even though he needs food and shelter.",
          "The recording is accidental; Ade does not know its future value.",
          "Nagoma's kindness leads Ade towards Mrs Bunmi's trial.",
        ],
        checkpoint: 3,
      },
      {
        title: "The Verdict and The Written Words (Chapters 7–8)",
        body:
          "Mrs Bunmi Akintunde is tried for poisoning Clara, her friend and business partner. The prosecution argues that Mrs Bunmi served the drinks herself, replaced the bottles and did not drink the wine. The defence explains that she does not drink alcohol and replaced the bottles to keep the hotel's stock accounts accurate. Ade recognises Dominic Otche in court, and the muffled recording on his phone is played clearly through the bailiff's equipment. Mrs Bunmi is acquitted.",
        bullets: [
          "Prosecutor: Barrister Tony Otche.",
          "Defence counsel: Barrister Jide Bode.",
          "The bottle swap has an innocent explanation connected to stock control.",
          "Mrs Bunmi adopts Ade and supports his return to school.",
          "Ade studies Medicine and Surgery, becomes an ophthalmologist and builds a private hospital.",
        ],
        checkpoint: 4,
      },
      {
        title: "Love and The Cost of Freedom (Chapters 9–10)",
        body:
          "Mrs Bunmi compares marriage to water and fruit: water stands for love, while the fruit stands for a person's other qualities. Love can help a relationship grow, but character and compatibility decide what is built. Ade later spots Simi selling cold drinks at a traffic light and acknowledges the cousin who kept bringing him books. Mrs Bunmi then takes Ade to visit prisoners.",
        bullets: [
          "Water in the analogy: love.",
          "Fruit in the analogy: a person's other qualities.",
          "Simi's reunion with Ade closes the loop on her early support.",
          "Jimmy's artwork Home Away from Home uses a padlock and key to express hope of release.",
          "Jerry admits that he wasted his potential; Ade still reaches towards him.",
        ],
        checkpoint: 5,
      },
      {
        title: "Collision and the meaning of the title (Chapter 11)",
        body:
          "Simi asks Ade to treat Mrs Deji, who has lost her sight after complications from endophthalmitis. A B-scan shows complete retinal detachment in both eyes. Ade estimates a thirty per cent chance of restoring her sight and leads a five-hour operation. Her vision returns slowly over the following month. When she learns who operated on her, she apologises; Ade forgives her, and Uncle Deji also expresses regret. The ending joins the novel's two meanings of freedom: leaving a prison, and acting on your intentions after a destructive habit has lost its hold.",
        bullets: [
          "Mrs Deji's condition: retinal detachment after endophthalmitis.",
          "Ade gives the operation a thirty per cent chance of success.",
          "The surgery takes five hours; recovery is gradual.",
          "Forgiveness, not revenge, closes the family conflict.",
          "The closing message returns to Jimmy's lesson about forming new habits.",
        ],
      },
    ],
    examFacts: [
      "Author: Samuel Adekoya.",
      "Prescribed for the 2027 UTME Use of English; it replaces The Lekki Headmaster (2025–2026).",
      "Eleven chapters; first-person narration by Ade Deji.",
      "Ade's ambition: ophthalmologist.",
      "Ade's father: Mr Mike; cause of death: asphyxia after a laryngospasm.",
      "Ade's guardians after his father's death: Uncle Deji, Mrs Deji, David and Simi.",
      "Simi brings Ade medical books and introduces him to Mr Fredrick.",
      "Mr Fredrick teaches SMART goals and gives Ade the Nokia phone used as a recorder.",
      "The false cocaine allegation leads to Ade's eviction.",
      "Ade refuses Jerry's armed-robbery offer.",
      "Ade's recording of Dominic Otche helps acquit Mrs Bunmi Akintunde.",
      "Mrs Bunmi adopts Ade; he studies Medicine and Surgery.",
      "Mrs Bunmi's analogy: water is love; fruit is a person's other qualities.",
      "Jimmy's artwork: Home Away from Home, a padlock and key.",
      "Mrs Deji's surgery: retinal detachment, thirty per cent chance, five hours.",
    ],
  },
  "the-life-changer": {
    slug: "the-life-changer",
    title: "The Life Changer",
    author: "Khadija Abubakar Jalli",
    form: "prose",
    seasons: "JAMB prescribed novel, 2022–2025 (archive)",
    source: "Past Graph English novel question bank (2022–2025), original study notes",
    licence:
      "No text from the novel is reproduced. These are original notes written from the app's own questions and explanations.",
    note:
      "This is an archive page. The Life Changer covered the 2022–2025 JAMB seasons; the 2027 prescribed text is Wounds to Wings. Keep this page for revision of older questions, not as the current set text.",
    sections: [
      {
        title: "The frame: a mother talking to her children",
        body:
          "The novel reaches the reader through Ummi, who tells her four children stories at home. Omar has just secured university admission, and that event prompts the cautionary tales. The university experiences are therefore remembered and retold, not narrated live.",
        bullets: [
          "Narration: first person, Ummi.",
          "Listener frame: her four children at home.",
          "Trigger: Omar's fresh university admission.",
        ],
        checkpoint: 0,
      },
      {
        title: "Two settings that matter",
        body:
          "The campus chronicles belong to Ummi's own student days at Ahmadu Bello University, Zaria. Lafayette is the village woven into the incidents she narrates. Keep the remembered campus and the village separate: questions often ask where the told events happened, not where the telling happens.",
        bullets: [
          "University: ABU, Zaria.",
          "Village in the stories: Lafayette.",
          "Telling happens at home, to the children.",
        ],
        checkpoint: 1,
      },
      {
        title: "Salma: confidence, insolence and consequence",
        body:
          "Salma is strikingly beautiful, self-assured to the point of arrogance, and outspoken. At registration she flouts the queue and talks down to officials. Her conduct case is heard by EMEC, the university's misconduct body. Character questions reward the pattern across the book, not one isolated scene.",
        bullets: [
          "Traits tested most: proud, outspoken, self-assured.",
          "Registration behaviour: brazen rudeness to officials.",
          "Conduct case: heard by EMEC.",
        ],
        checkpoint: 2,
      },
      {
        title: "The phone mix-up, the kidnapping and the impostor",
        body:
          "Alhaji Habib's call is meant for Salma, but Tomiwa is the one holding the phone and fields it. A separate strand tests Talle, whose notorious quietness conceals complicity in a kidnapping; Zaki is taken into custody alongside him. Kabir wins confidence by passing himself off as a medical doctor. Treat these as separate question targets rather than forcing one continuous plot summary.",
        bullets: [
          "Habib dials for Salma; Tomiwa answers.",
          "Talle's quietness covers a kidnapping charge.",
          "Zaki is taken in with Talle.",
          "Kabir poses as a medical doctor.",
        ],
        checkpoint: 3,
      },
      {
        title: "Form and examination facts",
        body:
          "The novel runs through nine chapters. The storytelling frame is domestic and retrospective: a mother equips her children with cautionary tales before one of them enters university life. Those two facts — nine chapters, first-person narration by Ummi — are frequent, cheap marks.",
        bullets: [
          "Nine chapters.",
          "First-person narration by Ummi.",
          "Abiding charge: parental guidance and caution for adolescents.",
        ],
        checkpoint: 4,
      },
    ],
    examFacts: [
      "Author: Khadija Abubakar Jalli.",
      "Prescribed for JAMB 2022–2025 (per the question archive).",
      "Narrator: Ummi, first person.",
      "Nine chapters.",
      "Campus: ABU, Zaria.",
      "Village in the tales: Lafayette.",
      "Salma's conduct body: EMEC.",
      "Talle's confederate in the kidnapping: Zaki.",
      "Kabir's false profession: medical doctor.",
    ],
  },
};

export function literatureText(slug: string | undefined | null): LiteratureText | null {
  return slug ? LITERATURE_TEXTS[slug] ?? null : null;
}
