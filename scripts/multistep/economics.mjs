import { P, M, S, W } from "./_kit.mjs";

export default P("economics", [
  M(
    "macro-growth",
    "In a year, an economy records: consumption ₦420m, investment ₦180m, government spending ₦150m, exports ₦90m, imports ₦60m, net factor income from abroad ₦20m, depreciation ₦25m, and indirect taxes less subsidies ₦20m. Using the expenditure approach, work through the accounts: national income is",
    [
      S(
        "Sum expenditure to get GDP",
        "math",
        "GDP at market prices = C + I + G + (X − M) = 420 + 180 + 150 + (90 − 60) = ₦780 million.",
        "Exports are spending on domestic output; imports are spending on foreign output and are deducted.",
        [
          W(
            "Add imports instead of subtracting",
            "GDP = 420 + 180 + 150 + 90 + 60 = ₦900 million.",
            "Imports are spending on goods produced abroad, so they are deducted from total expenditure to avoid counting foreign output as domestic production.",
          ),
          W(
            "Leave out government spending",
            "GDP = 420 + 180 + (90 − 60) = ₦630 million.",
            "Government purchases of goods and services are a component of aggregate expenditure and must be included.",
          ),
        ],
      ),
      S(
        "Convert GDP to GNP",
        "math",
        "GNP = GDP + net factor income from abroad = 780 + 20 = ₦800 million.",
        "GNP measures income earned by a country's nationals, wherever the production happened.",
        [
          W(
            "Subtract net factor income",
            "GNP = 780 − 20 = ₦760 million.",
            "Income earned by nationals abroad adds to GNP; net factor income from abroad is added to GDP, not subtracted.",
          ),
          W(
            "Ignore net factor income",
            "GNP = GDP = ₦780 million.",
            "GNP converts domestic production to income of nationals by adding net factor income from abroad; ignoring it confuses GDP with GNP.",
          ),
        ],
      ),
      S(
        "Deduct depreciation to get NNP",
        "math",
        "NNP at market prices = GNP − depreciation = 800 − 25 = ₦775 million.",
        "Depreciation is capital consumed in production, so it is removed to reach a net measure.",
        [
          W(
            "Add depreciation",
            "NNP = 800 + 25 = ₦825 million.",
            "Depreciation is capital consumption, so it is deducted from GNP to get net national product, not added.",
          ),
          W(
            "Deduct indirect taxes here",
            "NNP = 800 − 20 = ₦780 million.",
            "Indirect taxes are adjusted at the market-price-to-factor-cost step, after NNP has been found.",
          ),
        ],
      ),
      S(
        "Remove net indirect taxes for national income",
        "math",
        "National income (NNP at factor cost) = NNP − indirect taxes + subsidies = 775 − 20 = ₦755 million.",
        "Indirect taxes less subsidies = net indirect taxes = ₦20m.",
        [
          W(
            "Add net indirect taxes",
            "National income = 775 + 20 = ₦795 million.",
            "Indirect taxes raise market prices above the incomes of factors, so net indirect taxes are subtracted to get factor cost.",
          ),
          W(
            "Stop at NNP",
            "National income = NNP = ₦775 million.",
            "₦775 million is NNP at market prices; national income is NNP at factor cost, so net indirect taxes must still be removed.",
          ),
        ],
      ),
    ],
    "₦755 million",
    ["₦775 million", "₦780 million", "₦795 million"],
    "GDP at market prices = 420 + 180 + 150 + (90 − 60) = 780. Adding net factor income from abroad gives GNP = 800; subtracting depreciation gives NNP = 775; subtracting net indirect taxes of 20 gives national income at factor cost = ₦755 million.",
  ),
]);
