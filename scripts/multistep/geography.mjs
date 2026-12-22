import { P, M, S, W } from "./_kit.mjs";

export default P("geography", [
  M(
    "geo-mapwork",
    "On a map with scale 1:50,000, the distance between two towns is 8 cm. Work through the scale: the actual distance between the towns is",
    [
      S(
        "Interpret the representative fraction",
        "text",
        "Scale 1:50,000 means 1 cm on the map represents 50,000 cm on the ground.",
        "A representative fraction is unitless: both numbers are in the same unit.",
        [
          W(
            "Read it as centimetres to kilometres",
            "1 cm on the map represents 50,000 km on the ground.",
            "A representative fraction uses the same unit for both sides: 1 cm represents 50,000 cm, not 50,000 km.",
          ),
          W(
            "Read it as kilometres to centimetres",
            "1 km on the map represents 50,000 cm on the ground.",
            "Both sides of the ratio share the same unit; reading the first side as kilometres reverses the relationship.",
          ),
        ],
      ),
      S(
        "Multiply map distance by the scale",
        "math",
        "Ground distance = 8 cm × 50,000 = 400,000 cm.",
        "Ground distance is larger than map distance, so multiply.",
        [
          W(
            "Divide by the scale",
            "Ground distance = 8 ÷ 50,000 = 0.00016 cm.",
            "The map is a reduced representation; ground distance is larger than map distance, so multiply by the scale factor.",
          ),
          W(
            "Add the scale",
            "Ground distance = 8 + 50,000 = 50,008 cm.",
            "Each centimetre on the map stands for 50,000 cm on the ground, so the map distance is multiplied, not added.",
          ),
        ],
      ),
      S(
        "Convert centimetres to kilometres",
        "math",
        "400,000 cm ÷ 100,000 = 4 km.",
        "1 km = 100,000 cm.",
        [
          W(
            "Divide by 1,000",
            "400,000 ÷ 1,000 = 400 km.",
            "1 km equals 100,000 cm, not 1,000 cm, so divide by 100,000 to reach kilometres.",
          ),
          W(
            "Multiply by 100,000",
            "400,000 cm × 100,000 = 40,000,000,000 km.",
            "Converting a smaller unit (cm) to a larger unit (km) requires division, not multiplication.",
          ),
        ],
      ),
    ],
    "4 km",
    ["40 km", "0.4 km", "400 km"],
    "The scale 1:50,000 means 1 cm represents 50,000 cm. An 8 cm map distance is 8 × 50,000 = 400,000 cm on the ground. Since 1 km = 100,000 cm, this is 400,000 ÷ 100,000 = 4 km.",
  ),
]);
