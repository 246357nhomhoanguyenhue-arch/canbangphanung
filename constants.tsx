
import { ReactionData } from './types';

export const SAMPLE_REACTION: ReactionData = {
  original: "NH4NO3 → N2O + 2H2O",
  reducingAgent: "NH4NO3 (N-3)",
  oxidizingAgent: "NH4NO3 (N+5)",
  step1Description: "Trong NH4NO3, N đầu tiên (trong nhóm NH4+) có số OXH -3, N thứ hai (trong nhóm NO3-) có số OXH +5. Cả hai cùng chuyển về N+1 trong N2O.",
  oxidationStates: [
    { side: 'reactant', substanceIndex: 0, substance: "NH4NO3", element: "N", elementOccurrence: 0, value: "-3" },
    { side: 'reactant', substanceIndex: 0, substance: "NH4NO3", element: "N", elementOccurrence: 1, value: "+5" },
    { side: 'product', substanceIndex: 0, substance: "N2O", element: "N", elementOccurrence: 0, value: "+1" }
  ],
  oxidationHalf: "N(-3) → N(+1) + 4e",
  reductionHalf: "N(+5) + 4e → N(+1)",
  step2Details: "Một nguyên tử N-3 nhường 4e, một nguyên tử N+5 nhận 4e.",
  multiplierOx: 1,
  multiplierRed: 1,
  balancedEquation: "NH4NO3 → N2O + 2H2O",
  step4Explanation: "Tỷ lệ N-3 : N+5 là 1:1, vừa đủ để tạo ra 1 phân tử N2O."
};
