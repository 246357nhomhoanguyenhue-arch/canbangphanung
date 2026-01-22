
export interface OxidationState {
  side: 'reactant' | 'product';
  substanceIndex: number;    // Chỉ số của chất trong vế (0, 1, 2...)
  substance: string;         // Tên chất (VD: NH4NO3)
  element: string;           // Tên nguyên tố (VD: N)
  elementOccurrence: number; // Lần xuất hiện thứ mấy của nguyên tố này trong chất (0, 1, 2...)
  value: string;             // Số oxi hóa đúng (VD: -3 hoặc +5)
}

export interface ReactionData {
  original: string;
  reducingAgent: string;
  oxidizingAgent: string;
  step1Description: string;
  oxidationStates: OxidationState[];
  oxidationHalf: string;
  reductionHalf: string;
  step2Details: string;
  multiplierOx: number;
  multiplierRed: number;
  balancedEquation: string;
  step4Explanation: string;
}

export enum StepId {
  INPUT = 0,
  STEP1 = 1,
  STEP2 = 2,
  STEP3 = 3,
  STEP4 = 4
}
