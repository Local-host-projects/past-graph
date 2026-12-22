import { T, Q } from "./_kit.mjs";

const topics = [
  T("chem-states", "States of Matter & Kinetic Theory", "Kinetic theory, changes of state and diffusion.", [
    Q("According to the kinetic theory, the particles of a gas", "are in constant random motion with negligible forces of attraction between them", ["vibrate about fixed positions", "are closely packed and cannot move", "have no kinetic energy"], "Gas particles move rapidly and randomly, are far apart and have weak intermolecular forces, which explains diffusion and compressibility.", 1),
    Q("The change of a solid directly into a gas without passing through the liquid state is called", "sublimation", ["melting", "condensation", "evaporation"], "Iodine, ammonium chloride and dry ice sublime on heating.", 1),
    Q("Which of the following explains why gases are easily compressible?", "The large spaces between gas particles", ["Strong intermolecular forces in gases", "The fixed shape of gas particles", "The very high density of gases"], "Because gas particles are far apart, external pressure can push them closer together.", 1),
    Q("The temperature at which the vapour pressure of a liquid equals the external atmospheric pressure is its", "boiling point", ["melting point", "freezing point", "critical temperature only"], "At the boiling point bubbles of vapour form throughout the liquid and its vapour pressure equals atmospheric pressure.", 2),
  ]),
  T("chem-energetics", "Chemical Energetics", "Enthalpy changes, bond energy and Hess's law.", [
    Q("A reaction that releases heat to the surroundings is described as", "exothermic, with a negative enthalpy change (ΔH < 0)", ["endothermic, with a positive enthalpy change", "exothermic, with ΔH > 0", "endothermic, with ΔH = 0"], "Exothermic reactions release heat, so the products have lower enthalpy than the reactants and ΔH is negative.", 1),
    Q("In an endothermic reaction, the enthalpy of the products is", "greater than that of the reactants", ["less than that of the reactants", "equal to that of the reactants", "always zero"], "Heat is absorbed from the surroundings, so ΔH is positive and products have higher enthalpy.", 1),
    Q("Bond breaking during a reaction is", "endothermic, because energy is absorbed", ["exothermic, because energy is released", "neither exothermic nor endothermic", "always accompanied by light emission"], "Energy must be supplied to break chemical bonds; bond formation releases energy.", 2),
    Q("Hess's law states that the total enthalpy change of a reaction", "is constant regardless of the route taken, provided the initial and final conditions are the same", ["depends on the catalyst used", "depends on the rate of reaction", "is always negative"], "Enthalpy is a state function, so the overall enthalpy change depends only on the initial and final states.", 2),
  ]),
  T("chem-water", "Water, Solubility & Hardness", "Water treatment, hardness and solubility.", [
    Q("Temporary hardness of water is caused mainly by", "dissolved calcium and magnesium hydrogen carbonates", ["dissolved sodium chloride", "dissolved calcium sulphate only", "suspended clay particles"], "Temporary hardness is removed by boiling, which decomposes hydrogen carbonates to insoluble carbonates.", 2),
    Q("Which method removes both temporary and permanent hardness from water?", "Ion-exchange using a resin or adding washing soda", ["Boiling only", "Filtration through sand", "Chlorination"], "Boiling removes only temporary hardness; ion exchange or washing soda removes calcium and magnesium ions responsible for both types.", 2),
    Q("The gas added to water during municipal treatment to kill germs is", "chlorine", ["oxygen", "nitrogen", "carbon dioxide"], "Chlorine (or a chlorine compound) disinfects water by killing pathogenic microorganisms.", 1),
    Q("A substance that absorbs moisture from the air and dissolves in it to form a saturated solution is said to be", "deliquescent", ["efflorescent", "hygroscopic only", "insoluble"], "Deliquescent substances such as sodium hydroxide pellets absorb so much water vapour that they dissolve; efflorescent substances lose water of crystallisation.", 2),
  ]),
  T("chem-environment", "Environmental Chemistry", "Pollution, greenhouse gases, acid rain and water treatment.", [
    Q("Which gas is the main contributor to the greenhouse effect from human activities?", "Carbon dioxide", ["Nitrogen", "Oxygen", "Argon"], "Carbon dioxide from burning fossil fuels traps heat in the atmosphere; methane and water vapour are also greenhouse gases.", 1),
    Q("Acid rain is caused mainly by emissions of", "sulphur dioxide and nitrogen oxides", ["carbon dioxide and oxygen", "methane and argon", "carbon monoxide and helium"], "SO2 and NOx dissolve in rain to form sulphuric and nitric acids, damaging buildings, soil and vegetation.", 1),
    Q("The depletion of the ozone layer is caused mainly by", "chlorofluorocarbons (CFCs)", ["carbon dioxide", "water vapour", "nitrogen"], "CFCs release chlorine atoms in the stratosphere that break down ozone molecules, increasing ultraviolet radiation reaching the earth.", 1),
    Q("Which pollutant is most directly associated with incomplete combustion in motor engines?", "Carbon monoxide", ["Carbon dioxide", "Nitrogen", "Water vapour"], "Insufficient oxygen produces carbon monoxide, a poisonous gas that binds strongly to haemoglobin.", 2),
  ]),
  T("chem-lab", "Laboratory Safety & Apparatus", "Apparatus, gas collection, heating and safety.", [
    Q("Which apparatus is most suitable for measuring 25.0 cm³ of a solution accurately?", "Pipette", ["Beaker", "Conical flask", "Measuring cylinder"], "A pipette measures a fixed volume very accurately, while a burette measures variable volumes accurately.", 1),
    Q("A gas that is slightly soluble in water and denser than air, such as chlorine, is best collected by", "downward delivery", ["upward delivery", "water displacement", "syringe only"], "Chlorine is denser than air so it is collected in an upright gas jar by downward delivery; it is also soluble enough to make water displacement unsuitable.", 2),
    Q("Which of the following is a correct laboratory safety practice?", "Pointing the mouth of a heated test tube away from people", ["Tasting chemicals to identify them", "Heating a closed container", "Returning unused chemicals to their original bottles"], "Heating liquids can cause spitting; pointing the tube away from people and using a test-tube holder reduces injury risk.", 1),
    Q("Concentrated sulphuric acid is used as a drying agent for gases that", "do not react with it, such as hydrogen and oxygen", ["are basic, such as ammonia", "are alkaline, such as amines", "react with acid only"], "Concentrated H2SO4 absorbs water but reacts with ammonia and some unsaturated compounds, so it is unsuitable for them.", 2),
  ]),
  T("chem-quant-analysis", "Qualitative & Quantitative Analysis", "Tests for ions and gases, titration and analysis.", [
    Q("Which gas turns limewater milky?", "Carbon dioxide", ["Oxygen", "Hydrogen", "Ammonia"], "Carbon dioxide reacts with limewater (calcium hydroxide solution) to form insoluble calcium carbonate, making it milky.", 1),
    Q("A gas that relights a glowing splint is", "oxygen", ["hydrogen", "carbon dioxide", "ammonia"], "Oxygen supports combustion and relights a glowing splint; hydrogen burns with a 'pop' sound.", 1),
    Q("When dilute sodium hydroxide solution is added to a solution containing copper(II) ions, the precipitate formed is", "blue", ["green", "reddish-brown", "white"], "Copper(II) hydroxide is a pale blue gelatinous precipitate; iron(II) gives green and iron(III) reddish-brown.", 1),
    Q("In a titration, the end point is best described as the point at which", "the indicator changes colour permanently, indicating that the reaction is complete", ["the burette becomes empty", "the solution begins to boil", "gas evolution starts"], "The end point is the observed colour change of the indicator, chosen to coincide with the equivalence point.", 2),
  ]),
  T("chem-polymers", "Polymers & Petrochemicals", "Addition and condensation polymerisation.", [
    Q("Polyethene is formed by the polymerisation of ethene. This is an example of", "addition polymerisation", ["condensation polymerisation", "esterification", "cracking"], "Unsaturated ethene molecules join together through their double bonds without loss of any small molecule.", 1),
    Q("Nylon is formed by condensation polymerisation because the reaction", "eliminates a small molecule such as water as monomers join", ["requires no catalyst and loses no atoms", "involves only one type of monomer with a double bond", "produces only carbon dioxide"], "Condensation polymers such as nylon and polyester form with the elimination of water or another small molecule.", 2),
    Q("Which of the following is a natural polymer?", "Starch", ["Polythene", "PVC", "Bakelite"], "Starch, cellulose, protein and natural rubber are natural polymers; polythene, PVC and Bakelite are synthetic.", 1),
    Q("Vulcanisation of natural rubber involves heating it with", "sulphur to form cross-links between polymer chains", ["water to dissolve the polymer", "oxygen to burn the surface", "nitrogen to make it brittle"], "Sulphur cross-links make rubber harder, stronger and more resistant to heat and wear.", 2),
  ]),
  T("chem-biochemistry", "Carbohydrates, Proteins & Fats", "Food molecules and their tests.", [
    Q("Which reagent gives a brick-red precipitate with a reducing sugar such as glucose on heating?", "Benedict's solution", ["Iodine solution", "Biuret reagent", "Limewater"], "Benedict's solution changes from blue through green and yellow to brick-red with reducing sugars.", 1),
    Q("Proteins are polymers of", "amino acids joined by peptide bonds", ["glucose units joined by glycosidic bonds", "fatty acids and glycerol", "nucleotides joined by hydrogen bonds"], "Amino acids link through peptide bonds to form polypeptides and proteins.", 1),
    Q("Fats and oils are esters formed from", "glycerol and fatty acids", ["glucose and fructose", "amino acids and glycerol", "ethanol and mineral acids"], "Triglycerides are triesters of glycerol with three fatty acid molecules; oils are liquid at room temperature.", 1),
    Q("The Biuret test is used to detect", "proteins", ["starch", "reducing sugars", "fats"], "Biuret reagent turns purple or violet in the presence of peptide bonds in proteins.", 1),
  ]),
  T("chem-nuclear", "Nuclear Chemistry & Radioactivity", "Radiation types, half-life and nuclear reactions.", [
    Q("Which type of radiation has the greatest penetrating power?", "Gamma rays", ["Alpha particles", "Beta particles", "All have equal penetrating power"], "Gamma rays are high-energy electromagnetic waves and penetrate most materials; alpha particles are stopped by paper.", 1),
    Q("An alpha particle is identical to", "a helium nucleus (2 protons and 2 neutrons)", ["an electron", "a proton only", "a neutron only"], "Alpha emission reduces the mass number by 4 and the atomic number by 2.", 1),
    Q("A radioactive sample has a half-life of 8 days. What fraction of the original sample remains after 24 days?", "1/8", ["1/3", "1/4", "1/16"], "24 days is three half-lives, so the fraction remaining is (1/2)^3 = 1/8.", 2),
    Q("Nuclear fission is best described as", "the splitting of a heavy nucleus into lighter nuclei with the release of energy", ["the joining of light nuclei to form a heavier nucleus", "the emission of electrons from a heated metal", "the decay of an excited atom by light emission"], "Fission splits heavy nuclei such as uranium-235 and releases a large amount of energy; fusion joins light nuclei.", 1),
  ]),
  T("chem-industrial", "Industrial Chemistry", "Haber, Contact, Solvay processes and crude oil refining.", [
    Q("In the Haber process, nitrogen and hydrogen react to produce", "ammonia", ["nitric acid", "ammonium sulphate", "urea"], "N2(g) + 3H2(g) ⇌ 2NH3(g) is carried out over an iron catalyst at about 450°C and 200 atm.", 1),
    Q("The catalyst used in the Haber process is", "iron", ["vanadium(V) oxide", "platinum", "nickel"], "Finely divided iron catalyses ammonia synthesis; vanadium(V) oxide is used in the Contact process.", 2),
    Q("The Contact process for manufacturing sulphuric acid uses which catalyst?", "Vanadium(V) oxide", ["Iron", "Nickel", "Aluminium chloride"], "Vanadium(V) oxide catalyses the oxidation of sulphur dioxide to sulphur trioxide: 2SO2 + O2 ⇌ 2SO3.", 1),
    Q("Fractional distillation of crude oil separates its components based on differences in their", "boiling points", ["melting points only", "molar masses only", "densities only"], "Hydrocarbons condense at different heights in the fractionating column according to their boiling points: smaller molecules at the top, larger at the bottom.", 1),
  ]),
  T("chem-metals-extraction", "Metals: Extraction, Alloys & Corrosion", "Reactivity series, extraction and uses of metals.", [
    Q("Metals high in the reactivity series, such as sodium and aluminium, are extracted by", "electrolysis of their molten compounds", ["heating their oxides with carbon", "heating their sulphides in air only", "reduction with hydrogen at room temperature"], "Very reactive metals cannot be reduced by carbon and are obtained by electrolysis of molten salts or oxides.", 1),
    Q("In the blast furnace, iron(III) oxide is reduced mainly by", "carbon monoxide", ["oxygen", "silicon dioxide", "limestone"], "Carbon monoxide formed from coke reduces iron(III) oxide to molten iron: Fe2O3 + 3CO → 2Fe + 3CO2.", 2),
    Q("Which of the following is an alloy of copper and zinc?", "Brass", ["Bronze", "Steel", "Duralumin"], "Brass is copper and zinc; bronze is copper and tin; steel is iron and carbon.", 1),
    Q("Aluminium is protected from corrosion because", "a thin, adherent layer of aluminium oxide forms on its surface", ["it does not react with oxygen at all", "it is coated with gold naturally", "it has a very low melting point"], "The oxide layer is unreactive and seals the metal from further attack, a process called passivation.", 2),
  ]),
];

export default { subject: "chemistry", topics };
