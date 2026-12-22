import { P, M, S, W } from "./_kit.mjs";

export default P("agric", [
  M(
    "agr-economics",
    "A farmer grows maize on 2 hectares. Expected yield is 3.5 tonnes per hectare, selling price is ₦400,000 per tonne, and total variable costs are ₦1,500,000. Work through the farm budget: the gross margin is",
    [
      S(
        "Find total output",
        "math",
        "Total output = 2 ha × 3.5 t/ha = 7 tonnes.",
        "Multiply the per-hectare yield by the number of hectares.",
        [
          W(
            "Treat 3.5 t as total output",
            "Total output = 3.5 tonnes.",
            "3.5 tonnes is the yield per hectare; the field has 2 hectares, so multiply by 2.",
          ),
          W(
            "Divide area by yield",
            "Total output = 2 ÷ 3.5 = 0.57 tonnes.",
            "To find a total from a per-hectare yield, multiply the yield by the number of hectares, not divide.",
          ),
        ],
      ),
      S(
        "Value the output",
        "math",
        "Gross income = 7 t × ₦400,000/t = ₦2,800,000.",
        "Gross income is total physical output valued at the selling price.",
        [
          W(
            "Multiply the per-hectare yield by price",
            "Gross income = 3.5 × ₦400,000 = ₦1,400,000.",
            "This uses only one hectare's output; the farm has 2 hectares, giving 7 tonnes.",
          ),
          W(
            "Add price to output",
            "Gross income = 7 + ₦400,000 = ₦400,007.",
            "Revenue is quantity multiplied by price, not added to it.",
          ),
        ],
      ),
      S(
        "Deduct variable costs",
        "math",
        "Gross margin = gross income − total variable costs = ₦2,800,000 − ₦1,500,000 = ₦1,300,000.",
        "Gross margin measures the return to fixed factors before fixed costs are deducted.",
        [
          W(
            "Add variable costs to income",
            "Gross margin = ₦2,800,000 + ₦1,500,000 = ₦4,300,000.",
            "Variable costs are incurred in production, so they are deducted from gross income.",
          ),
          W(
            "Divide the margin by area",
            "Gross margin = (₦2,800,000 − ₦1,500,000) ÷ 2 = ₦650,000.",
            "The question asks for the whole-farm gross margin; ₦650,000 would be the gross margin per hectare, not the total.",
          ),
        ],
      ),
    ],
    "₦1,300,000",
    ["₦4,300,000", "₦650,000", "₦1,400,000"],
    "Total output is 2 ha × 3.5 t/ha = 7 tonnes, so gross income is 7 × ₦400,000 = ₦2,800,000. Gross margin = gross income − total variable costs = ₦2,800,000 − ₦1,500,000 = ₦1,300,000.",
  ),
]);
