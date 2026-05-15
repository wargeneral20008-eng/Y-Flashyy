import { Plus, Library, Sparkles, Loader2, Trash2, Bot, Copy } from 'lucide-react';
import { useFlashcards } from '../context/FlashcardContext';
import { useSettings } from '../context/SettingsContext';
import { useNavigate } from 'react-router-dom';
import React, { useState } from 'react';
import { DeckCard } from '../components/DeckCard';
import { SearchBar } from '../components/SearchBar';
import { EmptyState } from '../components/EmptyState';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from '@google/genai';
import { Haptics, NotificationType } from '@capacitor/haptics';
import { useTranslation } from '../hooks/useTranslation';
import { extractTextFromFile } from '../lib/fileUtils';

export function Decks() {
  const { decks, addDeck } = useFlashcards();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isAdding, setIsAdding] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'options' | 'create' | 'import' | 'manual' | 'export' | 'prompt'>('options');
  const [newTitle, setNewTitle] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [importJson, setImportJson] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiFile, setAiFile] = useState<File | null>(null);
  const [aiFilePreview, setAiFilePreview] = useState<string | null>(null);
  const [selectedExportDecks, setSelectedExportDecks] = useState<string[]>([]);

  const [promptDecksCount, setPromptDecksCount] = useState(1);
  const [promptCardsCount, setPromptCardsCount] = useState(10);
  const [promptTopic, setPromptTopic] = useState('');

  const generatedPrompt = `Generate a JSON array of flashcard decks about ${promptTopic || '[Topic]'}.
I need exactly ${promptDecksCount} deck(s). Each deck should have exactly ${promptCardsCount} cards.

The JSON should match this exact format:
[
  {
    "title": "Deck Title",
    "cards": [
      {
        "front": "Front of card text...",
        "back": "Back of card text..."
      }
    ]
  }
]

Please return ONLY the raw JSON array containing the requested nested structure, without any markdown formatting, backticks, or explanation text. Ensure keys are correctly named "title", "cards", "front", and "back".`;

  const [searchQuery, setSearchQuery] = useState('');
  const filteredDecks = decks.filter(deck => 
    deck.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (deck.description && deck.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim()) {
      addDeck(newTitle.trim());
      setNewTitle('');
      setIsAdding(false);
    }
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
    if (!newTitle.trim()) {
       alert("Please enter a deck title.");
       return;
    }

    const apiKey = (settings.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      alert("Please set your Gemini API Key in Settings.");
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
          addDeck(newTitle.trim(), "", validCards);
          Haptics.notification({ type: NotificationType.Success }).catch(() => {});
        }
      }
      
      setAiPrompt('');
      setAiFile(null);
      setAiFilePreview(null);
      setNewTitle('');
      setIsAdding(false);
    } catch (err: any) {
      console.error("AI Generation failed", err);
      alert("Failed to generate deck. " + (err.message || "Please check your API key and try again."));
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
      const data = JSON.parse(jsonString);
      
      let importedCount = 0;
      
      if (Array.isArray(data)) {
        if (data.length > 0 && ('title' in data[0] || 'cards' in data[0])) {
          // Complex structure: Array of decks
          data.forEach((deck: any) => {
            const cards = Array.isArray(deck.cards) ? deck.cards : [];
            const validCards = cards.filter((c: any) => c.front?.trim() && c.back?.trim()).map((c: any) => ({ front: String(c.front).trim(), back: String(c.back).trim() }));
            if (validCards.length > 0) {
              addDeck(deck.title || newTitle.trim() || "Imported Deck", deck.description || "", validCards);
              importedCount++;
            }
          });
        } else {
          // Simple structure: Array of cards
          const validCards = data.filter((c: any) => c.front?.trim() && c.back?.trim()).map((c: any) => ({ front: String(c.front).trim(), back: String(c.back).trim() }));
          if (validCards.length > 0) {
            addDeck(newTitle.trim() || "Imported Deck", "", validCards);
            importedCount++;
          }
        }
        
        if (importedCount > 0) {
          Haptics.notification({ type: NotificationType.Success }).catch(() => {});
        } else {
          alert("No valid flashcards found in the JSON.");
          return;
        }
      }
      setImportJson('');
      setNewTitle('');
      setIsAdding(false);
    } catch (err) {
      alert("Invalid JSON format. Please paste a valid JSON array.");
    }
  };

  const handleExportJson = () => {
    const decksToExport = decks.filter(d => selectedExportDecks.includes(d.id));
    if (decksToExport.length === 0) {
      alert("Please select at least one deck to export.");
      return;
    }
    const dataStr = JSON.stringify(decksToExport, null, 2);
    navigator.clipboard.writeText(dataStr).then(() => {
      Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      alert(`Copied ${decksToExport.length} deck(s) to clipboard!`);
    }).catch(() => {
      alert("Failed to copy. Try downloading instead.");
    });
  };

  return (
    <div className="p-6 pb-24 h-full flex flex-col">
      <header className="flex justify-between items-center mb-6 pt-4">
        <h1 className="text-3xl font-bold text-content-main">My Decks</h1>
        <button 
          onClick={() => {
            setIsAdding(true);
            setActiveTab('options');
          }}
          className="w-12 h-12 bg-violet-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-violet-500/25 hover:bg-violet-500 transition-colors"
        >
          <Plus size={28} />
        </button>
      </header>

      <div className="mb-6">
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search decks..." />
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="bg-surface-card w-full max-w-lg p-6 pb-24 sm:pb-6 sm:rounded-3xl rounded-t-3xl border border-outline-subtle shadow-2xl flex flex-col space-y-6 relative max-h-[90vh] sm:max-h-[85vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsAdding(false)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-surface-base rounded-full hover:bg-overlay-strong transition text-content-subtle hover:text-content-main"
              >
                 &times;
              </button>
              
              <h2 className="text-xl font-bold flex items-center gap-2 pr-8">
                <Sparkles size={20} className="text-violet-500" />
                {activeTab === 'options' ? 'Actions' : activeTab === 'manual' ? 'New Deck' : activeTab === 'create' ? 'AI Magic' : activeTab === 'import' ? 'Import JSON' : activeTab === 'prompt' ? 'AI Prompt Generator' : 'Export JSON'}
              </h2>

              {activeTab !== 'options' && (
                <button 
                  onClick={() => setActiveTab('options')}
                  className="text-sm text-violet-400 font-semibold mb-2 inline-flex items-center hover:text-violet-300 transition"
                >
                  &larr; Back to Options
                </button>
              )}

              {activeTab === 'options' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button onClick={() => setActiveTab('manual')} className="p-4 bg-surface-base border border-outline-subtle rounded-2xl flex flex-col items-start gap-2 hover:bg-overlay-base transition text-left">
                    <Plus size={24} className="text-violet-500" />
                    <div>
                      <span className="font-semibold text-sm block text-content-main mb-1">Create Manual Deck</span>
                      <span className="text-xs text-content-subtle font-normal">Build your own deck from scratch by typing cards manually.</span>
                    </div>
                  </button>
                  <button onClick={() => setActiveTab('create')} className="p-4 bg-surface-base border border-outline-subtle rounded-2xl flex flex-col items-start gap-2 hover:bg-violet-500/10 transition text-left">
                    <Sparkles size={24} className="text-violet-400" />
                    <div>
                         <span className="font-semibold text-sm block text-content-main mb-1">AI Magic Create</span>
                         <span className="text-xs text-content-subtle font-normal">Generate a whole deck instantly using text, PDFs, or a prompt.</span>
                    </div>
                  </button>
                  <button onClick={() => setActiveTab('import')} className="p-4 bg-surface-base border border-outline-subtle rounded-2xl flex flex-col items-start gap-2 hover:bg-overlay-base transition text-left">
                    <Library size={24} className="text-blue-400" />
                    <div>
                        <span className="font-semibold text-sm block text-content-main mb-1">Import JSON</span>
                        <span className="text-xs text-content-subtle font-normal">Got a backup? Paste a JSON collection to import it.</span>
                    </div>
                  </button>
                  <button onClick={() => { setActiveTab('export'); setSelectedExportDecks(decks.map(d=>d.id)); }} className="p-4 bg-surface-base border border-outline-subtle rounded-2xl flex flex-col items-start gap-2 hover:bg-overlay-base transition text-left">
                    <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <div>
                       <span className="font-semibold text-sm block text-content-main mb-1">Export Collection</span>
                       <span className="text-xs text-content-subtle font-normal">Download or copy your decks as JSON for backup or sharing.</span>
                    </div>
                  </button>
                  <button onClick={() => setActiveTab('prompt')} className="p-4 bg-surface-base border border-outline-subtle rounded-2xl flex flex-col items-start gap-2 hover:bg-overlay-base transition text-left sm:col-span-2">
                    <Bot size={24} className="text-pink-400" />
                    <div>
                       <span className="font-semibold text-sm block text-content-main mb-1">AI Generator Prompt</span>
                       <span className="text-xs text-content-subtle font-normal">Get a custom prompt to paste into ChatGPT, Claude, or Gemini to generate decks in the exact JSON format we need.</span>
                    </div>
                  </button>
                </div>
              )}

              {activeTab === 'export' && (
                <div className="space-y-4">
                  <p className="text-sm text-content-subtle">Select the decks you want to export as a JSON collection. You can copy this, send it to an AI to organize, or back it up.</p>
                  
                  <div className="flex items-center justify-between bg-surface-base p-2 rounded-xl mb-2 border border-outline-strong">
                    <span className="text-xs font-semibold text-content-main ml-2">{selectedExportDecks.length} deck(s) selected</span>
                    <button 
                      onClick={() => setSelectedExportDecks(selectedExportDecks.length === decks.length ? [] : decks.map(d => d.id))}
                      className="text-xs bg-overlay-base px-3 py-1.5 rounded-lg font-bold hover:bg-overlay-strong transition text-content-main shadow-sm"
                    >
                      {selectedExportDecks.length === decks.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="border border-outline-strong rounded-xl max-h-56 overflow-y-auto bg-surface-base shadow-inner">
                    {decks.map(deck => (
                      <label key={deck.id} className="flex items-center gap-4 p-4 hover:bg-overlay-base cursor-pointer border-b border-outline-subtle last:border-0 transition-colors">
                        <input 
                          type="checkbox" 
                          className="w-5 h-5 rounded border-outline-strong text-emerald-500 focus:ring-emerald-500 bg-surface-card"
                          checked={selectedExportDecks.includes(deck.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedExportDecks(prev => [...prev, deck.id]);
                            } else {
                              setSelectedExportDecks(prev => prev.filter(id => id !== deck.id));
                            }
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-content-main truncate mb-0.5">{deck.title}</p>
                          <p className="text-xs text-content-subtle font-medium">{deck.cards.length} cards</p>
                        </div>
                      </label>
                    ))}
                    {decks.length === 0 && (
                       <p className="text-sm text-content-subtle p-6 text-center italic">You don't have any decks to export yet.</p>
                    )}
                  </div>

                  <button 
                    onClick={handleExportJson}
                    disabled={selectedExportDecks.length === 0}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition shadow-lg shadow-emerald-500/20 mt-4 flex justify-center items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                    Copy to Clipboard
                  </button>
                </div>
              )}

              {activeTab === 'manual' && (
                <div className="space-y-4">
                  <p className="text-sm text-content-subtle">Give your new deck a memorable name. You can add flashcards to it right after creation.</p>
                  <form onSubmit={handleCreateManual} className="flex flex-col sm:flex-row gap-3">
                    <input 
                      autoFocus
                      type="text" 
                      placeholder="e.g. Science Chapter 4" 
                      value={newTitle}
                      onChange={e => setNewTitle(e.target.value)}
                      className="flex-1 bg-surface-base text-content-main border border-outline-strong rounded-xl px-4 py-3.5 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 transition shadow-sm"
                    />
                    <button type="submit" disabled={!newTitle.trim()} className="bg-violet-600 sm:w-auto w-full py-3.5 px-6 rounded-xl font-bold disabled:opacity-50 transition-all whitespace-nowrap text-white shadow-lg shadow-violet-500/20 active:scale-95">Create Deck</button>
                  </form>
                </div>
              )}

              {activeTab === 'create' && (
                <div className="space-y-4">
                  <p className="text-sm text-content-subtle">Let our AI build your flashcards instantly. Just give it a topic or attach a document snippet.</p>
                  <form onSubmit={handleGenerateAI} className="space-y-4">
                     <div>
                       <label className="block text-xs font-semibold text-content-main mb-1">What's the deck about? <span className="text-red-400">*</span></label>
                       <input 
                         type="text" 
                         value={newTitle}
                         onChange={e => setNewTitle(e.target.value)}
                         className="w-full bg-surface-base border border-outline-strong rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-content-main font-medium shadow-sm"
                         placeholder="e.g. Intro to Biology"
                         disabled={isGenerating}
                         autoFocus
                       />
                     </div>
                     <div>
                       <label className="block text-xs font-semibold text-content-main mb-1">Add details or paste text</label>
                       <textarea 
                         value={aiPrompt}
                         onChange={e => setAiPrompt(e.target.value)}
                         className="w-full bg-surface-base border border-outline-strong rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none text-content-main min-h-[80px]"
                         placeholder="Paste your notes or describe briefly what to cover..."
                         disabled={isGenerating}
                       />
                     </div>
                     
                     <div className="bg-surface-base border border-outline-subtle p-4 rounded-xl">
                       <label className="block text-xs font-semibold text-content-main flex justify-between items-center mb-3">
                         <span>Number of Cards to Generate</span>
                         <span className="text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-md font-bold">{quantity}</span>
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
                       <div className="flex justify-between text-[10px] text-content-muted mt-1.5 font-medium px-1">
                         <span>1</span>
                         <span>50</span>
                       </div>
                     </div>
                     
                     <div className="bg-surface-base border border-outline-strong rounded-xl p-4 border-dashed relative overflow-hidden transition hover:bg-overlay-base">
                       <label className="block text-xs font-semibold text-content-main mb-2">
                         Upload a Document (Image/PDF/Word) (Optional)
                       </label>
                       {aiFilePreview ? (
                         <div className="rounded-lg overflow-hidden border border-outline-strong bg-white/5 relative inline-block group">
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
                             <Library size={20} />
                           </div>
                           <p className="text-sm font-medium text-violet-400">Tap to upload a file</p>
                           <p className="text-xs text-content-subtle mt-1 px-4">Extract knowledge right from your notes</p>
                         </div>
                       )}
                     </div>
  
                     <div className="pt-2">
                       <button 
                         type="submit" 
                         disabled={!newTitle.trim() || (!aiPrompt.trim() && !aiFile) || isGenerating}
                         className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50 disabled:from-overlay-strong disabled:to-overlay-strong disabled:text-content-subtle disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all shadow-xl shadow-fuchsia-500/20 flex items-center justify-center gap-2 transform active:scale-[0.98]"
                       >
                         {isGenerating ? (
                           <><Loader2 size={18} className="animate-spin" /> Working magic...</>
                         ) : (
                           <><Sparkles size={18} /> Generate Deck</>
                         )}
                       </button>
                     </div>
                  </form>
                </div>
              )}

              {activeTab === 'import' && (
                <div className="space-y-4">
                  <p className="text-sm text-content-subtle">Already have flashcards? Paste a JSON array to import them instantly.</p>
                  <form onSubmit={handleImportJson} className="space-y-4">
                    <div>
                       <label className="block text-xs font-semibold text-content-main mb-1">Deck Title <span className="text-content-muted font-normal text-[10px] uppercase ml-1">(Optional if included in JSON)</span></label>
                       <input 
                         type="text" 
                         value={newTitle}
                         onChange={e => setNewTitle(e.target.value)}
                         className="w-full bg-surface-base border border-outline-strong rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-content-main font-medium shadow-sm"
                         placeholder="e.g. My Imported Collection"
                       />
                    </div>
                    <div>
                       <label className="block text-xs font-semibold text-content-main mb-1">Paste JSON Data</label>
                       <div className="relative">
                         <textarea 
                           value={importJson}
                           onChange={e => setImportJson(e.target.value)}
                           className="w-full bg-surface-base border border-outline-strong rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-violet-500/50 resize-none font-mono text-xs text-content-main h-40 shadow-inner"
                           placeholder='[&#10;  {&#10;    "front": "What is x?",&#10;    "back": "y"&#10;  }&#10;]'
                         />
                         <div className="absolute top-2 right-2 flex bg-overlay-base rounded border border-outline-subtle overflow-hidden pointer-events-none opacity-50">
                           <span className="px-2 py-0.5 text-[10px] uppercase font-bold text-content-muted bg-surface-card">JSON</span>
                         </div>
                       </div>
                    </div>
                    <div className="pt-2">
                       <button 
                         type="submit" 
                         disabled={!importJson.trim()}
                         className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition shadow-lg shadow-blue-500/20"
                       >
                         Import JSON
                       </button>
                     </div>
                  </form>
                </div>
              )}

              {activeTab === 'prompt' && (
                <div className="space-y-4">
                  <p className="text-sm text-content-subtle">
                    Generate a prompt to copy and paste into tools like ChatGPT, Claude, or Gemini. The AI will output a JSON array you can easily import here.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                       <label className="block text-xs font-semibold text-content-main mb-1">Decks</label>
                       <input 
                         type="number"
                         min="1"
                         max="10"
                         value={promptDecksCount}
                         onChange={e => setPromptDecksCount(parseInt(e.target.value) || 1)}
                         className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-content-main font-medium shadow-sm"
                       />
                    </div>
                    <div>
                       <label className="block text-xs font-semibold text-content-main mb-1">Cards per Deck</label>
                       <input 
                         type="number" 
                         min="1"
                         max="100"
                         value={promptCardsCount}
                         onChange={e => setPromptCardsCount(parseInt(e.target.value) || 1)}
                         className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-content-main font-medium shadow-sm"
                       />
                    </div>
                  </div>

                  <div>
                     <label className="block text-xs font-semibold text-content-main mb-1">Topic / Instructions (Optional)</label>
                     <input 
                       type="text" 
                       value={promptTopic}
                       onChange={e => setPromptTopic(e.target.value)}
                       className="w-full bg-surface-base border border-outline-strong rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-violet-500/50 text-content-main font-medium shadow-sm"
                       placeholder="e.g. SAT Math Formulas"
                     />
                  </div>

                  <div>
                     <label className="block text-xs font-semibold text-content-main mb-1">Generated Prompt</label>
                     <div className="relative">
                       <textarea 
                         readOnly
                         value={generatedPrompt}
                         className="w-full bg-surface-base border border-outline-strong rounded-xl p-3.5 focus:outline-none resize-none font-mono text-xs text-content-main h-48 shadow-inner select-all"
                       />
                       <button
                         onClick={(e) => {
                           e.preventDefault();
                           navigator.clipboard.writeText(generatedPrompt).then(() => {
                             Haptics.notification({ type: NotificationType.Success }).catch(() => {});
                             alert("Prompt copied to clipboard!");
                           }).catch(() => {
                             alert("Failed to copy prompt.");
                           });
                         }}
                         className="absolute top-2 right-2 bg-pink-600 hover:bg-pink-500 text-white p-2 rounded-lg shadow-md transition-colors"
                         title="Copy Prompt"
                       >
                         <Copy size={16} />
                       </button>
                     </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {decks.length === 0 ? (
        <div className="flex-1 flex items-center justify-center -mt-10">
          <EmptyState 
            icon={Library} 
            title={t('decks.emptyState')} 
            subtitle={t('decks.emptyStateSub')} 
            actionLabel={t('decks.createDeck')} 
            onAction={() => setIsAdding(true)} 
          />
        </div>
      ) : filteredDecks.length === 0 ? (
         <div className="text-center py-12 text-content-subtle">
           No decks found matching "{searchQuery}"
         </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 overflow-y-auto pb-6">
          {filteredDecks.map(deck => (
            <DeckCard 
              key={deck.id}
              deck={deck}
              cardCount={deck.cards.length}
              dueCount={deck.cards.filter(c => !c.nextReview || c.nextReview <= Date.now()).length}
              onPress={() => navigate(`/decks/${deck.id}`)}
              onStudy={() => navigate(`/study/${deck.id}`)}
              color="#8b5cf6"
            />
          ))}
        </div>
      )}
    </div>
  );
}
