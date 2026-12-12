-- REQ-017 audit: authored domain moves for the 2025 arithmetic-progression
-- construction (sum of the first 15 terms of 7, 10, 13, ...).
--
-- The live archive stores step moves in questions.steps (jsonb). This update
-- is additive: it keeps the correct working and adds two concrete wrong
-- transitions per step, each with the reason it fails. Re-running it is safe.

update public.questions
set steps = $json$[
  {
    "title": "Identify a and d",
    "kind": "text",
    "content": "The progression 7, 10, 13, ... has first term a = 7 and common difference d = 3.",
    "note": "The list increases by 3 each time.",
    "wrong": [
      {
        "title": "Read the gap as the first term",
        "content": "a = 3 and d = 7",
        "why": "The sequence starts at 7 and rises by 3; 3 is the common difference, not the first term."
      },
      {
        "title": "Use the number of terms as d",
        "content": "a = 7 and d = 15",
        "why": "d is the gap between consecutive terms, 10 − 7 = 3, not the count of terms."
      }
    ]
  },
  {
    "title": "Apply the sum formula",
    "kind": "math",
    "content": "S₁₅ = 15/2 [2a + 14d] = 15/2 × (14 + 42) = 15/2 × 56",
    "note": "Use Sₙ = n/2 [2a + (n − 1)d].",
    "wrong": [
      {
        "title": "Use n instead of n − 1",
        "content": "S₁₅ = 15/2 [2(7) + 15(3)] = 15/2 × 59",
        "why": "Fifteen terms contain fourteen gaps, so the bracket must use 14d, not 15d."
      },
      {
        "title": "Halve only the first term",
        "content": "S₁₅ = 15/2 [7 + 14(3)] = 15/2 × 49",
        "why": "The bracket is 2a + (n − 1)d; halving only a changes the sum the formula describes."
      }
    ]
  },
  {
    "title": "Compute",
    "kind": "math",
    "content": "S₁₅ = 15 × 28 = 420",
    "note": "56/2 = 28 reduces the arithmetic.",
    "wrong": [
      {
        "title": "Forget the half in n/2",
        "content": "S₁₅ = 15 × 56 = 840",
        "why": "Multiplying by 15 instead of 15/2 counts every term twice."
      },
      {
        "title": "Stop at the average term",
        "content": "S₁₅ = 56/2 = 28",
        "why": "28 is the average term, not the total; the sum still needs multiplying by 15."
      }
    ]
  }
]$json$::jsonb
where subject_slug = 'mathematics'
  and year = 2025
  and qnum = 18
  and stem = 'Find the sum of the first 15 terms of the arithmetic progression 7, 10, 13, ...';
