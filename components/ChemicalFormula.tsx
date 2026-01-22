
import React from 'react';

interface ChemicalFormulaProps {
  formula: string;
  className?: string;
}

const ChemicalFormula: React.FC<ChemicalFormulaProps> = ({ formula, className = "" }) => {
  // Simple regex to find numbers that should be subscripts
  // Avoids subscripts for oxidation states like +5 or -3 by looking for numbers after letters
  const parts = formula.split(/(\d+)/g);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        const isNumber = /^\d+$/.test(part);
        // If it's a number and the previous part was a letter (not a plus/minus sign)
        const isSubscript = isNumber && index > 0 && /[a-zA-Z)]/.test(parts[index - 1]);

        return isSubscript ? (
          <sub key={index} className="text-[0.7em] bottom-[-0.2em] relative">{part}</sub>
        ) : (
          <span key={index}>{part}</span>
        );
      })}
    </span>
  );
};

export default ChemicalFormula;
