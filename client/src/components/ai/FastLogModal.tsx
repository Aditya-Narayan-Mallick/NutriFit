import React, { useState } from 'react';
import { Sparkles, X, Check, Camera, Type, Image as ImageIcon } from 'lucide-react';
import { aiService, ParsedMealItem } from '../../services/aiService';
import { nutritionService } from '../../services/nutritionService';

interface FastLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealId: string;
  mealName: string;
  selectedDate: string;
  onSuccess: () => void;
}

export const FastLogModal: React.FC<FastLogModalProps> = ({
  isOpen,
  onClose,
  mealId,
  mealName,
  selectedDate,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'vision'>('text');
  const [inputText, setInputText] = useState('3 whole eggs, 80g rolled oats with almond milk, and 1 scoop whey protein');
  const [parsing, setParsing] = useState(false);
  const [parsedResults, setParsedResults] = useState<ParsedMealItem[] | null>(null);
  const [summary, setSummary] = useState<{ totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number } | null>(null);
  const [logging, setLogging] = useState(false);
  const [simulatedPhotoName, setSimulatedPhotoName] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleParseText = async () => {
    if (!inputText.trim()) return;
    setParsing(true);
    try {
      const res = await aiService.parseMeal(inputText);
      setParsedResults(res.parsedItems);
      setSummary(res.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setParsing(false);
    }
  };

  const handleAnalyzePhoto = async () => {
    setParsing(true);
    try {
      const res = await aiService.analyzePlatePhoto({
        imageDescription: 'Lunch plate with grilled chicken, brown rice, and steamed vegetables',
        fileName: simulatedPhotoName || 'meal_photo.jpg',
      });
      setParsedResults(
        res.analyzedItems.map(item => ({
          rawText: `${item.foodName} (${item.quantity}${item.unit})`,
          foodId: item.foodId,
          foodName: item.foodName,
          quantity: item.quantity,
          unit: item.unit,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          confidence: item.confidence,
        }))
      );
      setSummary(res.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmLog = async () => {
    if (!parsedResults || !mealId) return;
    setLogging(true);
    try {
      for (const item of parsedResults) {
        if (item.foodId) {
          await nutritionService.logMealItem(selectedDate, mealId, item.foodId, item.quantity, item.unit);
        }
      }
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 text-content-primary relative max-h-[90vh] flex flex-col">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-energy/10 text-energy flex items-center justify-center border border-energy/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xl font-bold">AI Fast Meal Logging</h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Natural language text parser & computer vision plate recognition
            </p>
          </div>
        </div>

        {/* Tab switch between Text & Vision */}
        <div className="grid grid-cols-2 p-1 bg-app-bg rounded-xl border border-border-subtle text-xs font-semibold">
          <button
            onClick={() => setActiveTab('text')}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'text' ? 'bg-app-surface text-energy shadow-sm' : 'text-content-secondary'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Natural Language Text</span>
          </button>
          <button
            onClick={() => setActiveTab('vision')}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'vision' ? 'bg-app-surface text-energy shadow-sm' : 'text-content-secondary'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Plate Photo Recognition</span>
          </button>
        </div>

        {activeTab === 'text' ? (
          <div className="space-y-3">
            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="e.g. 2 boiled eggs, 1 slice sourdough toast, 1 black coffee"
              className="w-full bg-app-bg border border-border-subtle rounded-xl p-3 text-sm text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy focus:ring-1 focus:ring-energy/50 resize-none"
            />

            <button
              onClick={handleParseText}
              disabled={parsing || !inputText.trim()}
              className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-app-surface-elev border border-energy/40 text-energy font-bold text-xs hover:bg-energy/10 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{parsing ? 'Parsing with AI...' : 'Parse & Extract Macros'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-6 bg-app-bg rounded-xl border border-dashed border-border-subtle flex flex-col items-center justify-center text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-energy/10 text-energy flex items-center justify-center">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div className="text-xs font-semibold text-content-primary">
                {simulatedPhotoName || 'Upload Meal Photo or Take Snapshot'}
              </div>
              <p className="text-[11px] text-content-secondary max-w-xs">
                Multimodal vision model detects food items, ingredients, and estimates portion sizes directly from your plate.
              </p>
              <button
                onClick={() => setSimulatedPhotoName('lunch_plate_salmon_rice.jpg')}
                className="mt-1 px-3 py-1.5 rounded-lg bg-app-surface border border-border-subtle text-xs font-bold text-energy hover:border-energy transition-colors"
              >
                Simulate Photo Capture
              </button>
            </div>

            <button
              onClick={handleAnalyzePhoto}
              disabled={parsing}
              className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              <span>{parsing ? 'Analyzing Plate with Vision AI...' : 'Analyze Plate & Extract Foods'}</span>
            </button>
          </div>
        )}

        {/* Parsed Results Breakdown */}
        {parsedResults && (
          <div className="bg-app-bg rounded-xl p-4 border border-border-subtle space-y-3 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">Identified Items</span>
              {summary && (
                <div className="flex items-center space-x-2 text-xs font-bold tabular-nums">
                  <span className="text-energy">{summary.totalCalories} kcal</span>
                  <span className="text-protein">{summary.totalProtein}g P</span>
                </div>
              )}
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {parsedResults.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-app-surface border border-border-subtle flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-content-primary">{item.foodName}</div>
                    <div className="text-[10px] text-content-secondary mt-0.5">
                      {item.quantity} {item.unit} • Confidence {Math.round(item.confidence * 100)}%
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-bold text-energy">{item.calories} kcal</div>
                    <div className="text-[10px] text-content-secondary">
                      {item.protein}P • {item.carbs}C • {item.fat}F
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleConfirmLog}
              disabled={logging}
              className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{logging ? 'Adding to Meal...' : `Confirm & Log to ${mealName}`}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
