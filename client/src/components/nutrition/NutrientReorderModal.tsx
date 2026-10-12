import React, { useState } from 'react';
import { SlidersVertical, X, ArrowUp, ArrowDown, Check } from 'lucide-react';

interface NutrientReorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  nutrients: Array<{ code: string; name: string; unit: string; current: number; target: number }>;
  onSaveOrder: (orderedCodes: string[]) => void;
}

export const NutrientReorderModal: React.FC<NutrientReorderModalProps> = ({
  isOpen,
  onClose,
  nutrients,
  onSaveOrder,
}) => {
  const [items, setItems] = useState(() => nutrients.map(n => ({ code: n.code, name: n.name })));

  if (!isOpen) return null;

  const moveUp = (index: number) => {
    if (index === 0) return;
    const newItems = [...items];
    const temp = newItems[index - 1];
    newItems[index - 1] = newItems[index];
    newItems[index] = temp;
    setItems(newItems);
  };

  const moveDown = (index: number) => {
    if (index === items.length - 1) return;
    const newItems = [...items];
    const temp = newItems[index + 1];
    newItems[index + 1] = newItems[index];
    newItems[index] = temp;
    setItems(newItems);
  };

  const handleSave = () => {
    onSaveOrder(items.map(i => i.code));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 text-content-primary relative">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <div className="w-9 h-9 rounded-xl bg-energy/10 text-energy flex items-center justify-center border border-energy/20">
            <SlidersVertical className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Customize Nutrient Display</h2>
            <p className="text-xs text-content-secondary">Reorder vitamins & minerals displayed in the dashboard row</p>
          </div>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {items.map((item, idx) => (
            <div key={item.code} className="p-3 bg-app-bg rounded-xl border border-border-subtle flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-5 text-center font-bold text-content-tertiary">{idx + 1}</span>
                <span className="font-semibold text-content-primary">{item.name}</span>
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => moveUp(idx)}
                  disabled={idx === 0}
                  className="p-1 rounded hover:bg-app-surface text-content-secondary hover:text-content-primary disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveDown(idx)}
                  disabled={idx === items.length - 1}
                  className="p-1 rounded hover:bg-app-surface text-content-secondary hover:text-content-primary disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={handleSave}
          className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20"
        >
          <Check className="w-4 h-4" />
          <span>Save Display Order</span>
        </button>
      </div>
    </div>
  );
};
