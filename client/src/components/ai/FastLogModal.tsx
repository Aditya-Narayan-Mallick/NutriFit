import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Check, Camera, Type, Image as ImageIcon, Upload, Trash2, AlertCircle, Loader2, Plus, Minus, Utensils } from 'lucide-react';
import { aiService, ParsedMealItem } from '../../services/aiService';
import { nutritionService } from '../../services/nutritionService';

interface FastLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealId: string;
  mealName: string;
  mealSections?: Array<{ id: string; name: string }>;
  selectedDate: string;
  onSuccess: () => void;
}

export const FastLogModal: React.FC<FastLogModalProps> = ({
  isOpen,
  onClose,
  mealId,
  mealName,
  mealSections = [],
  selectedDate,
  onSuccess,
}) => {
  const defaultMealSlots = [
    { id: 'sec-breakfast', name: 'Breakfast' },
    { id: 'sec-lunch', name: 'Lunch' },
    { id: 'sec-dinner', name: 'Dinner' },
    { id: 'sec-snacks', name: 'Snacks' },
  ];

  const availableMealSlots = mealSections && mealSections.length > 0 ? mealSections : defaultMealSlots;

  const [targetMealId, setTargetMealId] = useState<string>(mealId || 'sec-breakfast');
  const [targetMealName, setTargetMealName] = useState<string>(mealName || 'Breakfast');

  useEffect(() => {
    if (mealId) setTargetMealId(mealId);
    if (mealName) setTargetMealName(mealName);
  }, [mealId, mealName, isOpen]);

  const [activeTab, setActiveTab] = useState<'text' | 'vision'>('vision');
  const [inputText, setInputText] = useState('3 whole eggs, 80g rolled oats with almond milk, and 1 scoop whey protein');
  const [parsing, setParsing] = useState(false);
  const [parsedResults, setParsedResults] = useState<ParsedMealItem[] | null>(null);
  const [summary, setSummary] = useState<{ totalCalories: number; totalProtein: number; totalCarbs: number; totalFat: number } | null>(null);
  const [logging, setLogging] = useState(false);
  
  // Real Photo Upload & Camera States
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [mealHint, setMealHint] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick Add Item inline state
  const [showAddDish, setShowAddDish] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishQty, setNewDishQty] = useState('100');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const recalcSummary = (items: ParsedMealItem[]) => {
    const totalCalories = items.reduce((acc, i) => acc + (i.calories || 0), 0);
    const totalProtein = items.reduce((acc, i) => acc + (i.protein || 0), 0);
    const totalCarbs = items.reduce((acc, i) => acc + (i.carbs || 0), 0);
    const totalFat = items.reduce((acc, i) => acc + (i.fat || 0), 0);
    setSummary({
      totalCalories: Math.round(totalCalories),
      totalProtein: Math.round(totalProtein * 10) / 10,
      totalCarbs: Math.round(totalCarbs * 10) / 10,
      totalFat: Math.round(totalFat * 10) / 10,
    });
  };

  // Process & optimize photo client-side before sending to Gemini Vision
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (JPG, PNG, WebP).');
      return;
    }

    setErrorMessage(null);
    setPhotoName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Downscale large camera photos to max 1280px dimension to ensure instant upload
        const maxDim = 1280;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setPhotoPreview(compressedDataUrl);
        } else {
          setPhotoPreview(e.target?.result as string);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read selected image. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleClearPhoto = () => {
    setPhotoPreview(null);
    setPhotoName(null);
    setParsedResults(null);
    setSummary(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleParseText = async () => {
    if (!inputText.trim()) return;
    setParsing(true);
    setErrorMessage(null);
    try {
      const res = await aiService.parseMeal(inputText);
      setParsedResults(res.parsedItems);
      setSummary(res.summary);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Error parsing meal text. Please try again.');
    } finally {
      setParsing(false);
    }
  };

  const handleAnalyzePhoto = async () => {
    if (!photoPreview && !photoName) {
      setErrorMessage('Please upload or snap a photo of your plate first.');
      return;
    }
    setParsing(true);
    setErrorMessage(null);
    try {
      const res = await aiService.analyzePlatePhoto({
        imageBase64: photoPreview || undefined,
        fileName: photoName || 'plate_photo.jpg',
        imageDescription: mealHint.trim() ? mealHint.trim() : undefined,
      });

      if (!res.analyzedItems || res.analyzedItems.length === 0) {
        setErrorMessage('No distinct food items detected in this image. Please try a clearer angle.');
        return;
      }

      const formatted = res.analyzedItems.map(item => ({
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
      }));

      setParsedResults(formatted);
      recalcSummary(formatted);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Gemini Vision recognition encountered an error. Please try again.');
    } finally {
      setParsing(false);
    }
  };

  // Helper to adjust item quantity
  const handleQuantityAdjust = (idx: number, delta: number) => {
    if (!parsedResults) return;
    const updated = [...parsedResults];
    const item = updated[idx];
    const newQty = Math.max(10, item.quantity + delta);
    const ratio = newQty / (item.quantity || 1);
    updated[idx] = {
      ...item,
      quantity: newQty,
      calories: Math.round(item.calories * ratio),
      protein: Math.round(item.protein * ratio * 10) / 10,
      carbs: Math.round(item.carbs * ratio * 10) / 10,
      fat: Math.round(item.fat * ratio * 10) / 10,
    };
    setParsedResults(updated);
    recalcSummary(updated);
  };

  // Helper to delete an unwanted item (e.g. food not eaten from party plate)
  const handleDeleteItem = (idx: number) => {
    if (!parsedResults) return;
    const updated = parsedResults.filter((_, i) => i !== idx);
    setParsedResults(updated);
    recalcSummary(updated);
  };

  // Helper to add a missing dish manually
  const handleAddDish = () => {
    if (!newDishName.trim()) return;
    const qty = parseFloat(newDishQty) || 100;
    const newItem: ParsedMealItem = {
      rawText: `${newDishName.trim()} (${qty}g)`,
      foodId: `custom-dish-${Date.now()}`,
      foodName: newDishName.trim(),
      quantity: qty,
      unit: 'g',
      calories: Math.round(qty * 1.5),
      protein: Math.round(qty * 0.08 * 10) / 10,
      carbs: Math.round(qty * 0.20 * 10) / 10,
      fat: Math.round(qty * 0.04 * 10) / 10,
      confidence: 0.90,
    };
    const updated = [...(parsedResults || []), newItem];
    setParsedResults(updated);
    recalcSummary(updated);
    setNewDishName('');
    setShowAddDish(false);
  };

  // Helper to test quickly with a sample balanced plate if no image is on hand
  const handleUseSamplePlate = () => {
    setErrorMessage(null);
    setPhotoName('indian_wedding_feast_thali.jpg');
    setMealHint('Indian wedding feast on banana leaf');
    // Generates a lightweight styled canvas preview for test demonstration
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 640, 400);
      grad.addColorStop(0, '#14532d');
      grad.addColorStop(1, '#064e3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 400);

      // Draw banana leaf styling
      ctx.beginPath();
      ctx.ellipse(320, 200, 280, 160, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#15803d';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#22c55e';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🍃 Wedding Banquet Feast (Banana Leaf)', 320, 185);
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillStyle = '#bbf7d0';
      ctx.fillText('Rice • Sambar • Curries • Papad • Bhaji • Chutney • Sweets', 320, 220);

      setPhotoPreview(canvas.toDataURL('image/jpeg', 0.9));
    }
  };

  const handleConfirmLog = async () => {
    if (!parsedResults || !targetMealId) return;
    setLogging(true);
    setErrorMessage(null);
    try {
      for (const item of parsedResults) {
        if (item.foodId) {
          await nutritionService.logMealItem(selectedDate, targetMealId, item.foodId, item.quantity, item.unit);
        }
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Failed to log items to meal diary.');
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 text-content-primary relative max-h-[94vh] flex flex-col">
        {/* Hidden File Inputs for Upload and Device Camera */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />

        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1 rounded-lg hover:bg-app-bg transition-colors"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-energy/10 text-energy flex items-center justify-center border border-energy/20 shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">AI Fast Meal Logging</h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Gemini Vision banquet & messy plate recognition • Natural language text parser
            </p>
          </div>
        </div>

        {/* Tab switch between Text & Vision */}
        <div className="grid grid-cols-2 p-1 bg-app-bg rounded-xl border border-border-subtle text-xs font-semibold">
          <button
            onClick={() => { setActiveTab('vision'); setErrorMessage(null); }}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'vision' ? 'bg-app-surface text-energy shadow-sm' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Plate Photo Recognition</span>
          </button>
          <button
            onClick={() => { setActiveTab('text'); setErrorMessage(null); }}
            className={`flex items-center justify-center space-x-2 py-2 rounded-lg transition-all ${
              activeTab === 'text' ? 'bg-app-surface text-energy shadow-sm' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>Natural Language Text</span>
          </button>
        </div>

        {/* Target Meal Slot Selector: Gives full control to the user */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-app-bg border border-border-subtle text-xs">
          <div className="flex items-center space-x-2 pl-1 text-content-secondary">
            <Utensils className="w-3.5 h-3.5 text-energy" />
            <span className="text-[11px] uppercase tracking-wider font-bold">Log into:</span>
          </div>
          <div className="flex items-center space-x-1 flex-wrap gap-1">
            {availableMealSlots.map((slot) => {
              const isSelected = targetMealId === slot.id || targetMealName.toLowerCase() === slot.name.toLowerCase();
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    setTargetMealId(slot.id);
                    setTargetMealName(slot.name);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-energy text-white shadow-sm scale-[1.02]'
                      : 'text-content-secondary hover:text-content-primary hover:bg-app-surface'
                  }`}
                >
                  {slot.name}
                </button>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* TAB 1: VISION PHOTO RECOGNITION */}
        {activeTab === 'vision' ? (
          <div className="space-y-3">
            {!photoPreview ? (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`p-6 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center space-y-3 ${
                  isDragging
                    ? 'border-energy bg-energy/10 scale-[1.01]'
                    : 'border-border-subtle bg-app-bg/60 hover:border-energy/50 hover:bg-app-bg'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-energy/10 text-energy flex items-center justify-center border border-energy/20 shadow-inner">
                  <ImageIcon className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-semibold text-content-primary">
                    Upload a Meal Photo or Take a Snapshot
                  </p>
                  <p className="text-[11px] text-content-secondary max-w-sm">
                    Accurately segments wedding party plates, banana leaf feasts, thalis, buffets, and messy plates into individual items.
                  </p>
                </div>

                {/* Primary Action Buttons: Upload & Take Photo */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 w-full max-w-xs">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-app-surface border border-border-subtle text-xs font-semibold text-content-primary hover:border-energy hover:text-energy transition-all shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-energy text-white text-xs font-semibold hover:bg-energy-dark transition-all shadow-md shadow-energy/20"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Take Photo</span>
                  </button>
                </div>

                {/* Quick Demo Sample Option */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleUseSamplePlate}
                    className="text-[11px] text-content-tertiary hover:text-energy underline transition-colors"
                  >
                    Or try with a sample wedding banquet plate
                  </button>
                </div>
              </div>
            ) : (
              /* Photo Preview with Controls */
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden border border-border-subtle bg-black/40 group max-h-52 flex items-center justify-center">
                  <img
                    src={photoPreview}
                    alt="Meal preview"
                    className="w-full h-44 object-cover rounded-xl"
                  />

                  {/* Top Bar with Name & Remove */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-semibold text-white/90 truncate max-w-[240px] border border-white/10">
                      📷 {photoName || 'plate_photo.jpg'}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearPhoto}
                      className="p-1.5 rounded-lg bg-black/70 backdrop-blur-md text-red-400 hover:text-red-300 hover:bg-red-500/20 border border-white/10 transition-colors"
                      title="Remove photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Retake / Change overlay */}
                  <div className="absolute bottom-2.5 right-2.5 flex space-x-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-semibold text-white/90 hover:bg-black/90 border border-white/10 transition-colors"
                    >
                      Change Photo
                    </button>
                  </div>
                </div>

                {/* Optional Feast / Event Context Hint for Messy Plates */}
                <div>
                  <input
                    type="text"
                    value={mealHint}
                    onChange={(e) => setMealHint(e.target.value)}
                    placeholder="Optional hint: e.g. Indian wedding feast, Sadhya, Birthday buffet, or leave blank"
                    className="w-full bg-app-bg border border-border-subtle rounded-xl px-3 py-2 text-xs text-content-primary placeholder:text-content-tertiary focus:outline-none focus:border-energy focus:ring-1 focus:ring-energy/40"
                  />
                </div>

                {/* Trigger Gemini Vision Recognition */}
                <button
                  onClick={handleAnalyzePhoto}
                  disabled={parsing}
                  className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-lg shadow-energy/25 disabled:opacity-50"
                >
                  {parsing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gemini Vision is decomposing feast dishes & estimating portions...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>✨ Analyze Plate with Gemini Vision</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          /* TAB 2: NATURAL LANGUAGE TEXT PARSER */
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
              className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-app-surface-elev border border-energy/40 text-energy font-bold text-xs hover:bg-energy/10 transition-all disabled:opacity-50 shadow-sm"
            >
              {parsing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Parsing with AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Parse & Extract Macros</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* PARSED RESULTS BREAKDOWN */}
        {parsedResults && parsedResults.length > 0 && (
          <div className="bg-app-bg rounded-xl p-4 border border-border-subtle space-y-3 flex-1 overflow-y-auto animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">
                Identified Items ({parsedResults.length})
              </span>
              {summary && (
                <div className="flex items-center space-x-2 text-xs font-bold tabular-nums">
                  <span className="text-energy font-extrabold">{summary.totalCalories} kcal</span>
                  <span className="text-content-secondary">•</span>
                  <span className="text-protein font-semibold">{summary.totalProtein}g P</span>
                  <span className="text-content-secondary">•</span>
                  <span className="text-carbs font-semibold">{summary.totalCarbs}g C</span>
                  <span className="text-content-secondary">•</span>
                  <span className="text-fat font-semibold">{summary.totalFat}g F</span>
                </div>
              )}
            </div>

            {/* List of segmented items with inline adjustment */}
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {parsedResults.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-app-surface border border-border-subtle flex items-center justify-between text-xs hover:border-energy/30 transition-colors">
                  <div className="flex-1 pr-2">
                    <div className="font-semibold text-content-primary flex items-center space-x-1.5 flex-wrap">
                      <span>{item.foodName}</span>
                      {item.confidence && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-medium">
                          {Math.round(item.confidence * 100)}% match
                        </span>
                      )}
                    </div>
                    {/* Portion with +/- buttons */}
                    <div className="flex items-center space-x-2 mt-1 text-[11px] text-content-secondary">
                      <span>Portion:</span>
                      <div className="flex items-center space-x-1 bg-app-bg px-1.5 py-0.5 rounded-md border border-border-subtle font-semibold tabular-nums text-content-primary">
                        <button
                          type="button"
                          onClick={() => handleQuantityAdjust(idx, -20)}
                          className="p-0.5 hover:text-energy rounded"
                          title="Decrease portion"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span>{item.quantity}{item.unit}</span>
                        <button
                          type="button"
                          onClick={() => handleQuantityAdjust(idx, 20)}
                          className="p-0.5 hover:text-energy rounded"
                          title="Increase portion"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-right tabular-nums">
                    <div>
                      <div className="font-bold text-energy">{item.calories} kcal</div>
                      <div className="text-[10px] text-content-secondary">
                        {item.protein}P • {item.carbs}C • {item.fat}F
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(idx)}
                      className="p-1 text-content-tertiary hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Add Missing Dish */}
            {showAddDish ? (
              <div className="p-2.5 rounded-lg bg-app-surface border border-energy/30 space-y-2 text-xs">
                <div className="font-semibold text-content-primary">Add Missing Dish / Side</div>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={newDishName}
                    onChange={(e) => setNewDishName(e.target.value)}
                    placeholder="Dish name (e.g. Gulab Jamun, Rasam)"
                    className="flex-1 bg-app-bg border border-border-subtle rounded-lg px-2.5 py-1.5 text-xs text-content-primary focus:outline-none focus:border-energy"
                  />
                  <input
                    type="number"
                    value={newDishQty}
                    onChange={(e) => setNewDishQty(e.target.value)}
                    placeholder="grams"
                    className="w-16 bg-app-bg border border-border-subtle rounded-lg px-2 py-1.5 text-xs text-content-primary focus:outline-none focus:border-energy text-center"
                  />
                  <button
                    type="button"
                    onClick={handleAddDish}
                    className="px-3 py-1.5 rounded-lg bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-colors"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddDish(false)}
                    className="p-1.5 text-content-secondary hover:text-content-primary"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddDish(true)}
                className="w-full py-1.5 text-[11px] font-semibold text-energy hover:text-energy-dark border border-dashed border-energy/30 hover:border-energy/60 rounded-lg transition-colors flex items-center justify-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add an unlisted dish or dessert</span>
              </button>
            )}

            <button
              onClick={handleConfirmLog}
              disabled={logging}
              className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-energy text-white font-bold text-xs hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
            >
              {logging ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Logging to Diary...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Confirm & Log to {targetMealName}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
