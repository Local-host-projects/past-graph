import { defineDoc, P } from "../simple";
import { barScene, C } from "../art";
import { noteImport, shapMove, tableOf, dirOpts, sweepPlot } from "../patterns";
import { clamp, naira, trimmed } from "../fmt";

const signed1 = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;

/* ------------------------------------------------------------------ */
/* 1. Double entry and the trial balance (acc-double-entry)            */
/* ------------------------------------------------------------------ */
const doubleEntryTrial = defineDoc({
  slug: "double-entry-trial",
  title: "Double entry and the trial balance",
  subject: "accounting",
  topic: "acc-double-entry",
  subtitle: "A small trading year: every transaction has two sides, and debits must equal credits",
  blurb: "Change capital, cash sales, credit sales, credit purchases and expenses, then watch the trial balance totals and profit move together.",
  about:
    "A teaching model of double-entry bookkeeping for a tiny trading business over one period. The owner introduces capital into the bank, makes cash sales, sells some goods on credit (debtors), buys goods on credit (creditors, treated as purchases), and pays expenses in cash. Cash equals capital plus cash sales minus expenses; debtors equal credit sales; creditors equal credit purchases. Profit on this simple basis is sales (cash plus credit) minus purchases minus expenses. Every transaction is recorded twice — for example a credit sale debits debtors and credits sales — so the trial balance debits (cash + debtors + purchases + expenses) always equal its credits (capital + sales + creditors). The model ignores inventory held at the end, depreciation, accruals, bad debts and tax, so it is a first look at the double-entry identity rather than a full set of final accounts.",
  params: {
    capital: P.num("Capital introduced", 800000, 500000, 2000000, 50000, naira(0)),
    cashSales: P.num("Cash sales", 300000, 0, 1000000, 25000, naira(0)),
    creditSales: P.num("Credit sales", 400000, 0, 1000000, 25000, naira(0)),
    creditPurchases: P.num("Credit purchases", 350000, 0, 1000000, 25000, naira(0)),
    expenses: P.num("Cash expenses", 120000, 50000, 500000, 10000, naira(0)),
  },
  model: (p) => {
    const capital = Math.max(0, p.capital);
    const cashSales = Math.max(0, p.cashSales);
    const creditSales = Math.max(0, p.creditSales);
    const purchases = Math.max(0, p.creditPurchases);
    const expenses = Math.max(0, p.expenses);
    const cash = capital + cashSales - expenses;
    const debtors = creditSales;
    const creditors = purchases;
    const sales = cashSales + creditSales;
    const profit = sales - purchases - expenses;
    const debits = cash + debtors + purchases + expenses;
    const credits = capital + sales + creditors;
    return {
      profit,
      cashBalance: cash,
      debtors,
      creditors,
      sales,
      debits,
      credits,
      difference: debits - credits,
      marginPct: sales > 0 ? (profit / sales) * 100 : 0,
      capital,
      cashSales,
      creditSales,
      purchases,
      expenses,
    };
  },
  entities: {
    profit: { label: "profit for the period", fmt: naira(0) },
    cashBalance: { label: "cash at bank", fmt: naira(0) },
    debtors: { label: "debtors (receivables)", fmt: naira(0) },
    creditors: { label: "creditors (payables)", fmt: naira(0) },
    sales: { label: "total sales", fmt: naira(0) },
    debits: { label: "total debits", fmt: naira(0) },
    credits: { label: "total credits", fmt: naira(0) },
    difference: { label: "debits minus credits", fmt: naira(0) },
    marginPct: { label: "net profit margin", fmt: (v) => `${v.toFixed(1)}%` },
    capital: { label: "capital introduced", fmt: naira(0), param: "capital" },
    cashSales: { label: "cash sales", fmt: naira(0), param: "cashSales" },
    creditSales: { label: "credit sales", fmt: naira(0), param: "creditSales" },
    purchases: { label: "credit purchases", fmt: naira(0), param: "creditPurchases" },
    expenses: { label: "cash expenses", fmt: naira(0), param: "expenses" },
  },
  moves: [
    {
      id: "now.balance",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["debits", "credits", "difference"],
      entities: ["debits", "credits", "difference"],
      say: (c) =>
        `The trial balance totals [[#debits]] on the debit side and [[#credits]] on the credit side, a difference of [[#difference]]. That zero is the double-entry check: every naira recorded as a debit had an equal credit somewhere else.`,
      unpack: () => [
        "A trial balance does not prove the books are free of every error, but if debits and credits disagree then at least one entry is wrong or incomplete.",
      ],
    },
    {
      id: "now.accounts",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["cashBalance", "debtors", "creditors", "profit", "sales"],
      say: (c) =>
        `Cash at bank stands at [[#cashBalance]] and debtors owe [[#debtors]], while creditors are owed [[#creditors]]. Sales total [[#sales]] and profit for the period is [[#profit]].`,
    },
    {
      id: "mech.double",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["cashBalance", "debtors", "creditors", "capital"],
      say: (c) =>
        `Each transaction touches two accounts. Introducing [[#capital]] of capital debits cash and credits capital; a credit sale debits debtors and credits sales; a credit purchase debits purchases and credits creditors; paying an expense debits expenses and credits cash. That is why cash ([[#cashBalance]]), debtors ([[#debtors]]) and creditors ([[#creditors]]) all move together in a balanced set.`,
    },
    {
      id: "mech.profit",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["profit", "sales", "purchases", "marginPct"],
      say: (c) =>
        `Profit is sales [[#sales]] less purchases [[#purchases]] less expenses. Here it comes to [[#profit]], which is a net margin of [[#marginPct]] of sales. Capital introduced is not income: it is the owner's stake, and it shows up as capital on the credit side rather than as sales.`,
    },
    shapMove("debits", (id) =>
      id === "capital"
        ? "the capital introduced"
        : id === "cashSales"
          ? "cash sales"
          : id === "creditSales"
            ? "credit sales"
            : id === "creditPurchases"
              ? "credit purchases"
              : id === "expenses"
                ? "cash expenses"
                : id
    ),
    {
      id: "claim.credit",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["profit"],
      say: (c) => `Add ₦200k of credit sales (up to ₦1m) and profit would ${c.claim("credit-profit")}.`,
    },
    {
      id: "claim.expenses",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["cashBalance"],
      say: (c) => `Pay ₦100k more in cash expenses (up to ₦500k) and the bank balance would ${c.claim("expenses-cash")}.`,
    },
    {
      id: "claim.creditors",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["creditors"],
      say: (c) => `Buy ₦200k more goods on credit (up to ₦1m) and creditors would ${c.claim("purchases-creditors")}.`,
    },
  ],
  claims: [
    {
      id: "credit-profit",
      label: "Profit with ₦200k more credit sales",
      mod: (p) => ({ ...p, creditSales: clamp(p.creditSales + 200000, 0, 1000000) }),
      measure: (_p, s) => s.profit,
      fmt: naira(0),
      why: (c) =>
        c.p.creditSales >= 999999
          ? "Credit sales are already at their ₦1m ceiling, so profit cannot rise this way."
          : "A credit sale debits debtors and credits sales; it adds to turnover without adding a cash cost, so profit rises by the amount of extra sales unless the ceiling stops it.",
    },
    {
      id: "expenses-cash",
      label: "Bank balance with ₦100k more cash expenses",
      mod: (p) => ({ ...p, expenses: clamp(p.expenses + 100000, 50000, 500000) }),
      measure: (_p, s) => s.cashBalance,
      fmt: naira(0),
      why: (c) =>
        c.p.expenses >= 499999
          ? "Cash expenses are already at their ₦500k ceiling, so the bank balance stays put."
          : "Paying an expense in cash credits the bank account, so the cash balance falls; the debit side records the expense, which is why total debits are unchanged even though cash is lower.",
    },
    {
      id: "purchases-creditors",
      label: "Creditors with ₦200k more credit purchases",
      mod: (p) => ({ ...p, creditPurchases: clamp(p.creditPurchases + 200000, 0, 1000000) }),
      measure: (_p, s) => s.creditors,
      fmt: naira(0),
      why: (c) =>
        c.p.creditPurchases >= 999999
          ? "Credit purchases are already at their ₦1m ceiling, so creditors cannot rise further."
          : "Buying goods on credit credits creditors (payables) by the invoice amount, so creditors rise unless the ceiling blocks the purchase.",
    },
  ],
  scenarios: [
    {
      id: "cash-surge",
      label: "A surge in cash sales",
      hint: "cashSales + ₦200k, capped at ₦1m",
      mod: (p) => ({ ...p, cashSales: clamp(p.cashSales + 200000, 0, 1000000) }),
      predict: [
        {
          id: "cs-profit",
          q: "Cash sales rise by ₦200k (up to ₦1m). What happens to profit?",
          entity: "profit",
          opts: dirOpts(0.01, { up: "Rises — more sales for the same costs", down: "Falls", flat: "Stays about the same (already at the ₦1m ceiling)" }),
          why: () => "Cash sales add to turnover and bring cash in without raising purchases or expenses, so profit rises unless cash sales are already at their ceiling.",
        },
        {
          id: "cs-cash",
          q: "And the bank balance?",
          entity: "cashBalance",
          opts: dirOpts(0.01, { up: "Rises — the sale brings cash in", down: "Falls", flat: "Stays about the same (already at the ₦1m ceiling)" }),
          why: () => "A cash sale debits cash and credits sales, so the bank balance rises by the extra sales unless the ceiling blocks the increase.",
        },
      ],
    },
    {
      id: "spend-spree",
      label: "Pay ₦150k more in cash expenses",
      hint: "expenses + ₦150k, capped at ₦500k",
      mod: (p) => ({ ...p, expenses: clamp(p.expenses + 150000, 50000, 500000) }),
      predict: [
        {
          id: "sp-profit",
          q: "Cash expenses rise by ₦150k (up to ₦500k). What happens to profit?",
          entity: "profit",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — expenses are a cost", flat: "Stays about the same (already at the ₦500k ceiling)" }),
          why: () => "Expenses are subtracted in arriving at profit, so paying more lowers profit unless the ceiling blocks the increase.",
        },
        {
          id: "sp-debits",
          q: "And the total of the debit side of the trial balance?",
          entity: "debits",
          opts: dirOpts(0.005, { up: "Rises", down: "Falls", flat: "Stays exactly the same — cash falls by the same amount expenses rise" }),
          why: () => "Total debits are cash + debtors + purchases + expenses. The cash balance falls by the extra expense while the expenses account rises by the same amount, so the two effects cancel and debits do not move.",
        },
      ],
    },
    {
      id: "buy-stock-credit",
      label: "Buy ₦200k more stock on credit",
      hint: "creditPurchases + ₦200k, capped at ₦1m",
      mod: (p) => ({ ...p, creditPurchases: clamp(p.creditPurchases + 200000, 0, 1000000) }),
      predict: [
        {
          id: "bs-creditors",
          q: "Credit purchases rise by ₦200k (up to ₦1m). What happens to creditors?",
          entity: "creditors",
          opts: dirOpts(0.01, { up: "Rises — the business owes more", down: "Falls", flat: "Stays about the same (already at the ₦1m ceiling)" }),
          why: () => "A credit purchase credits creditors, so the amount owed rises unless purchases are already at their ceiling.",
        },
        {
          id: "bs-profit",
          q: "And profit for the period?",
          entity: "profit",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — purchases are charged against sales", flat: "Stays about the same (already at the ₦1m ceiling)" }),
          why: () => "In this simple model all purchases are treated as a period cost, so buying more on credit lowers profit without using any cash — unless the ceiling blocks the purchase.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "double-entry-rule",
      title: "The double-entry rule",
      source: "Standard accounting principle",
      gist: "Every transaction is recorded with equal debits and credits; assets and expenses normally carry debit balances, while liabilities, capital and income carry credit balances.",
      detail:
        "Double-entry bookkeeping keeps the accounting equation (assets = liabilities + capital + profit) true after every transaction. Debits are entries on the left of an account and credits on the right; each transaction has at least one of each, and total debits always equal total credits. Typical debit entries: increase an asset (cash, debtors, stock) or an expense. Typical credit entries: increase a liability (creditors) or income (sales), or introduce capital. A trial balance lists every account's balance on the debit or credit side; if the totals agree, the arithmetic is consistent, though a trial balance can still hide errors such as a transaction omitted entirely or posted to the wrong account on both sides.",
      worked: (c) =>
        `Debit balances: cash ${c.f("cashBalance")}, debtors ${c.f("debtors")}, purchases ${c.f("purchases")}, expenses ${c.f("expenses")}. Credit balances: capital ${c.f("capital")}, sales ${c.f("sales")}, creditors ${c.f("creditors")}. Totals: debits ${c.f("debits")}, credits ${c.f("credits")}, difference ${c.f("difference")}.`,
      liveIds: ["debits", "credits", "difference", "profit"],
    }),
    noteImport({
      id: "profit-note",
      title: "Profit, capital and the accounting equation",
      source: "Past Graph model note",
      gist: "Profit is income minus expenses and belongs to the owner, so it adds to capital; capital introduced is a liability of the business to its owner, not income.",
      detail:
        "In this model sales come from cash and credit transactions, while purchases and expenses are the costs of the period. Profit = sales − purchases − expenses. The closing capital is the opening capital plus profit (assuming no drawings). Check the accounting equation: assets are cash plus debtors; liabilities are creditors; equity is capital plus profit. Because each transaction is double-entered, assets always equal liabilities plus equity. That also explains why the trial balance balances and why paying a cash expense does not change total debits: one debit (expenses) replaces another (cash). Capital introduced increases cash and capital by the same amount, so it never appears as profit.",
      worked: (c) =>
        `Sales ${c.f("sales")} − purchases ${c.f("purchases")} − expenses ${c.f("expenses")} = profit ${c.f("profit")} (margin ${c.f("marginPct")}). Assets: cash ${c.f("cashBalance")} + debtors ${c.f("debtors")}; liabilities: creditors ${c.f("creditors")}.`,
      liveIds: ["profit", "sales", "cashBalance", "marginPct"],
    }),
  ],
  artifact: (s, c) => {
    const items = [
      { label: "Cash", value: s.cashBalance, display: naira(0)(s.cashBalance), color: C.teal },
      { label: "Debtors", value: s.debtors, display: naira(0)(s.debtors), color: C.sky },
      { label: "Purchases", value: s.purchases, display: naira(0)(s.purchases), color: C.sand },
      { label: "Expenses", value: s.expenses, display: naira(0)(s.expenses), color: C.zest },
    ];
    return barScene({
      title: "Debit balances in the trial balance",
      items,
      fmt: naira(0),
      table: tableOf(c, ["debits", "credits", "difference", "profit", "marginPct"]),
    });
  },
});

/* ------------------------------------------------------------------ */
/* 2. Break-even and cost-volume-profit (acc-cost)                     */
/* ------------------------------------------------------------------ */
const breakEvenCost = defineDoc({
  slug: "break-even-cost",
  title: "Break-even and contribution",
  subject: "accounting",
  topic: "acc-cost",
  subtitle: "Fixed costs, unit price and variable cost: contribution per unit and the output needed to break even",
  blurb: "Set fixed costs, selling price, variable cost and output, then watch contribution, break-even units and profit respond.",
  about:
    "A teaching model of cost-volume-profit analysis. Contribution per unit is selling price minus variable cost per unit. Each sale first contributes toward fixed costs; once enough units are sold to cover them, the business breaks even, where profit = output × contribution − fixed costs. Break-even output is fixed costs divided by contribution per unit, valid only when contribution is positive (if price is at or below variable cost, selling more never covers fixed costs and the page reports that break-even is never reached). The break-even revenue is break-even units times price, and the contribution margin ratio is contribution divided by price. The model assumes constant unit prices and variable costs, a single product, and that all output produced is sold; it ignores discounts, step changes in fixed costs, mixed products and tax.",
  params: {
    fixedCost: P.num("Fixed costs", 300000, 50000, 1000000, 10000, naira(0)),
    unitPrice: P.num("Selling price per unit", 250, 50, 1000, 5, naira(0)),
    unitVariable: P.num("Variable cost per unit", 150, 20, 800, 5, naira(0)),
    output: P.num("Output and sales (units)", 1800, 0, 5000, 50, (v) => `${trimmed(v, 0)} units`),
  },
  model: (p) => {
    const fixed = Math.max(0, p.fixedCost);
    const price = Math.max(1, p.unitPrice);
    const variable = Math.max(0, p.unitVariable);
    const output = Math.max(0, p.output);
    const cm = price - variable;
    const beUnits = cm > 0 ? fixed / cm : 0;
    const profit = output * cm - fixed;
    const totalRevenue = output * price;
    const totalCost = fixed + output * variable;
    return {
      profit,
      cm,
      beUnits,
      beRevenue: beUnits * price,
      cmRatio: (cm / price) * 100,
      totalRevenue,
      totalCost,
      fixedCost: fixed,
      unitPrice: price,
      unitVariable: variable,
      output,
    };
  },
  entities: {
    profit: { label: "profit or loss", fmt: naira(0) },
    cm: { label: "contribution per unit", fmt: naira(0) },
    beUnits: { label: "break-even output", fmt: (v) => (v > 0 ? `${trimmed(v, 0)} units` : "Never — contribution is zero or negative") },
    beRevenue: { label: "break-even revenue", fmt: naira(0) },
    cmRatio: { label: "contribution margin ratio", fmt: (v) => `${v.toFixed(1)}%` },
    totalRevenue: { label: "total revenue", fmt: naira(0) },
    totalCost: { label: "total cost", fmt: naira(0) },
    fixedCost: { label: "fixed costs", fmt: naira(0), param: "fixedCost" },
    unitPrice: { label: "selling price", fmt: naira(0), param: "unitPrice" },
    unitVariable: { label: "variable cost per unit", fmt: naira(0), param: "unitVariable" },
    output: { label: "output and sales", fmt: (v) => `${trimmed(v, 0)} units`, param: "output" },
  },
  moves: [
    {
      id: "now.profit",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["profit", "cm"],
      entities: ["unitPrice", "unitVariable", "cm", "fixedCost", "output", "profit"],
      say: (c) =>
        `Each unit sells for [[#unitPrice]] and costs [[#unitVariable]] to make, so its contribution is [[#cm]]. Against fixed costs of [[#fixedCost]], making and selling [[#output]] leaves a profit or loss of [[#profit]].`,
      unpack: () => [
        "Profit is contribution per unit times units sold, minus fixed costs. Contribution is what each sale leaves to pay for fixed costs and then profit.",
      ],
    },
    {
      id: "now.breakeven",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["beUnits", "beRevenue", "cmRatio"],
      say: (c) =>
        `Fixed costs divided by contribution gives a break-even output of [[#beUnits]] — that is [[#beRevenue]] of sales. The contribution margin ratio is [[#cmRatio]] of the selling price.`,
    },
    {
      id: "mech.contribution",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      entities: ["cm", "unitPrice", "unitVariable"],
      say: (c) =>
        `Contribution per unit is [[#cm]] ([[#unitPrice]] price less [[#unitVariable]] variable cost). It is not the same as profit: until cumulative contribution covers fixed costs, the business is making a loss even though every unit sold contributes something positive — if it contributes anything at all.`,
    },
    {
      id: "mech.breakeven",
      section: "drivers",
      weight: 0.95,
      order: 2,
      para: 1,
      entities: ["fixedCost", "beUnits", "profit", "totalRevenue", "totalCost"],
      say: (c) =>
        `Break-even divides [[#fixedCost]] of fixed costs by [[#cm]] of contribution. At the current output, revenue is [[#totalRevenue]] and total cost is [[#totalCost]], leaving [[#profit]]. Raising the selling price or cutting variable cost steepens each unit's contribution; raising fixed costs pushes break-even further away.`,
    },
    shapMove("profit", (id) =>
      id === "fixedCost"
        ? "fixed costs"
        : id === "unitPrice"
          ? "the selling price"
          : id === "unitVariable"
            ? "the variable cost"
            : id === "output"
              ? "output and sales"
              : id
    ),
    {
      id: "claim.price",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["profit"],
      say: (c) => `Raise the selling price by ₦50 (up to ₦1,000) and profit would ${c.claim("price-up")}.`,
    },
    {
      id: "claim.fixed",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["profit"],
      say: (c) => `Add ₦100k to fixed costs (up to ₦1m) and profit would ${c.claim("fixed-up")}.`,
    },
    {
      id: "claim.var",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["profit"],
      say: (c) => `Cut variable cost by ₦30 a unit (down to ₦20) and profit would ${c.claim("var-down")}.`,
    },
  ],
  claims: [
    {
      id: "price-up",
      label: "Profit with the selling price ₦50 higher",
      mod: (p) => ({ ...p, unitPrice: clamp(p.unitPrice + 50, 50, 1000) }),
      measure: (_p, s) => s.profit,
      fmt: naira(0),
      why: (c) =>
        c.p.unitPrice >= 999.999
          ? "The selling price is already at its ₦1,000 ceiling, so profit cannot rise this way."
          : c.p.output <= 0
            ? "No units are being sold at the current output, so a higher price adds nothing to profit."
            : "A higher price raises contribution per unit by ₦50, and each unit sold contributes that much more toward fixed costs and profit.",
    },
    {
      id: "fixed-up",
      label: "Profit with fixed costs ₦100k higher",
      mod: (p) => ({ ...p, fixedCost: clamp(p.fixedCost + 100000, 50000, 1000000) }),
      measure: (_p, s) => s.profit,
      fmt: naira(0),
      why: (c) =>
        c.p.fixedCost >= 999999
          ? "Fixed costs are already at their ₦1m ceiling, so profit stays put."
          : "Fixed costs are subtracted after contribution, so an extra ₦100k of fixed cost lowers profit by ₦100k (or the unclamped amount if the ceiling trims it).",
    },
    {
      id: "var-down",
      label: "Profit with variable cost ₦30 lower",
      mod: (p) => ({ ...p, unitVariable: clamp(p.unitVariable - 30, 20, 800) }),
      measure: (_p, s) => s.profit,
      fmt: naira(0),
      why: (c) =>
        c.p.unitVariable <= 20.001
          ? "Variable cost is already at its ₦20 floor, so it cannot fall further."
          : c.p.output <= 0
            ? "No units are sold yet, so a lower variable cost does not change profit."
            : "Lower variable cost raises contribution per unit, so profit rises by the saving times the units sold (unless the floor limits the cut).",
    },
  ],
  scenarios: [
    {
      id: "raise-price",
      label: "Raise the price by ₦50",
      hint: "unitPrice + ₦50, capped at ₦1,000",
      mod: (p) => ({ ...p, unitPrice: clamp(p.unitPrice + 50, 50, 1000) }),
      predict: [
        {
          id: "rp-profit",
          q: "The selling price rises by ₦50 (up to ₦1,000). What happens to profit?",
          entity: "profit",
          opts: dirOpts(0.01, { up: "Rises — each unit contributes more", down: "Falls", flat: "Stays about the same (already at the ceiling, or zero output)" }),
          why: () => "A higher price raises contribution per unit, adding to profit for every unit sold — unless the price is already at its ceiling or no units are sold.",
        },
        {
          id: "rp-be",
          q: "And the break-even output?",
          entity: "beUnits",
          opts: dirOpts(0.01, {
            up: "Rises — contribution was negative or zero and turns positive",
            down: "Falls — fewer units are needed to cover fixed costs",
            flat: "Stays about the same (still no positive contribution, or already at the ceiling)",
          }),
          why: () => "Break-even is fixed costs divided by contribution. Raising price increases contribution, so fewer units are needed once contribution is positive; if contribution was negative or zero, break-even stays at 'never' until it turns positive, at which point it jumps from zero to a finite number.",
        },
      ],
    },
    {
      id: "automate",
      label: "Automate: more fixed cost, less variable cost",
      hint: "fixedCost + ₦150k and unitVariable − ₦30 (within limits)",
      mod: (p) => ({
        ...p,
        fixedCost: clamp(p.fixedCost + 150000, 50000, 1000000),
        unitVariable: clamp(p.unitVariable - 30, 20, 800),
      }),
      predict: [
        {
          id: "au-profit",
          q: "Fixed costs rise by ₦150k while variable cost falls by ₦30 a unit. What happens to profit at this output?",
          entity: "profit",
          opts: dirOpts(0.01, {
            up: "Rises — the variable saving outweighs the extra fixed cost",
            down: "Falls — the extra fixed cost outweighs the variable saving",
            flat: "Stays about the same (the two effects cancel, or both are blocked by limits)",
          }),
          why: () => "Profit changes by output × ₦30 saved minus the extra fixed cost. At high output the saving wins; at low output the fixed cost increase dominates; the direction genuinely depends on the numbers.",
        },
        {
          id: "au-be",
          q: "And the break-even output?",
          entity: "beUnits",
          opts: dirOpts(0.01, {
            up: "Rises — higher fixed costs need more units to cover",
            down: "Falls — the bigger contribution per unit wins",
            flat: "Stays about the same (no positive contribution either way, or the changes cancel)",
          }),
          why: () => "Break-even is fixed costs divided by contribution per unit. Fixed costs go up in the numerator and contribution goes up in the denominator, so the new break-even can be higher or lower depending on which effect is proportionally larger.",
        },
      ],
    },
    {
      id: "sell-more",
      label: "Sell 1,000 more units",
      hint: "output + 1,000, capped at 5,000 units",
      mod: (p) => ({ ...p, output: clamp(p.output + 1000, 0, 5000) }),
      predict: [
        {
          id: "sm-profit",
          q: "Output and sales rise by 1,000 units (up to 5,000). What happens to profit?",
          entity: "profit",
          opts: dirOpts(0.01, {
            up: "Rises — each extra unit adds positive contribution",
            down: "Falls — contribution is negative, so each extra unit adds to the loss",
            flat: "Stays about the same (zero contribution, or already at 5,000 units)",
          }),
          why: () => "Extra units change profit by contribution per unit × extra units. That is positive when price exceeds variable cost, negative when variable cost exceeds price, and zero at equality; if output is already at 5,000 the cap blocks any change.",
        },
        {
          id: "sm-rev",
          q: "And total revenue?",
          entity: "totalRevenue",
          opts: dirOpts(0.01, { up: "Rises — more units sold at a positive price", down: "Falls", flat: "Stays about the same (already at 5,000 units)" }),
          why: () => "Revenue is price times units, and price is always positive here, so more units raise revenue unless the 5,000-unit ceiling blocks the increase.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "cvp-note",
      title: "Contribution and break-even",
      source: "Standard cost-accounting method",
      gist: "Contribution per unit = price − variable cost per unit. Break-even units = fixed costs ÷ contribution per unit; if contribution is zero or negative, break-even is never reached.",
      detail:
        "Cost-volume-profit analysis sorts costs into fixed costs (rent, salaries, insurance — unchanged with output in the short run) and variable costs (materials, direct labour — proportional to output). Contribution per unit is what each sale adds toward fixed costs and profit. At break-even, total contribution exactly equals fixed costs, so profit is zero: fixed costs ÷ contribution per unit gives break-even units. Multiplying by the price gives break-even revenue, and contribution ÷ price is the contribution margin ratio, useful for multi-product questions. The method assumes constant prices and variable costs per unit, a single product or a fixed sales mix, and no changes in stock; real businesses face discounts, step costs and capacity limits that bend the straight lines.",
      worked: (c) =>
        `Price ${c.f("unitPrice")} − variable cost ${c.f("unitVariable")} = contribution ${c.f("cm")} per unit. Fixed costs ${c.f("fixedCost")} ÷ ${c.f("cm")} gives break-even output ${c.f("beUnits")} (revenue ${c.f("beRevenue")}). At ${c.f("output")} the profit is ${c.f("profit")}.`,
      liveIds: ["cm", "beUnits", "beRevenue", "profit"],
    }),
    noteImport({
      id: "margin-safety-note",
      title: "Contribution margin ratio and why output matters",
      source: "Past Graph model note",
      gist: "The contribution margin ratio is contribution as a share of price; once output passes break-even, every extra unit's contribution drops straight into profit.",
      detail:
        "A contribution margin ratio of 40% means 40 kobo of every naira of sales contributes toward fixed costs and profit. Higher ratios (from premium pricing or low variable cost) mean a smaller rise in sales is needed to cover fixed costs. Below break-even the business makes a loss equal to the uncovered fixed costs; above break-even profit grows by contribution per unit for each extra sale. That asymmetry — losses shrink and profit grows at the same rate per unit — is why operating leverage matters: high fixed costs and high contribution make profits swing strongly when sales change. In this model fixed costs and unit contribution are held constant across all output levels, which keeps the profit line straight.",
      worked: (c) =>
        `With contribution ${c.f("cm")} on a ${c.f("unitPrice")} price, the margin ratio is ${c.f("cmRatio")}. At ${c.f("output")} units, revenue ${c.f("totalRevenue")} against total cost ${c.f("totalCost")} gives ${c.f("profit")}; break-even is ${c.f("beUnits")} units.`,
      liveIds: ["cm", "cmRatio", "beUnits", "profit"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "output",
      yEntity: "profit",
      title: "Profit against output",
      xLabel: "output and sales (units)",
      yLabel: "profit or loss",
      xFmt: (v) => `${trimmed(v, 0)}`,
      yFmt: (v) => naira(0)(v),
      tableIds: ["cm", "beUnits", "beRevenue", "profit", "cmRatio"],
      markerLabel: `now ${naira(0)(s.profit)}`,
      guides: [{ axis: "y", at: 0, label: "break-even", color: C.teal }],
      yMin: undefined,
    }),
});

/* ------------------------------------------------------------------ */
/* 3. Depreciation: straight-line vs reducing balance (acc-final-accounts) */
/* ------------------------------------------------------------------ */
const depreciationAccounts = defineDoc({
  slug: "depreciation-accounts",
  title: "Depreciation: straight-line and reducing balance",
  subject: "accounting",
  topic: "acc-final-accounts",
  subtitle: "Two methods for spreading the cost of a non-current asset over its life",
  blurb: "Change the cost, residual value, useful life, elapsed years and reducing-balance rate to compare the two methods.",
  about:
    "A teaching model of depreciation for a single non-current asset. Under the straight-line method the same amount is charged each year: (cost − residual value) divided by useful life, so accumulated depreciation grows evenly until the carrying amount reaches the residual value. Under the reducing-balance method a fixed percentage is charged on the carrying amount each year, so the charge is largest early on and shrinks over time; depreciation stops once the carrying amount reaches the residual value. Residual value is set as a percentage of cost so it can never exceed cost. The model works in whole years, ignores part-year charges, revaluations, disposals and tax allowances, and treats the asset as held throughout.",
  params: {
    cost: P.num("Cost of the asset", 1200000, 100000, 5000000, 50000, naira(0)),
    scrapPct: P.num("Residual value (% of cost)", 15, 0, 40, 1, (v) => `${v.toFixed(0)}%`),
    life: P.num("Useful life", 5, 2, 15, 1, (v) => `${v.toFixed(0)} years`),
    years: P.num("Years since purchase", 2, 0, 15, 1, (v) => `${v.toFixed(0)} years`),
    rate: P.num("Reducing-balance rate", 30, 10, 50, 1, (v) => `${v.toFixed(0)}% a year`),
    mode: P.opt("Depreciation method", "straight", ["straight", "reducing"], {
      straight: "Straight-line",
      reducing: "Reducing balance",
    }),
  },
  model: (p) => {
    const cost = Math.max(1, p.cost);
    const residual = (cost * clamp(p.scrapPct, 0, 40)) / 100;
    const life = Math.max(1, Math.round(p.life));
    const t = Math.max(0, Math.round(p.years));
    const rate = clamp(p.rate, 10, 50) / 100;
    let carrying: number;
    let accum: number;
    let yearCharge: number;
    if (p.mode === "reducing") {
      const at = (k: number) => Math.max(residual, cost * Math.pow(1 - rate, Math.max(0, k)));
      carrying = at(t);
      accum = cost - carrying;
      yearCharge = t >= 1 ? at(t - 1) - at(t) : 0;
    } else {
      const annual = (cost - residual) / life;
      const k = Math.min(t, life);
      accum = annual * k;
      carrying = cost - accum;
      yearCharge = t >= 1 && t <= life ? annual : 0;
    }
    return {
      carrying,
      accum,
      yearCharge,
      residual,
      netBookPct: (carrying / cost) * 100,
      cost,
      life,
      years: t,
      ratePct: clamp(p.rate, 10, 50),
    };
  },
  entities: {
    carrying: { label: "the carrying amount", fmt: naira(0) },
    accum: { label: "accumulated depreciation", fmt: naira(0) },
    yearCharge: { label: "the depreciation charge for the latest year", fmt: naira(0) },
    residual: { label: "the residual value", fmt: naira(0) },
    netBookPct: { label: "the carrying amount as a share of cost", fmt: (v) => `${v.toFixed(1)}%` },
    cost: { label: "cost", fmt: naira(0), param: "cost" },
    life: { label: "useful life", fmt: (v) => `${trimmed(v, 0)} years`, param: "life" },
    years: { label: "years since purchase", fmt: (v) => `${trimmed(v, 0)} years`, param: "years" },
    ratePct: { label: "reducing-balance rate", fmt: (v) => `${v.toFixed(0)}% a year`, param: "rate" },
  },
  moves: [
    {
      id: "now.carry",
      section: "now",
      weight: 1.3,
      order: 1,
      para: 0,
      watch: ["carrying", "accum"],
      entities: ["cost", "years", "carrying", "accum", "residual"],
      say: (c) =>
        c.p.mode === "reducing"
          ? `Using reducing balance on an asset costing [[#cost]], after [[#years]] the carrying amount is [[#carrying]] and accumulated depreciation is [[#accum]]. Depreciation will never take the carrying amount below the residual value of [[#residual]].`
          : `Using straight-line depreciation on an asset costing [[#cost]] with a residual value of [[#residual]], after [[#years]] the carrying amount is [[#carrying]] and accumulated depreciation is [[#accum]].`,
      unpack: () => [
        "Carrying amount is cost minus accumulated depreciation. Depreciation spreads the depreciable amount (cost minus residual value) over the years the business uses the asset.",
      ],
    },
    {
      id: "now.charge",
      section: "now",
      weight: 1.15,
      order: 2,
      para: 1,
      entities: ["yearCharge", "netBookPct"],
      say: (c) =>
        `The latest year's depreciation charge is [[#yearCharge]] — zero in years after the asset is fully written down. The carrying amount is [[#netBookPct]] of the original cost.`,
    },
    {
      id: "mech.straight",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      when: (c) => c.p.mode === "straight",
      entities: ["residual", "yearCharge", "life", "carrying"],
      say: (c) =>
        `Straight-line takes the same slice every year: (cost − residual) ÷ useful life. With a residual of [[#residual]] over [[#life]], each full year charges [[#yearCharge]] until the carrying amount reaches residual.`,
    },
    {
      id: "mech.reducing",
      section: "drivers",
      weight: 1.0,
      order: 1,
      para: 0,
      when: (c) => c.p.mode === "reducing",
      entities: ["ratePct", "yearCharge", "carrying", "residual"],
      say: (c) =>
        `Reducing balance charges [[#ratePct]] of whatever carrying amount is left each year. The charge is biggest in year one and shrinks as the carrying amount falls: the latest charge is [[#yearCharge]] on a carrying amount of [[#carrying]]. Once the carrying amount reaches the residual value [[#residual]], charging stops.`,
    },
    {
      id: "mech.compare",
      section: "drivers",
      weight: 0.9,
      order: 2,
      para: 1,
      entities: ["yearCharge", "accum", "carrying", "life"],
      say: (c) =>
        `The two methods suit different assets: straight-line gives an even charge, which fits assets used evenly through life, while reducing balance front-loads the cost for assets that lose value quickly or need more repairs later. Both stop at residual value, and the reducing-balance method ignores the useful-life setting unless a residual floor stops it first.`,
    },
    shapMove("carrying", (id) =>
      id === "cost"
        ? "the asset's cost"
        : id === "scrapPct"
          ? "the residual value"
          : id === "life"
            ? "the useful life"
            : id === "years"
              ? "the years since purchase"
              : id === "rate"
                ? "the reducing-balance rate"
                : id === "mode"
                  ? "the depreciation method"
                  : id
    ),
    {
      id: "claim.years",
      section: "whatif",
      weight: 0.95,
      order: 1,
      para: 0,
      entities: ["carrying"],
      say: (c) => `Hold the asset for 1 more year (up to 15) and the carrying amount would ${c.claim("one-more-year")}.`,
    },
    {
      id: "claim.cost",
      section: "whatif",
      weight: 0.9,
      order: 2,
      para: 0,
      entities: ["carrying"],
      say: (c) => `Pay ₦500k more for the asset (up to ₦5m) and the carrying amount would ${c.claim("cost-more")}.`,
    },
    {
      id: "claim.rate",
      section: "whatif",
      weight: 0.85,
      order: 3,
      para: 1,
      entities: ["carrying"],
      say: (c) => `Raise the reducing-balance rate by 10 points (up to 50%) and the carrying amount would ${c.claim("rate-up")}.`,
    },
  ],
  claims: [
    {
      id: "one-more-year",
      label: "Carrying amount one year later",
      mod: (p) => ({ ...p, years: clamp(p.years + 1, 0, 15) }),
      measure: (_p, s) => s.carrying,
      fmt: naira(0),
      why: (c, truth) => {
        if (c.p.years >= 14.999) return "The asset is already at the 15-year limit of the model, so there is no next year.";
        if (truth === "flat") return "The carrying amount is already at its floor — the residual value, or the end of the asset's useful life under straight-line — so another year adds no depreciation.";
        return "Another year adds one more year's depreciation, so the carrying amount falls (by the fixed annual charge under straight-line, or by the shrinking charge under reducing balance).";
      },
    },
    {
      id: "cost-more",
      label: "Carrying amount with the asset costing ₦500k more",
      mod: (p) => ({ ...p, cost: clamp(p.cost + 500000, 100000, 5000000) }),
      measure: (_p, s) => s.carrying,
      fmt: naira(0),
      why: (c, truth) => {
        if (c.p.cost >= 4999999) return "The asset is already at the model's ₦5m cost ceiling, so the carrying amount cannot rise.";
        if (truth === "flat") return "The cost change is too small here to move the carrying amount noticeably.";
        return "Both residual value and depreciation are proportional to cost, so a higher cost raises the carrying amount unless the ceiling trims the increase.";
      },
    },
    {
      id: "rate-up",
      label: "Carrying amount with the reducing-balance rate 10 points higher",
      mod: (p) => ({ ...p, rate: clamp(p.rate + 10, 10, 50) }),
      measure: (_p, s) => s.carrying,
      fmt: naira(0),
      why: (c) => {
        if (c.p.mode !== "reducing") return "The asset is being depreciated straight-line, where the reducing-balance rate is not used, so the carrying amount does not change. Switch the method to reducing balance to see the rate act.";
        if (c.p.rate >= 49.999) return "The reducing-balance rate is already at its 50% ceiling.";
        if (c.p.years <= 0) return "No years have passed yet, so depreciation has not started and the rate has nothing to act on.";
        return "A higher reducing-balance rate takes a bigger bite out of the carrying amount each year, so the carrying amount falls (unless the residual floor has already been reached).";
      },
    },
  ],
  scenarios: [
    {
      id: "five-years-on",
      label: "Five more years pass",
      hint: "years + 5, capped at 15",
      mod: (p) => ({ ...p, years: clamp(p.years + 5, 0, 15) }),
      predict: [
        {
          id: "fy-carry",
          q: "Five more years pass (up to 15). What happens to the carrying amount?",
          entity: "carrying",
          opts: dirOpts(0.01, { up: "Rises", down: "Falls — more depreciation accumulates", flat: "Stays about the same (already at residual value, fully depreciated, or at 15 years)" }),
          why: () => "Each extra year adds depreciation, lowering the carrying amount toward the residual value. Once the asset is fully written down or at the residual floor, further years change nothing; at 15 years the cap blocks any change.",
        },
        {
          id: "fy-accum",
          q: "And accumulated depreciation?",
          entity: "accum",
          opts: dirOpts(0.01, { up: "Rises — more has been written off", down: "Falls", flat: "Stays about the same (already fully depreciated, or at 15 years)" }),
          why: () => "Accumulated depreciation is cost minus carrying amount, so it moves in the opposite direction to the carrying amount.",
        },
      ],
    },
    {
      id: "switch-reducing",
      label: "Switch to reducing balance",
      hint: "Change the method to reducing balance at the current rate",
      mod: (p) => ({ ...p, mode: "reducing" }),
      predict: [
        {
          id: "sr-carry",
          q: "The method changes from straight-line to reducing balance. What happens to the carrying amount?",
          entity: "carrying",
          opts: dirOpts(0.01, {
            up: "Rises — reducing balance has written off less by this year",
            down: "Falls — reducing balance has written off more by this year",
            flat: "Stays about the same (already reducing balance, nothing written off yet, or both methods agree)",
          }),
          why: () => "Reducing balance charges a high percentage on the carrying amount early and less later, while straight-line spreads evenly. Depending on the rate, life and elapsed years, one method can be ahead of the other; at year zero both give cost, and if the method is already reducing nothing changes.",
        },
        {
          id: "sr-share",
          q: "And the carrying amount as a share of cost?",
          entity: "netBookPct",
          opts: dirOpts(0.01, {
            up: "Rises — more of the cost remains on the books",
            down: "Falls — less of the cost remains on the books",
            flat: "Stays about the same (no change in carrying amount)",
          }),
          why: () => "Cost is unchanged, so the percentage of cost remaining moves in the same direction as the carrying amount itself.",
        },
      ],
    },
    {
      id: "longer-life",
      label: "Extend the useful life by 5 years",
      hint: "life + 5, capped at 15 years",
      mod: (p) => ({ ...p, life: clamp(p.life + 5, 2, 15) }),
      predict: [
        {
          id: "ll-carry",
          q: "The useful life is extended by 5 years (up to 15). What happens to the carrying amount?",
          entity: "carrying",
          opts: dirOpts(0.01, {
            up: "Rises — a longer life spreads the cost more thinly under straight-line",
            down: "Falls",
            flat: "Stays about the same (reducing balance ignores useful life, or life is already at 15 years)",
          }),
          why: () => "Under straight-line the annual charge is (cost − residual) ÷ life, so a longer life means less depreciation by the same year and a higher carrying amount. Reducing balance does not use the life setting at all, so its carrying amount stays put; at the 15-year ceiling nothing changes either.",
        },
        {
          id: "ll-accum",
          q: "And accumulated depreciation?",
          entity: "accum",
          opts: dirOpts(0.01, {
            up: "Rises",
            down: "Falls — less has been written off under straight-line",
            flat: "Stays about the same (reducing balance ignores useful life, or life is already at 15 years)",
          }),
          why: () => "Accumulated depreciation is cost minus carrying amount, so it moves opposite to the carrying amount.",
        },
      ],
    },
  ],
  imports: [
    noteImport({
      id: "depreciation-methods",
      title: "Straight-line and reducing-balance depreciation",
      source: "Standard financial-accounting methods",
      gist: "Straight-line charges (cost − residual) ÷ life evenly each year; reducing balance charges a fixed percentage of the remaining carrying amount, giving larger charges early on.",
      detail:
        "Depreciation allocates the cost of a non-current asset, less its estimated residual value, over its useful life. Straight-line is the simplest: the same expense each year, ending exactly at residual value after the useful life. Reducing balance applies a constant percentage to the opening carrying amount, so the expense falls each year and the carrying amount approaches residual value asymptotically; the business usually stops charging once carrying amount reaches residual value. Reducing balance matches the higher repair and maintenance costs of older assets with lower depreciation charges later. Neither method is about setting the asset's market value: both are accounting allocations of cost. The model uses whole years and a residual value set as a proportion of cost.",
      worked: (c) =>
        `Cost ${c.f("cost")}, residual ${c.f("residual")}, carrying amount after ${c.f("years")} is ${c.f("carrying")} (${c.f("netBookPct")} of cost), accumulated depreciation ${c.f("accum")}, latest charge ${c.f("yearCharge")}.`,
      liveIds: ["carrying", "accum", "yearCharge", "residual"],
    }),
    noteImport({
      id: "carrying-note",
      title: "Carrying amount, accumulated depreciation and profit",
      source: "Past Graph model note",
      gist: "Carrying amount = cost − accumulated depreciation. Depreciation is an expense that reduces profit each year even though no cash leaves the business at that moment.",
      detail:
        "On the statement of financial position the asset appears at carrying amount (also called net book value): cost less everything written off so far. Accumulated depreciation is the total charged since purchase. Each year's depreciation charge goes to the income statement as an expense, reducing profit, but it is a non-cash expense: the cash was spent when the asset was bought. That is why a business can report a profit and still be short of cash, and why depreciation is added back in the cash-flow statement. Under straight-line, the charge is the same every full year; under reducing balance, the charge is heavy early and light later, so profit is lower in the early years and higher later than under straight-line for the same asset.",
      worked: (c) =>
        `The asset shows at ${c.f("carrying")} after ${c.f("years")} (cost ${c.f("cost")}, accumulated depreciation ${c.f("accum")}, residual ${c.f("residual")}). This year's charge is ${c.f("yearCharge")}.`,
      liveIds: ["carrying", "accum", "yearCharge"],
    }),
  ],
  artifact: (s, c) =>
    sweepPlot({
      c,
      xParam: "years",
      yEntity: "carrying",
      title: "Carrying amount over the asset's life",
      xLabel: "years since purchase",
      yLabel: "carrying amount",
      xFmt: (v) => `${trimmed(v, 0)} yr`,
      yFmt: (v) => naira(0)(v),
      tableIds: ["carrying", "accum", "yearCharge", "residual", "netBookPct"],
      markerLabel: `now ${naira(0)(s.carrying)}`,
      guides: [{ axis: "y", at: s.residual, label: "residual value", color: C.teal }],
    }),
});

export const accountingDocs = [doubleEntryTrial, breakEvenCost, depreciationAccounts];
