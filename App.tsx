
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { StepId, ReactionData, OxidationState } from './types';
import ChemicalFormula from './components/ChemicalFormula';

const App: React.FC = () => {
  const [isStarted, setIsStarted] = useState(false);
  const [inputReaction, setInputReaction] = useState("Al + HNO3 -> Al(NO3)3 + NH4NO3 + H2O");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reactionData, setReactionData] = useState<ReactionData | null>(null);
  
  // Interactive States - Step 1
  const [studentOxStates, setStudentOxStates] = useState<{ [key: string]: string }>({});
  const [selectedReducing, setSelectedReducing] = useState<string>('');
  const [selectedOxidizing, setSelectedOxidizing] = useState<string>('');
  const [showStep1Result, setShowStep1Result] = useState(false);

  // Step 2-4 States
  const [inputOxProcess, setInputOxProcess] = useState('');
  const [inputRedProcess, setInputRedProcess] = useState('');
  const [showStep2Result, setShowStep2Result] = useState(false);
  const [inputOxMult, setInputOxMult] = useState<string>('');
  const [inputRedMult, setInputRedMult] = useState<string>('');
  const [showStep3Result, setShowStep3Result] = useState(false);
  const [studentCoefficients, setStudentCoefficients] = useState<{ [key: string]: string }>({});
  const [showStep4Result, setShowStep4Result] = useState(false);

  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);
  const step4Ref = useRef<HTMLDivElement>(null);

  const analyzeReaction = async () => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Phân tích phản ứng oxi hóa - khử: ${inputReaction}.
        
        YÊU CẦU ĐẶC BIỆT CHO BƯỚC 1 (Xác định số oxi hóa):
        1. Phải liệt kê TẤT CẢ các nguyên tử của các nguyên tố có sự thay đổi số oxi hóa hoặc đóng vai trò quan trọng.
        2. Nếu một nguyên tố xuất hiện NHIỀU LẦN trong cùng một công thức (ví dụ N trong NH4NO3), phải trả về 2 mục riêng biệt với elementOccurrence là 0 (cho N đầu tiên) và 1 (cho N thứ hai).
        3. Cấu trúc oxidationStates:
           - side: 'reactant' hoặc 'product'
           - substanceIndex: vị trí của chất trong vế (0, 1, 2...)
           - element: Ký hiệu nguyên tố (VD: 'N', 'Al')
           - elementOccurrence: Thứ tự xuất hiện của ký hiệu đó trong chuỗi công thức (bắt đầu từ 0)
           - value: Giá trị số oxi hóa đúng (VD: '+5', '-3', '0')
        4. Các bước tiếp theo (quá trình, hệ số, phương trình cân bằng) trình bày bằng tiếng Việt chính xác.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reducingAgent: { type: Type.STRING },
              oxidizingAgent: { type: Type.STRING },
              step1Description: { type: Type.STRING },
              oxidationStates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    side: { type: Type.STRING, enum: ['reactant', 'product'] },
                    substanceIndex: { type: Type.INTEGER },
                    substance: { type: Type.STRING },
                    element: { type: Type.STRING },
                    elementOccurrence: { type: Type.INTEGER },
                    value: { type: Type.STRING }
                  },
                  required: ["side", "substanceIndex", "substance", "element", "elementOccurrence", "value"]
                }
              },
              oxidationHalf: { type: Type.STRING },
              reductionHalf: { type: Type.STRING },
              step2Details: { type: Type.STRING },
              multiplierOx: { type: Type.NUMBER },
              multiplierRed: { type: Type.NUMBER },
              balancedEquation: { type: Type.STRING },
              step4Explanation: { type: Type.STRING }
            },
            required: ["reducingAgent", "oxidizingAgent", "step1Description", "oxidationStates", "oxidationHalf", "reductionHalf", "step2Details", "multiplierOx", "multiplierRed", "balancedEquation", "step4Explanation"]
          }
        }
      });

      const data = JSON.parse(response.text) as ReactionData;
      data.original = inputReaction;
      setReactionData(data);
      setStudentOxStates({});
      setStudentCoefficients({});
      setIsStarted(true);
    } catch (error) {
      console.error("API Error:", error);
      alert("Lỗi phân tích hóa học. Hãy kiểm tra lại định dạng phương trình!");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleStart = () => {
    if (!inputReaction.trim()) return;
    analyzeReaction();
    resetProgress();
  };

  const resetProgress = () => {
    setSelectedReducing(''); setSelectedOxidizing(''); setShowStep1Result(false);
    setInputOxProcess(''); setInputRedProcess(''); setShowStep2Result(false);
    setInputOxMult(''); setInputRedMult(''); setShowStep3Result(false);
    setStudentCoefficients({}); setShowStep4Result(false); setStudentOxStates({});
  };

  const normalizeOx = (s: string) => {
    let n = (s || '').trim();
    if (n === '0') return '0';
    if (!n.startsWith('+') && !n.startsWith('-') && n !== '') return '+' + n;
    return n;
  };

  const isStep1Correct = useMemo(() => {
    if (!reactionData) return false;
    const oxStatesOk = reactionData.oxidationStates.every(os => {
      const key = `${os.side}-${os.substanceIndex}-${os.element}-${os.elementOccurrence}`;
      return normalizeOx(studentOxStates[key]) === normalizeOx(os.value);
    });
    return oxStatesOk && 
           inputReaction.toLowerCase().includes(selectedReducing.toLowerCase().trim()) && 
           inputReaction.toLowerCase().includes(selectedOxidizing.toLowerCase().trim());
  }, [reactionData, studentOxStates, selectedReducing, selectedOxidizing, inputReaction]);

  const isStep2Correct = reactionData && (inputOxProcess.length > 3 && inputRedProcess.length > 3);
  const isStep3Correct = reactionData && parseInt(inputOxMult) === reactionData.multiplierOx && parseInt(inputRedMult) === reactionData.multiplierRed;

  const parsedBalanced = useMemo(() => {
    if (!reactionData) return null;
    const [leftSide, rightSide] = reactionData.balancedEquation.split(/->|→|→/);
    const parsePart = (text: string, side: 'reactant' | 'product') => {
      return text.split('+').map(part => {
        const match = part.trim().match(/^(\d+)?(.*)$/);
        return {
          side,
          expectedCoefficient: match?.[1] || "1",
          substance: match?.[2].trim() || ""
        };
      });
    };
    return { reactants: parsePart(leftSide, 'reactant'), products: parsePart(rightSide, 'product') };
  }, [reactionData]);

  const isStep4Correct = useMemo(() => {
    if (!parsedBalanced) return false;
    const checkSide = (parts: any[], sidePrefix: string) => {
      return parts.every((p, i) => {
        const userInput = studentCoefficients[`${sidePrefix}-${i}`] || "";
        const normalizedUser = (userInput.trim() === "" || userInput.trim() === "1") ? "1" : userInput.trim();
        const normalizedExpected = (p.expectedCoefficient === "" || p.expectedCoefficient === "1") ? "1" : p.expectedCoefficient;
        return normalizedUser === normalizedExpected;
      });
    };
    return checkSide(parsedBalanced.reactants, 'reactant') && checkSide(parsedBalanced.products, 'product');
  }, [parsedBalanced, studentCoefficients]);

  useEffect(() => { if (showStep1Result && isStep1Correct) step2Ref.current?.scrollIntoView({ behavior: 'smooth' }); }, [showStep1Result, isStep1Correct]);
  useEffect(() => { if (showStep2Result && isStep2Correct) step3Ref.current?.scrollIntoView({ behavior: 'smooth' }); }, [showStep2Result, isStep2Correct]);
  useEffect(() => { if (showStep3Result && isStep3Correct) step4Ref.current?.scrollIntoView({ behavior: 'smooth' }); }, [showStep3Result, isStep3Correct]);

  const renderFormulaWithInputs = (formula: string, side: 'reactant' | 'product', substanceIndex: number) => {
    const parts = formula.split(/([A-Z][a-z]?|\d+|\(|\))/g).filter(Boolean);
    const elementCounter: { [key: string]: number } = {};

    return (
      <div className="flex items-end font-mono font-bold text-lg md:text-xl">
        {parts.map((part, pIdx) => {
          const isElement = /^[A-Z][a-z]?$/.test(part);
          let currentOccurrence = -1;
          
          if (isElement) {
            currentOccurrence = elementCounter[part] || 0;
            elementCounter[part] = currentOccurrence + 1;
          }

          const matchingOS = isElement ? reactionData?.oxidationStates.find(os => 
            os.side === side && 
            os.substanceIndex === substanceIndex && 
            os.element === part &&
            os.elementOccurrence === currentOccurrence
          ) : null;

          if (matchingOS) {
            const stateKey = `${side}-${substanceIndex}-${part}-${currentOccurrence}`;
            return (
              <div key={pIdx} className="relative flex flex-col items-center">
                <input 
                  type="text"
                  value={studentOxStates[stateKey] || ''}
                  onChange={(e) => {
                    setStudentOxStates(prev => ({ ...prev, [stateKey]: e.target.value }));
                    setShowStep1Result(false);
                  }}
                  placeholder="?"
                  className="absolute -top-12 w-10 h-9 text-xs text-center border-2 border-sky-300 rounded-lg bg-white focus:border-sky-600 focus:ring-4 focus:ring-sky-100 outline-none shadow-md transition-all z-20 font-bold"
                />
                <span className="text-indigo-800 px-0.5 z-10">{part}</span>
              </div>
            );
          }

          if (/^\d+$/.test(part) && pIdx > 0 && /[a-zA-Z)]/.test(parts[pIdx-1])) {
            return <sub key={pIdx} className="text-[0.65em] bottom-[-0.2em] relative text-slate-500">{part}</sub>;
          }
          
          return <span key={pIdx} className="text-slate-700">{part}</span>;
        })}
      </div>
    );
  };

  const renderEquationSection = () => {
    if (!reactionData) return null;
    const [left, right] = inputReaction.split(/[→→=]|->/);
    const leftParts = left.split('+').map(s => s.trim());
    const rightParts = right.split('+').map(s => s.trim());

    return (
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-20 py-16 bg-white rounded-[2rem] border border-slate-200 shadow-sm px-8">
        {leftParts.map((f, i) => (
          <React.Fragment key={`l-${i}`}>
            {renderFormulaWithInputs(f, 'reactant', i)}
            {i < leftParts.length - 1 && <span className="text-slate-300 text-2xl font-light mx-2">+</span>}
          </React.Fragment>
        ))}
        <span className="text-4xl text-blue-600 font-black px-6">→</span>
        {rightParts.map((f, i) => (
          <React.Fragment key={`r-${i}`}>
            {renderFormulaWithInputs(f, 'product', i)}
            {i < rightParts.length - 1 && <span className="text-slate-300 text-2xl font-light mx-2">+</span>}
          </React.Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-10 px-4">
      <div className="max-w-5xl w-full text-center mb-10">
        <h1 className="text-4xl font-black text-indigo-700 flex items-center justify-center gap-3">
          <i className="fas fa-flask-vial"></i> RedoxMaster
        </h1>
        <p className="mt-2 text-slate-500 text-lg font-medium tracking-tight">Cân bằng hóa học bằng trí tuệ nhân tạo</p>
      </div>

      <div className="max-w-5xl w-full space-y-6">
        {isAnalyzing && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[100] flex flex-col items-center justify-center animate-fadeIn">
            <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl flex flex-col items-center max-w-sm w-full">
                <div className="w-14 h-14 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
                <p className="text-xl font-bold text-slate-800 text-center">AI đang lập bản đồ nguyên tử...</p>
                <p className="text-slate-400 text-sm mt-2 text-center">Vui lòng đợi trong giây lát</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-[2rem] shadow-xl p-8 border border-slate-100">
          <h2 className="text-xl font-bold text-slate-800 mb-5 flex items-center gap-2">
            <i className="fas fa-keyboard text-indigo-500"></i> Nhập phản ứng hóa học
          </h2>
          <div className="flex flex-col md:flex-row gap-4">
            <input 
              type="text" value={inputReaction} onChange={(e) => setInputReaction(e.target.value)}
              className="flex-1 px-6 py-4 text-xl border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50/50 outline-none transition-all font-mono shadow-inner"
              placeholder="Ví dụ: Fe + HNO3 -> Fe(NO3)3 + NO + H2O"
            />
            <button onClick={handleStart} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-10 rounded-2xl shadow-lg hover:shadow-indigo-200 transition-all flex items-center justify-center gap-3 active:scale-95">
              {isStarted ? 'Làm mới' : 'Bắt đầu'} <i className="fas fa-play"></i>
            </button>
          </div>
        </div>

        {isStarted && reactionData && (
          <div className="space-y-10 animate-fadeIn pb-24">
            {/* STEP 1 */}
            <div className="bg-white rounded-[2rem] shadow-lg border border-slate-100 overflow-hidden">
              <div className="bg-sky-50 px-8 py-5 border-b border-sky-100 flex items-center gap-4">
                <span className="w-10 h-10 rounded-full bg-sky-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">1</span>
                <h3 className="font-bold text-sky-900 text-lg uppercase tracking-wider">Xác định Số Oxi hóa</h3>
              </div>
              <div className="p-10 space-y-12">
                <div className="space-y-6">
                  <p className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2 tracking-wide">
                    <i className="fas fa-pencil-alt text-sky-400"></i> Điền số oxi hóa vào ô trống trên đầu từng nguyên tử:
                  </p>
                  {renderEquationSection()}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-10 border-t border-slate-50">
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Chất khử:</p>
                    <input 
                      type="text" value={selectedReducing} onChange={(e) => {setSelectedReducing(e.target.value); setShowStep1Result(false)}}
                      placeholder="VD: Al" className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold text-lg focus:bg-white focus:border-sky-400 focus:ring-4 focus:ring-sky-50 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Chất oxi hóa:</p>
                    <input 
                      type="text" value={selectedOxidizing} onChange={(e) => {setSelectedOxidizing(e.target.value); setShowStep1Result(false)}}
                      placeholder="VD: HNO3" className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold text-lg focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <button onClick={() => setShowStep1Result(true)} className="px-14 py-4 bg-indigo-800 hover:bg-indigo-900 text-white rounded-2xl font-bold shadow-xl transition-all active:scale-95">Kiểm tra Bước 1</button>
                  {showStep1Result && (
                    <div className={`mt-10 w-full p-8 rounded-3xl border-2 animate-fadeIn ${isStep1Correct ? 'bg-indigo-50 border-indigo-100 text-indigo-800' : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
                      <div className="flex items-center gap-3 font-black text-lg mb-3">
                        <i className={`fas ${isStep1Correct ? 'fa-check-circle' : 'fa-circle-exclamation'}`}></i>
                        {isStep1Correct ? 'Tuyệt vời! Bạn đã xác định đúng.' : 'Có lỗi nhỏ ở các vị trí số oxi hóa!'}
                      </div>
                      {!isStep1Correct && <div className="text-sm opacity-90 leading-relaxed p-5 bg-white/70 rounded-2xl border border-rose-100 shadow-sm">{reactionData.step1Description}</div>}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 2 */}
            <div ref={step2Ref} className={`bg-white rounded-[2rem] shadow-lg border border-slate-100 overflow-hidden transition-all duration-700 ${!isStep1Correct ? 'opacity-40 grayscale pointer-events-none scale-[0.98]' : ''}`}>
              <div className="bg-blue-50 px-8 py-5 border-b border-blue-100 flex items-center gap-4">
                <span className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">2</span>
                <h3 className="font-bold text-blue-900 text-lg uppercase tracking-wider">Viết Quá trình Oxi hóa - Khử</h3>
              </div>
              <div className="p-10 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Quá trình Oxi hóa:</p>
                    <input type="text" value={inputOxProcess} onChange={(e) => {setInputOxProcess(e.target.value); setShowStep2Result(false)}} placeholder="VD: Al(0) -> Al(+3) + 3e" className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-mono text-lg focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-inner" />
                  </div>
                  <div className="space-y-4">
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Quá trình Khử:</p>
                    <input type="text" value={inputRedProcess} onChange={(e) => {setInputRedProcess(e.target.value); setShowStep2Result(false)}} placeholder="VD: N(+5) + 8e -> N(-3)" className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-mono text-lg focus:bg-white focus:border-indigo-400 outline-none transition-all shadow-inner" />
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <button onClick={() => setShowStep2Result(true)} className="px-14 py-4 bg-indigo-800 text-white rounded-2xl font-bold shadow-xl transition-all">Kiểm tra Bước 2</button>
                  {showStep2Result && (
                    <div className={`mt-8 w-full p-8 rounded-3xl border-2 ${isStep2Correct ? 'bg-indigo-50 border-indigo-100 text-indigo-800' : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
                      <p className="font-black mb-4 flex items-center gap-2">
                        <i className={`fas ${isStep2Correct ? 'fa-check' : 'fa-info-circle'}`}></i>
                        {isStep2Correct ? 'Chính xác!' : 'Đáp án tham khảo:'}
                      </p>
                      <div className="grid grid-cols-1 gap-4 text-sm font-mono p-5 bg-white/70 rounded-2xl border border-indigo-100">
                        <div className="flex justify-between items-center"><span className="font-bold text-indigo-600">Oxi hóa:</span> <span>{reactionData.oxidationHalf}</span></div>
                        <div className="flex justify-between items-center"><span className="font-bold text-indigo-600">Khử:</span> <span>{reactionData.reductionHalf}</span></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 3 */}
            <div ref={step3Ref} className={`bg-white rounded-[2rem] shadow-lg border border-slate-100 overflow-hidden transition-all duration-700 ${!showStep2Result || !isStep2Correct ? 'opacity-40 grayscale pointer-events-none scale-[0.98]' : ''}`}>
              <div className="bg-indigo-50 px-8 py-5 border-b border-indigo-100 flex items-center gap-4">
                <span className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm">3</span>
                <h3 className="font-bold text-indigo-900 text-lg uppercase tracking-wider">Hệ số Nhân thăng bằng</h3>
              </div>
              <div className="p-10 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-2xl mx-auto">
                  <div className="text-center space-y-5 bg-slate-50/50 p-8 rounded-3xl border border-slate-100">
                    <p className="text-[12px] font-black text-slate-500 uppercase leading-relaxed tracking-wider">Hệ số nhân cho<br/>quá trình oxi hóa:</p>
                    <input type="number" value={inputOxMult} onChange={(e) => {setInputOxMult(e.target.value); setShowStep3Result(false)}} className="w-full p-5 border-2 border-white rounded-2xl text-4xl font-black text-center focus:border-indigo-500 outline-none shadow-md transition-all" />
                  </div>
                  <div className="text-center space-y-5 bg-slate-50/50 p-8 rounded-3xl border border-slate-100">
                    <p className="text-[12px] font-black text-slate-500 uppercase leading-relaxed tracking-wider">Hệ số nhân cho<br/>quá trình khử:</p>
                    <input type="number" value={inputRedMult} onChange={(e) => {setInputRedMult(e.target.value); setShowStep3Result(false)}} className="w-full p-5 border-2 border-white rounded-2xl text-4xl font-black text-center focus:border-indigo-500 outline-none shadow-md transition-all" />
                  </div>
                </div>
                <div className="flex flex-col items-center">
                  <button onClick={() => setShowStep3Result(true)} className="px-14 py-4 bg-indigo-800 text-white rounded-2xl font-bold shadow-xl transition-all">Kiểm tra Bước 3</button>
                  {showStep3Result && (
                    <div className={`mt-8 w-full p-5 rounded-2xl text-center font-black text-lg ${isStep3Correct ? 'text-indigo-700 bg-indigo-50 border border-indigo-100' : 'text-rose-700 bg-rose-50 border border-rose-100'}`}>
                      {isStep3Correct ? `Chính xác! Tỷ lệ e trao đổi là ${reactionData.multiplierOx} : ${reactionData.multiplierRed}` : `Chưa đúng! Đáp án là ${reactionData.multiplierOx} và ${reactionData.multiplierRed}`}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* STEP 4 */}
            <div ref={step4Ref} className={`bg-white rounded-[2rem] shadow-lg border border-slate-100 overflow-hidden transition-all duration-700 ${!showStep3Result || !isStep3Correct ? 'opacity-40 grayscale pointer-events-none scale-[0.98]' : ''}`}>
              <div className="bg-slate-900 px-8 py-5 border-b border-slate-800 flex items-center gap-4">
                <span className="w-10 h-10 rounded-full bg-white text-slate-900 flex items-center justify-center font-bold text-lg shadow-sm">4</span>
                <h3 className="font-bold text-white text-lg uppercase tracking-wider">Cân bằng Phương trình</h3>
              </div>
              <div className="p-10 space-y-12">
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-10 py-14 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200 px-10 shadow-inner">
                  {parsedBalanced && (
                    <>
                      {parsedBalanced.reactants.map((item, idx) => (
                        <React.Fragment key={`r-${idx}`}>
                          <div className="flex items-center gap-3">
                            <input 
                              type="text"
                              value={studentCoefficients[`reactant-${idx}`] || ""}
                              placeholder="1"
                              onChange={(e) => {
                                setStudentCoefficients(prev => ({ ...prev, [`reactant-${idx}`]: e.target.value }));
                                setShowStep4Result(false);
                              }}
                              className="w-14 h-14 text-center border-2 border-sky-200 rounded-2xl font-black text-indigo-700 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none shadow-sm transition-all text-xl"
                            />
                            <ChemicalFormula formula={item.substance} className="text-2xl font-black text-slate-800" />
                          </div>
                          {idx < parsedBalanced.reactants.length - 1 && <span className="text-2xl text-slate-300 font-light">+</span>}
                        </React.Fragment>
                      ))}
                      
                      <span className="text-4xl text-indigo-600 font-black px-6">→</span>

                      {parsedBalanced.products.map((item, idx) => (
                        <React.Fragment key={`p-${idx}`}>
                          <div className="flex items-center gap-3">
                            <input 
                              type="text"
                              value={studentCoefficients[`product-${idx}`] || ""}
                              placeholder="1"
                              onChange={(e) => {
                                setStudentCoefficients(prev => ({ ...prev, [`product-${idx}`]: e.target.value }));
                                setShowStep4Result(false);
                              }}
                              className="w-14 h-14 text-center border-2 border-sky-200 rounded-2xl font-black text-indigo-700 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 outline-none shadow-sm transition-all text-xl"
                            />
                            <ChemicalFormula formula={item.substance} className="text-2xl font-black text-slate-800" />
                          </div>
                          {idx < parsedBalanced.products.length - 1 && <span className="text-2xl text-slate-300 font-light">+</span>}
                        </React.Fragment>
                      ))}
                    </>
                  )}
                </div>

                <div className="flex flex-col items-center">
                  <p className="text-sm text-slate-400 mb-8 font-medium italic">* Mẹo: Hệ số là 1 có thể bỏ trống hoặc điền 1.</p>
                  <button onClick={() => setShowStep4Result(true)} className="px-20 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black text-xl shadow-2xl hover:shadow-indigo-200 active:scale-95 transition-all">HOÀN THÀNH BÀI HỌC</button>
                  
                  {showStep4Result && (
                    <div className={`mt-14 p-10 rounded-[3rem] border-4 w-full animate-fadeIn shadow-2xl ${isStep4Correct ? 'bg-indigo-50 border-indigo-200' : 'bg-rose-50 border-rose-100'}`}>
                      <div className="flex flex-col items-center text-center">
                        <i className={`fas ${isStep4Correct ? 'fa-medal text-indigo-500' : 'fa-triangle-exclamation text-rose-500'} text-6xl mb-6`}></i>
                        <h4 className="text-3xl font-black text-slate-800 mb-4">{isStep4Correct ? 'XUẤT SẮC! BẠN ĐÃ CÂN BẰNG ĐÚNG.' : 'CÓ CHÚT NHẦM LẪN RỒI!'}</h4>
                        
                        {isStep4Correct ? (
                          <p className="text-indigo-700 font-bold text-lg">Bạn đã nắm vững kỹ thuật cân bằng oxi hóa - khử cho phương trình này.</p>
                        ) : (
                          <div className="space-y-6 w-full">
                            <p className="text-slate-600 font-medium italic">{reactionData.step4Explanation}</p>
                            <div className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm inline-block font-mono font-black text-2xl text-indigo-900 leading-relaxed">
                              <span className="text-sm uppercase text-slate-400 block mb-2 tracking-widest">Đáp án chuẩn:</span>
                              <ChemicalFormula formula={reactionData.balancedEquation} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="mt-20 text-slate-400 text-sm text-center pb-12 font-medium">
        <p className="flex items-center justify-center gap-2">
          <i className="fas fa-microchip text-indigo-400"></i>
          RedoxMaster Powered by Gemini AI & Chemical Logic
        </p>
      </footer>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
    </div>
  );
};

export default App;
