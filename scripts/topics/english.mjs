import { T, Q } from "./_kit.mjs";

const topics = [
  T("eng-concord", "Concord & Agreement", "Subject-verb agreement rules in standard English.", [
    Q("Choose the option that best completes the sentence: Each of the boys ___ present at the assembly.", "is", ["are", "were", "have been"], "'Each' is singular, so it takes the singular verb 'is'.", 1),
    Q("Choose the correct option: The number of applicants ___ increasing every year.", "is", ["are", "were", "have"], "'The number of' takes a singular verb; 'a number of' takes a plural verb.", 2),
    Q("Complete the sentence: Neither the teacher nor the students ___ in the hall.", "were", ["was", "is", "has been"], "With 'neither ... nor', the verb agrees with the nearer subject, here the plural 'students'.", 2),
    Q("Choose the correct option: One of my friends ___ in Lagos.", "lives", ["live", "living", "are living"], "'One of' is followed by a singular verb because the subject is 'one', not 'friends'.", 1),
  ]),
  T("eng-tenses", "Tenses & Aspect", "Present, past, perfect and future forms.", [
    Q("Choose the correct option: By next December, she ___ in this school for ten years.", "will have taught", ["will teach", "would teach", "has taught"], "The future perfect expresses an action that will be completed before a stated future time.", 2),
    Q("Complete the sentence: The train ___ before we reached the station.", "had left", ["has left", "left", "leaves"], "The past perfect shows an action completed before another past action.", 2),
    Q("Choose the correct option: I ___ him since we met at the wedding.", "have not seen", ["did not see", "had not seen", "do not see"], "'Since' with a point of time in the past requires the present perfect to show a state continuing to the present.", 2),
    Q("Complete the sentence: Water ___ at 100 degrees Celsius at sea level.", "boils", ["is boiling", "boiled", "has boiled"], "The simple present is used for general truths and scientific facts.", 1),
  ]),
  T("eng-conditionals", "Conditionals & Subjunctive", "Zero, first, second and third conditional structures.", [
    Q("Choose the correct option: If I ___ you, I would apologise to her immediately.", "were", ["am", "was being", "will be"], "In a second conditional (unreal present), 'were' is the standard subjunctive form for all persons.", 2),
    Q("Complete the sentence: If it rains tomorrow, we ___ the picnic.", "will postpone", ["would postpone", "would have postponed", "postponed"], "A first conditional uses present simple in the if-clause and 'will' + base verb in the main clause.", 1),
    Q("Choose the correct option: If she had studied harder, she ___ the examination.", "would have passed", ["will pass", "would pass", "passed"], "A third conditional describes an unreal past situation: had + past participle, would have + past participle.", 2),
    Q("Complete the sentence: I wish I ___ more time to prepare for the test.", "had", ["have", "will have", "am having"], "After 'wish' about the present, the past simple expresses an unreal desire.", 2),
  ]),
  T("eng-reported-speech", "Reported Speech", "Direct and indirect speech, tense changes and reporting verbs.", [
    Q("Change to reported speech: He said, 'I am tired.'", "He said that he was tired.", ["He said that he is tired.", "He said that I am tired.", "He said he is being tired."], "The present tense 'am' shifts to past 'was' and the pronoun 'I' changes to 'he'.", 1),
    Q("Choose the correct reported form: She asked me, 'Where are you from?'", "She asked me where I came from.", ["She asked me where was I from.", "She asked me where I am from.", "She asked me where are you from."], "Reported questions use statement word order and backshift the tense.", 2),
    Q("Complete the sentence: The teacher told us ___ quiet during the test.", "to keep", ["keeping", "that keep", "keep"], "'Told' takes an object + infinitive in reported commands.", 1),
    Q("Choose the correct option: He said that he ___ the work the following day.", "would finish", ["will finish", "finishes", "has finished"], "'The following day' signals backshift from 'will' to 'would'.", 2),
  ]),
  T("eng-passive", "Active & Passive Voice", "Transforming sentences between active and passive voice.", [
    Q("Change to passive: They built the bridge in 1990.", "The bridge was built in 1990.", ["The bridge was being built in 1990.", "The bridge is built in 1990.", "The bridge had built in 1990."], "Simple past active becomes was/were + past participle in the passive.", 1),
    Q("Change to passive: The committee has signed the report.", "The report has been signed by the committee.", ["The report was signed by the committee.", "The report has signed by the committee.", "The report is being signed by the committee."], "Present perfect active becomes has/have been + past participle.", 2),
    Q("Choose the correct passive form: People speak English in many countries.", "English is spoken in many countries.", ["English is speaking in many countries.", "English speaks in many countries.", "English was spoken in many countries."], "Simple present active with a general subject becomes is/are + past participle, often without the agent.", 1),
    Q("Change to passive: The news surprised me.", "I was surprised by the news.", ["I was surprising by the news.", "The news was surprised by me.", "I am surprised by the news."], "'Surprise' is a transitive verb; the object 'me' becomes the subject of the passive sentence.", 2),
  ]),
  T("eng-pronouns", "Pronouns & Reference", "Personal, possessive, relative and reflexive pronouns.", [
    Q("Choose the correct option: Between you and ___, this information must remain secret.", "me", ["I", "myself", "mine"], "A pronoun after the preposition 'between' takes the objective case 'me'.", 1),
    Q("Complete the sentence: The man ___ we met at the market is my uncle.", "whom", ["who", "which", "whose"], "The relative pronoun is the object of 'met', so the objective form 'whom' is correct.", 2),
    Q("Choose the correct option: Each of the girls brought ___ own lunch.", "her", ["their", "themselves", "hers"], "'Each' is singular and refers back to a singular possessive 'her' in formal English.", 2),
    Q("Complete the sentence: The books on the table are ___.", "mine", ["my", "me", "myself"], "A possessive pronoun stands alone without a noun; 'my' must be followed by a noun.", 1),
  ]),
  T("eng-prepositions", "Prepositions & Particles", "Common prepositions and prepositional phrases.", [
    Q("Choose the correct option: He is very good ___ mathematics.", "at", ["in", "on", "for"], "The standard collocation is 'good at' a subject or skill.", 1),
    Q("Complete the sentence: She insisted ___ paying for the meal.", "on", ["to", "for", "about"], "'Insist' is followed by the preposition 'on' and a gerund.", 1),
    Q("Choose the correct option: He has been absent ___ Monday.", "since", ["for", "from", "by"], "'Since' is used with a point in time; 'for' is used with a period of time.", 1),
    Q("Complete the sentence: We congratulated him ___ his success.", "on", ["for", "about", "at"], "The verb 'congratulate' takes the preposition 'on'.", 1),
  ]),
  T("eng-conjunctions", "Conjunctions & Clauses", "Coordinating and subordinating conjunctions and clause types.", [
    Q("Choose the correct option: ___ he was tired, he continued working.", "Although", ["Because", "So", "Therefore"], "'Although' introduces a concessive clause showing contrast.", 1),
    Q("Complete the sentence: She spoke so softly ___ nobody heard her.", "that", ["than", "as", "which"], "'So ... that' expresses result.", 1),
    Q("Choose the correct option: Neither John ___ Mary was present at the meeting.", "nor", ["or", "and", "but"], "The correlative pair is 'neither ... nor'.", 1),
    Q("Complete the sentence: He asked ___ I had finished the assignment.", "whether", ["that", "what", "which"], "'Whether' introduces an indirect yes/no question; 'that' would not fit a question.", 2),
  ]),
  T("eng-punctuation", "Punctuation & Capitalisation", "Commas, apostrophes, colons, semicolons and capitals.", [
    Q("Choose the correctly punctuated sentence: my brother who lives in Abuja is a doctor.", "My brother, who lives in Abuja, is a doctor.", ["My brother who lives in Abuja, is a doctor.", "My brother who lives in Abuja is a doctor,", "My brother, who lives in Abuja is a doctor."], "A non-defining relative clause is enclosed by a pair of commas.", 2),
    Q("Which sentence uses the apostrophe correctly?", "The girls' books were left in the classroom.", ["The girl's books were left in the classroom.", "The girls's books were left in the classroom.", "The girls books' were left in the classroom."], "For a plural noun ending in -s, the possessive apostrophe comes after the s.", 2),
    Q("Choose the correctly punctuated version of: she asked whether you were coming.", "She asked, \"Are you coming?\"", ["She asked \"Are you coming\"?", "She asked, \"Are you coming\"?", "She asked: are you coming?"], "A direct question inside quotation marks keeps the question mark inside, and a comma introduces the quotation.", 2),
    Q("Which sentence correctly uses the colon?", "There are three fruits I love: mango, orange and pawpaw.", ["There are three fruits I love; mango, orange and pawpaw.", "There are three fruits I love, mango, orange and pawpaw.", "There are three fruits I love: mango; orange; pawpaw."], "A colon introduces a list after a complete clause; commas separate items in the list.", 2),
  ]),
  T("eng-idioms", "Idioms & Figurative Expressions", "Common English idioms and their meanings.", [
    Q("The idiom 'to bury the hatchet' means to", "make peace after a quarrel", ["hide a weapon carefully", "dig a hole in the ground", "start a new fight"], "'Burying the hatchet' refers to ending hostility and restoring friendly relations.", 1),
    Q("The expression 'to let the cat out of the bag' means to", "reveal a secret", ["release an animal by mistake", "tell a harmless joke", "make a quick escape"], "It describes disclosing information that was meant to be kept secret.", 1),
    Q("If someone is 'in hot water', they are", "in trouble", ["taking a warm bath", "feeling very happy", "making tea"], "'In hot water' means being in difficulty or likely to be punished.", 1),
    Q("The proverb 'A stitch in time saves nine' teaches the value of", "prompt action to prevent a small problem from becoming large", ["buying clothes in large quantities", "working slowly without planning", "asking others to do your work"], "Fixing a small tear early avoids having to make many repairs later.", 1),
  ]),
  T("eng-phrasal", "Phrasal Verbs & Collocations", "Common phrasal verbs and natural word combinations.", [
    Q("Choose the option closest in meaning to 'postpone':", "put off", ["put up", "put out", "put on"], "'Put off' means to delay something to a later time.", 1),
    Q("Choose the option closest in meaning to 'surrender':", "give in", ["give out", "give up on", "give away"], "'Give in' means to stop resisting and yield; 'give up' can mean to quit an activity.", 2),
    Q("Choose the correct collocation: The nurse promised to ___ after the patient.", "look", ["see", "watch", "care"], "'Look after' means to take care of someone.", 1),
    Q("Choose the correct collocation: The students have made remarkable ___ this term.", "progress", ["progresses", "progression", "proceedings"], "'Progress' is an uncountable noun in this sense, so it takes no plural -es after 'remarkable'.", 2),
  ]),
  T("eng-spelling", "Spelling & Word Formation", "Commonly misspelt words and word-building.", [
    Q("Choose the correct spelling of the word meaning a place to stay overnight.", "accommodation", ["accomodation", "acommodation", "accommoddation"], "'Accommodation' has double c and double m.", 1),
    Q("Which word is correctly spelt?", "occurrence", ["occurence", "ocurrence", "occurance"], "'Occurrence' has double c, double r and ends in -ence.", 1),
    Q("Choose the correctly spelt word.", "embarrass", ["embarass", "embarras", "embarase"], "'Embarrass' has double r and double s.", 1),
    Q("Choose the correct spelling of the word meaning the upkeep of machines and buildings.", "maintenance", ["maintainance", "maintenence", "maintanance"], "'Maintenance' is spelled with 'main-' and '-tenance'.", 2),
  ]),
  T("eng-consonants", "Consonant Sounds & Minimal Pairs", "English consonant phonemes and spelling contrasts.", [
    Q("Which word begins with the voiced dental fricative /ð/?", "this", ["think", "thin", "thank"], "'This' begins with voiced /ð/, while 'think', 'thin' and 'thank' begin with voiceless /θ/.", 2),
    Q("Which pair of words is a minimal pair differing only in one consonant sound?", "bat / cat", ["bit / beat", "cat / hat", "sit / seat"], "'Bat' and 'cat' differ only in the initial consonant; the other pairs differ in vowel sounds.", 2),
    Q("The letter 'k' in the word 'knowledge' is", "silent", ["pronounced as /k/", "pronounced as /g/", "pronounced as /n/"], "'Knowledge', 'knee' and 'knife' begin with a silent 'k' followed by the /n/ sound.", 1),
    Q("Which word contains the voiced fricative /ʒ/?", "measure", ["nation", "sugar", "mission"], "'Measure' contains /ʒ/; 'nation', 'sugar' and 'mission' contain the voiceless /ʃ/.", 3),
  ]),
  T("eng-stress", "Stress, Intonation & Rhyme", "Word stress, sentence intonation and rhyme.", [
    Q("In which word is the stress placed on the second syllable?", "begin", ["table", "doctor", "beautiful"], "Be-'gin' has stress on the second syllable; 'table', 'doctor' and 'beautiful' are stressed on the first.", 1),
    Q("In 'PHOtograph', 'pho-TOG-raphy' and 'photo-GRAPH-ic', the stress changes with the form of the word. This illustrates", "shifting word stress in word families", ["silent letters", "consonant clusters", "rhyming couplets"], "Derived forms can shift stress, and learners must mark the stressed syllable in each form.", 2),
    Q("Which sentence is normally spoken with a rising intonation?", "Are you coming with us?", ["She is coming with us.", "Where are you going?", "Close the door."], "Yes/no questions typically take rising intonation, while statements, wh-questions and commands usually fall.", 2),
    Q("Which of the following pairs of words rhymes?", "cat / hat", ["cat / cut", "cat / cart", "cat / cap"], "Rhyming words share the same final vowel and consonant sounds from the last stressed syllable onwards.", 1),
  ]),
  T("eng-summary", "Summary & Cloze", "Identifying main ideas, summarizing and cloze tests.", [
    Q("A good summary should", "state the main ideas briefly in the writer's own words", ["copy the whole passage word for word", "include every example and illustration", "give the writer's opinion on the topic"], "A summary extracts key points concisely, avoiding details, repetition and personal comments.", 1),
    Q("In a cloze test, the missing words are best supplied by", "reading the whole passage carefully and using context and grammar clues", ["choosing the longest option each time", "guessing without reading the passage", "selecting words that rhyme"], "Cloze tests assess comprehension, vocabulary and grammar in context.", 1),
    Q("The main idea of a paragraph is", "the central point the paragraph is developed to support", ["the first example given in the paragraph", "the longest sentence in the paragraph", "the writer's name"], "Supporting sentences explain, illustrate or prove the topic sentence's main point.", 1),
    Q("Which of the following should be excluded from a summary of a passage on causes of road accidents?", "A detailed story about one driver's childhood", ["Speeding on highways", "Poor vehicle maintenance", "Drunk driving"], "The childhood story is irrelevant detail; the summary should focus on the causes discussed.", 1),
  ]),
];

export default { subject: "english", topics };
