import { P, M, S, W } from "./_kit.mjs";

export default P("commerce", [
  M(
    "com-business-docs",
    "A trader sells goods listed at ₦120,000 on credit, allows a 5% trade discount and a 2% cash discount for payment within 10 days. The buyer pays within 7 days. Work through the invoice: the amount the buyer pays is",
    [
      S(
        "Deduct the trade discount",
        "math",
        "Trade discount = 5% × ₦120,000 = ₦6,000; net invoice price = ₦120,000 − ₦6,000 = ₦114,000.",
        "Trade discount is deducted on the invoice before totalling.",
        [
          W(
            "Add the trade discount",
            "Invoice price = ₦120,000 + ₦6,000 = ₦126,000.",
            "Trade discount reduces the list price; it is never added.",
          ),
          W(
            "Apply the prompt-payment rate first",
            "Cash discount = 2% × ₦120,000 = ₦2,400, deducted before the trade discount.",
            "Trade discount is deducted first from list price; cash discount is calculated on the net invoice price after trade discount.",
          ),
        ],
      ),
      S(
        "Calculate the cash discount",
        "math",
        "Cash discount = 2% × ₦114,000 = ₦2,280.",
        "Cash discount is offered for prompt payment; the buyer qualifies by paying within 10 days.",
        [
          W(
            "Use the list price",
            "Cash discount = 2% × ₦120,000 = ₦2,400.",
            "The 5% trade discount is already off the invoice, so cash discount is 2% of ₦114,000, not ₦120,000.",
          ),
          W(
            "Use the 5% rate",
            "Cash discount = 5% × ₦114,000 = ₦5,700.",
            "The prompt-payment rate is 2%; 5% was the trade discount already deducted.",
          ),
        ],
      ),
      S(
        "Subtract the cash discount",
        "math",
        "Amount paid = ₦114,000 − ₦2,280 = ₦111,720.",
        "Cash discount is deducted only when payment is made within the stated period.",
        [
          W(
            "Add the cash discount",
            "Amount paid = ₦114,000 + ₦2,280 = ₦116,280.",
            "A discount reduces the amount due; it is subtracted, not added.",
          ),
          W(
            "Keep the trade discount in the total",
            "Amount paid = ₦120,000 − ₦2,280 = ₦117,720.",
            "The ₦6,000 trade discount must also be deducted; ₦120,000 is the list price before both discounts.",
          ),
        ],
      ),
    ],
    "₦111,720",
    ["₦117,720", "₦114,000", "₦116,280"],
    "Trade discount of 5% on ₦120,000 is ₦6,000, leaving a net invoice price of ₦114,000. Paying within 10 days earns a 2% cash discount of ₦2,280 on that net price, so the buyer pays ₦114,000 − ₦2,280 = ₦111,720.",
  ),
]);
