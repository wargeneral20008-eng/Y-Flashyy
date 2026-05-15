import { Search, XCircle } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onChangeText, placeholder = "Search..." }: SearchBarProps) {
  return (
    <div className="relative flex items-center w-full bg-surface-card border border-outline-subtle rounded-xl h-11 px-3 focus-within:border-violet-500/50 focus-within:ring-1 focus-within:ring-violet-500/50 transition-all">
      <Search size={18} className="text-content-subtle mr-2 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChangeText(e.target.value)}
        placeholder={placeholder}
        className="flex-1 bg-transparent text-content-main placeholder-slate-500 outline-none text-[15px]"
      />
      {value.length > 0 && (
        <button 
          onClick={() => onChangeText("")} 
          className="p-1 shrink-0 text-content-subtle hover:text-content-muted transition-colors"
        >
          <XCircle size={18} />
        </button>
      )}
    </div>
  );
}
