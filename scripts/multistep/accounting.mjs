import { P, M, S, W } from "./_kit.mjs";

export default P("accounting", [
  M(
    "acc-depreciation",
    "A machine costs ₦2,000,000, has an estimated residual value of ₦200,000 and a useful life of 4 years. Depreciation is straight-line. Work through the accounts: the carrying amount at the end of year 2 is",
    [
      S(
        "Find the depreciable amount",
        "math",
        "Depreciable amount = cost − residual value = ₦2,000,000 − ₦200,000 = ₦1,800,000.",
        "Residual value is never depreciated.",
        [
          W(
            "Depreciate the full cost",
            "Depreciable amount = ₦2,000,000 − ₦0 = ₦2,000,000.",
            "Residual value of ₦200,000 is expected to remain at the end of the asset's life, so it is excluded.",
          ),
          W(
            "Add residual value to cost",
            "Depreciable amount = ₦2,000,000 + ₦200,000 = ₦2,200,000.",
            "Residual value reduces the amount to be spread; it is subtracted from cost, not added.",
          ),
        ],
      ),
      S(
        "Spread it over the useful life",
        "math",
        "Annual depreciation = ₦1,800,000 ÷ 4 years = ₦450,000 per year.",
        "Straight-line spreads the depreciable amount evenly across the useful life.",
        [
          W(
            "Divide cost only by 4",
            "Annual depreciation = ₦2,000,000 ÷ 4 = ₦500,000 per year.",
            "This ignores the ₦200,000 residual value, so it over-depreciates the asset by ₦50,000 a year.",
          ),
          W(
            "Multiply by 4",
            "Annual depreciation = ₦1,800,000 × 4 = ₦7,200,000 per year.",
            "The depreciable amount is divided by the life, not multiplied; an annual charge above cost is impossible.",
          ),
        ],
      ),
      S(
        "Accumulate two years' depreciation",
        "math",
        "After 2 years, accumulated depreciation = 2 × ₦450,000 = ₦900,000.",
        "Accumulated depreciation is a credit balance set against cost.",
        [
          W(
            "Count only one year",
            "Accumulated depreciation after 2 years = ₦450,000.",
            "Two full years have passed, so the annual charge must be counted twice.",
          ),
          W(
            "Deduct residual from the annual charge",
            "Accumulated depreciation = ₦450,000 − ₦200,000 = ₦250,000.",
            "Residual value is not subtracted from the annual charge; accumulated depreciation is simply 2 × ₦450,000.",
          ),
        ],
      ),
      S(
        "Find the carrying amount",
        "math",
        "Carrying amount = cost − accumulated depreciation = ₦2,000,000 − ₦900,000 = ₦1,100,000.",
        "Check: residual ₦200,000 + 2 remaining years × ₦450,000 = ₦1,100,000.",
        [
          W(
            "Subtract residual value instead",
            "Carrying amount = ₦2,000,000 − ₦200,000 = ₦1,800,000.",
            "₦1,800,000 is the depreciable amount at the start; it does not reflect two years of use.",
          ),
          W(
            "Add accumulated depreciation to cost",
            "Carrying amount = ₦2,000,000 + ₦900,000 = ₦2,900,000.",
            "Accumulated depreciation reduces the carrying amount; it is deducted from cost, not added.",
          ),
        ],
      ),
    ],
    "₦1,100,000",
    ["₦1,800,000", "₦900,000", "₦1,550,000"],
    "Annual depreciation is (₦2,000,000 − ₦200,000) ÷ 4 = ₦450,000. After two years, accumulated depreciation is ₦900,000, so the carrying amount is ₦2,000,000 − ₦900,000 = ₦1,100,000.",
  ),
]);
