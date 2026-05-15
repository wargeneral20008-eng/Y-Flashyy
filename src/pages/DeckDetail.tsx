import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit, Sparkles, Loader2, Heart } from 'lucide-react';
import { useFlashcards } from '../context/FlashcardContext';
import { useSettings } from '../context/SettingsContext';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from '@google/genai';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { extractTextFromFile } from '../lib/fileUtils';

export function DeckDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { decks, addCard, addMultipleCards, deleteCard, updateCard, toggleFavorite, deleteDeck } = useFlashcards();
  const { settings } = useSettings();
  const deck = decks.find(d => d.id === id);

  const [isAddingMode, setIsAddingMode] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [isAIGeneratingMode, setIsAIGeneratingMode] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'import'>('create');
  const [quantity, setQuantity] = useState(5);
  const [importJson, setImportJson] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiFile, setAiFile] = useState<File | null>(null);
  const [aiFilePreview, setAiFilePreview] = useState<string | null>(null);

  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  if (!deck) {
    return (
      <div className="flex flex-col items-center justify-center h-screen text-content-main">
        <h2>Deck not found</h2>
        <button onClick={() => navigate('/decks')} className="mt-4 bg-violet-600 px-4 py-2 rounded-lg">Go Back</button>
      </div>
    );
  }

  const dueCards = deck.cards.filter(c => !c.nextReview || c.nextReview <= Date.now());

  const handleDeleteDeck = () => {
    deleteDeck(deck.id);
    Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
    navigate('/decks');
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFront.trim() && newBack.trim()) {
      if (editingCardId) {
        updateCard(deck.id, editingCardId, newFront.trim(), newBack.trim());
        setEditingCardId(null);
      } else {
        addCard(deck.id, newFront.trim(), newBack.trim());
      }
      setNewFront('');
      setNewBack('');
      setIsAddingMode(false);
      Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    }
  };

  const handleEditCard = (card: any) => {
    setNewFront(card.front);
    setNewBack(card.back);
    setEditingCardId(card.id);
    setIsAddingMode(true);
  };

  const handleDeleteCard = (cardId: string) => {
    deleteCard(deck.id, cardId);
    Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAiFile(file);
      if (file.type.startsWith('image/')) {
        const url = URL.createObjectURL(file);
        setAiFilePreview(url);
      } else {
        setAiFilePreview(null);
      }
    }
  };

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() && !aiFile) return;

    const apiKey = (settings.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      alert("Please add your Gemini API Key in Settings first.");
      return;
    }

    setIsGenerating(true);
    try {
      let inlineData = null;
      let extraText = '';
      if (aiFile) {
        const result = await extractTextFromFile(aiFile);
        if (result.text) {
          extraText = `\n\nFile Content:\n${result.text}`;
        }
        if (result.inlineData) {
          inlineData = {
            inlineData: result.inlineData
          };
        }
      }

      const ai = new GoogleGenAI({ apiKey: apiKey as string });
      
      const parts: any[] = [`Generate ${quantity} flashcards based on this topic or text: """\n${aiPrompt}${extraText}\n"""`];
      if (inlineData) {
        parts.push(inlineData);
      }
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: parts,
        config: {
          systemInstruction: "You are a flashcard creator. Keep the fronts concise (questions or keywords) and the backs insightful but brief. Return them in JSON format.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "A list of flashcards.",
            items: {
               type: Type.OBJECT,
               properties: {
                 front: { type: Type.STRING, description: "The front of the flashcard." },
                 back: { type: Type.STRING, description: "The back of the flashcard." }
               },
               required: ["front", "back"]
            }
          }
        }
      });

      let text = response.text || "[]";
      // Strip markdown json blocks if present
      const match = text.match(/\[[\s\S]*\]/);
      if (match) {
        text = match[0];
      }
      let cards = [];
      try {
        cards = JSON.parse(text);
      } catch (err) {
        console.error("Failed to parse JSON", err);
        throw new Error("Invalid output format from AI.");
      }

      if (Array.isArray(cards)) {
        const validCards = cards.filter(c => c.front?.trim() && c.back?.trim()).map(c => ({ front: String(c.front).trim(), back: String(c.back).trim() }));
        if (validCards.length > 0) {
          addMultipleCards(deck.id, validCards);
        }
      }
      
      setAiPrompt('');
      setAiFile(null);
      setAiFilePreview(null);
      setIsAIGeneratingMode(false);
    } catch (err: any) {
      console.error("AI Generation failed", err);
      alert("Failed to generate cards. " + (err.message || "Please check your API key and try again."));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportJson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importJson.trim()) return;
    try {
      let jsonString = importJson;
      const match = importJson.match(/\[[\s\S]*\]/);
      if (match) {
        jsonString = match[0];
      }
      const cards = JSON.parse(jsonString);
      if (Array.isArray(cards)) {
        const validCards = cards.filter(c => c.front?.trim() && c.back?.trim()).map(c => ({ front: String(c.front).trim(), back: String(c.back).trim() }));
        if (validCards.length > 0) {
          addMultipleCards(deck.id, validCards);
        }
      }
      setImportJson('');
      setIsAIGeneratingMode(false);
      Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } catch (err) {
      alert("Invalid JSON format. Please paste a valid JSON array.");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="p-6 pb-24 h-full flex flex-col mx-auto relative bg-surface-base min-h-screen text-content-main w-full"
    >
      <header className="flex items-center gap-4 mb-8 pt-4">
        <button onClick={() => navigate('/decks')} className="w-10 h-10 bg-overlay-base rounded-full flex items-center justify-center hover:bg-overlay-strong transition">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{deck.title}</h1>
          <p className="text-content-subtle text-sm">{deck.cards.length} total cards · {dueCards.length} due for review</p>
        </div>
        <button onClick={handleDeleteDeck} className="w-10 h-10 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-full flex items-center justify-center transition">
          <Trash2 size={20} />
        </button>
      </header>

      {deck.cards.length > 0 && !isAddingMode && !isAIGeneratingMode && (
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate(`/study/${deck.id}`)}
          className="w-full mb-8 bg-gradient-to-r from-violet-500 to-fuchsia-500 text-content-main font-bold py-4 rounded-xl shadow-lg shadow-violet-500/25 flex items-center justify-center gap-2"
        >
          {dueCards.length > 0 ? (
            <>
              <div className="bg-overlay-heavy px-2 py-0.5 rounded text-sm font-black mr-1">{dueCards.length}</div>
              Study Due Cards
            </>
          ) : (
             <>Study All Cards</>
          )}
        </motion.button>
      )}

      {isAddingMode ? (
        <motion.form 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleAddCard} 
          className="bg-surface-card p-5 rounded-2xl border border-outline-subtle shadow-xl mb-6 space-y-4"
        >
          <h3 className="font-bold text-lg">{editingCardId ? 'Edit Card' : 'Add New Card'}</h3>
          <div>
            <label className="block text-xs font-medium text-content-subtle mb-1">Front (Question)</label>
            <textarea 
              value={newFront}
              onChange={e => setNewFront(e.target.value)}
              className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none"
              rows={2}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-content-subtle mb-1">Back (Answer)</label>
            <textarea 
              value={newBack}
              onChange={e => setNewBack(e.target.value)}
              className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none"
              rows={3}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button 
              type="button" 
              onClick={() => {
                setIsAddingMode(false);
                setEditingCardId(null);
                setNewFront('');
                setNewBack('');
              }}
              className="flex-1 py-3 font-semibold text-content-muted hover:bg-overlay-base rounded-xl transition"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={!newFront.trim() || !newBack.trim()}
              className="flex-1 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed font-semibold py-3 rounded-xl transition"
            >
              {editingCardId ? 'Save Changes' : 'Save Card'}
            </button>
          </div>
        </motion.form>
      ) : isAIGeneratingMode ? (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface-card p-5 rounded-2xl border border-outline-subtle shadow-xl mb-6 relative overflow-hidden flex flex-col space-y-5"
        >
          <div className="flex justify-between items-center pb-2 border-b border-outline-subtle">
             <h3 className="font-bold text-lg flex items-center gap-2">
               <Sparkles size={18} className="text-violet-500" />
               Generate Magic Cards
             </h3>
             <button onClick={() => setIsAIGeneratingMode(false)} className="p-1 text-content-subtle hover:bg-overlay-base rounded-full transition">
               &times;
             </button>
          </div>

          <div className="flex bg-surface-base p-1 rounded-xl border border-outline-subtle">
             <button onClick={() => setActiveTab('create')} className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${activeTab === 'create' ? 'bg-surface-card shadow-sm text-content-main' : 'text-content-subtle hover:text-content-main'}`}>Create with AI</button>
             <button onClick={() => setActiveTab('import')} className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${activeTab === 'import' ? 'bg-surface-card shadow-sm text-content-main' : 'text-content-subtle hover:text-content-main'}`}>Import JSON</button>
          </div>

          <div className="pt-2">
            {activeTab === 'create' ? (
              <form onSubmit={handleGenerateAI} className="space-y-4">
                 <div>
                   <label className="block text-xs font-medium text-content-subtle mb-1">Topic or Source Text</label>
                   <textarea 
                     value={aiPrompt}
                     onChange={e => setAiPrompt(e.target.value)}
                     className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none text-content-main"
                     rows={3}
                     placeholder="e.g. Cellular Respiration..."
                     disabled={isGenerating}
                     autoFocus
                   />
                 </div>
                 
                 <div>
                   <label className="block text-xs font-medium text-content-subtle mb-1 flex justify-between">
                     Number of Cards <span className="text-violet-500">{quantity}</span>
                   </label>
                   <input 
                     type="range" 
                     min="1" 
                     max="50" 
                     value={quantity}
                     onChange={e => setQuantity(parseInt(e.target.value))}
                     disabled={isGenerating}
                     className="w-full h-2 bg-overlay-strong rounded-lg appearance-none cursor-pointer accent-violet-500"
                   />
                 </div>
                 
                 <div className="bg-surface-base border border-outline-strong rounded-xl p-4 border-dashed relative overflow-hidden transition hover:bg-overlay-base">
                   <label className="block text-xs font-semibold text-content-main mb-2">
                     Upload a Document (Image/PDF/Word) (Optional)
                   </label>
                   {aiFilePreview ? (
                     <div className="rounded-xl overflow-hidden border border-outline-subtle bg-white/5 relative inline-block group">
                       <img src={aiFilePreview} alt="Preview" className="h-28 w-auto object-cover" />
                       <button 
                         type="button"
                         onClick={() => { setAiFile(null); setAiFilePreview(null); }}
                         className="absolute top-2 right-2 w-8 h-8 bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition shadow-lg"
                       >
                         &times;
                       </button>
                     </div>
                   ) : aiFile ? (
                     <div className="flex items-center justify-between bg-surface-card text-content-main p-3 rounded-lg border border-outline-strong text-sm">
                       <span className="truncate max-w-[200px] font-medium">{aiFile.name}</span>
                       <button type="button" onClick={() => setAiFile(null)} className="text-content-subtle hover:text-red-400 p-1.5 rounded-md hover:bg-red-500/10 transition"><Trash2 size={16} /></button>
                     </div>
                   ) : (
                     <div className="relative flex flex-col items-center justify-center py-4 text-center">
                       <input 
                         type="file" 
                         accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt"
                         onChange={handleFileChange}
                         disabled={isGenerating}
                         className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                       />
                       <div className="w-10 h-10 rounded-full bg-violet-500/10 text-violet-400 flex items-center justify-center mb-2">
                         <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                         </svg>
                       </div>
                       <p className="text-sm font-medium text-violet-400">Tap to upload a file</p>
                       <p className="text-xs text-content-subtle mt-1 px-4">Extract knowledge right from your notes</p>
                     </div>
                   )}
                 </div>

                 <div className="pt-2">
                   <button 
                     type="submit" 
                     disabled={(!aiPrompt.trim() && !aiFile) || isGenerating}
                     className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition shadow-lg shadow-violet-500/20 flex items-center justify-center gap-2"
                   >
                     {isGenerating ? (
                       <><Loader2 size={18} className="animate-spin" /> Generating...</>
                     ) : (
                       <>Generate {quantity} Cards</>
                     )}
                   </button>
                 </div>
              </form>
            ) : (
              <form onSubmit={handleImportJson} className="space-y-4">
                <div>
                   <label className="block text-xs font-medium text-content-subtle mb-1">Prompt for ChatGPT/Claude</label>
                   <div className="bg-surface-base border border-outline-strong p-3 rounded-xl text-xs font-mono text-content-main mb-1 select-all break-words">
                     Generate {quantity} flashcards for [YOUR TOPIC]. Format as a JSON array of objects, with "front" and "back" keys. Put the JSON inside a markdown code block.
                   </div>
                   <p className="text-[10px] text-content-subtle">Copy this prompt, generate cards elsewhere, and paste the JSON below.</p>
                </div>
                <div>
                   <label className="block text-xs font-medium text-content-subtle mb-1">Paste JSON here</label>
                   <textarea 
                     value={importJson}
                     onChange={e => setImportJson(e.target.value)}
                     className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none font-mono text-xs text-content-main h-32"
                     placeholder='[&#10;  {&#10;    "front": "What is x?",&#10;    "back": "y"&#10;  }&#10;]'
                   />
                </div>
                <div className="pt-2">
                   <button 
                     type="submit" 
                     disabled={!importJson.trim()}
                     className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition shadow-lg shadow-violet-500/20"
                   >
                     Import Cards
                   </button>
                 </div>
              </form>
            )}
          </div>
        </motion.div>
      ) : (
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Cards ({deck.cards.length})</h2>
          <div className="flex items-center gap-3">
             <button 
              onClick={() => setIsAIGeneratingMode(true)}
              className="flex items-center gap-1.5 text-fuchsia-400 font-medium hover:text-fuchsia-300 transition bg-fuchsia-500/10 px-3 py-1.5 rounded-full"
            >
              <Sparkles size={14} />
              <span className="text-sm">Magic AI</span>
            </button>
            <button 
              onClick={() => setIsAddingMode(true)}
              className="flex items-center gap-1.5 text-violet-400 font-medium hover:text-violet-300 transition"
            >
              <Plus size={18} />
              <span className="text-sm">Add Card</span>
            </button>
          </div>
        </div>
      )}

      {!isAddingMode && !isAIGeneratingMode && (
        <div className="flex-1 overflow-y-auto pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <AnimatePresence>
              {deck.cards.map((card, index) => (
                <motion.div 
                  key={card.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-surface-card p-4 rounded-xl border border-outline-subtle flex flex-col group relative"
                >
                  <div className="flex justify-between items-start mb-2 pr-28">
                    <p className="font-medium text-content-muted">{card.front}</p>
                  </div>
                  
                  <div className="absolute top-4 right-4 flex items-center gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => {
                        toggleFavorite(deck.id, card.id);
                        Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
                      }}
                      className={`p-1.5 rounded-lg transition ${card.isFavorite ? 'text-pink-500 bg-pink-500/10' : 'text-content-subtle hover:bg-overlay-base'}`}
                    >
                      <Heart size={16} fill={card.isFavorite ? "currentColor" : "none"} />
                    </button>
                    <button 
                      onClick={() => handleEditCard(card)}
                      className="p-1.5 text-content-subtle hover:bg-overlay-base rounded-lg transition"
                    >
                      <Edit size={16} />
                    </button>
                    <button 
                      onClick={() => handleDeleteCard(card.id)}
                      className="p-1.5 text-content-subtle hover:bg-red-500/10 hover:text-red-400 rounded-lg transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  
                  <div className="w-full h-px bg-overlay-base my-2" />
                  <p className="text-content-subtle text-sm">{card.back}</p>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {deck.cards.length === 0 && (
             <div className="text-center py-12 text-content-subtle border border-dashed border-outline-strong rounded-2xl">
               <div className="w-12 h-12 rounded-full bg-overlay-base flex items-center justify-center mx-auto mb-3">
                 <Sparkles size={24} className="text-content-subtle" />
               </div>
               <p>No cards yet.</p>
               <p className="text-sm">Add your first card to start studying!</p>
             </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
