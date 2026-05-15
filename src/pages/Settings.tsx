import { Sun, Moon, Laptop, Languages, Bell, Info, Check, Volume2, Sparkles, Trash2 } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { YLogo } from '../components/YLogo';
import { useTranslation } from '../hooks/useTranslation';

export function SettingsConfig() {
  const { settings, updateSettings } = useSettings();
  const { t } = useTranslation();

  return (
    <div className="p-6 pb-24">
      <header className="mb-8 flex items-center gap-4">
        <YLogo size={48} animated={false} />
        <div>
          <h1 className="text-2xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-br from-violet-600 to-fuchsia-500">Flashy</h1>
          <p className="text-content-subtle text-sm">Your smart flashcard app</p>
        </div>
      </header>

      <div className="space-y-8">
        <section>
          <h2 className="text-xs font-bold text-content-subtle tracking-wider uppercase mb-3 px-2">{t('settings.appearance')}</h2>
          <div className="bg-surface-card border border-outline-subtle rounded-2xl overflow-hidden shadow-xl">
            <div 
              onClick={() => updateSettings({ theme: 'dark' })} 
              className={`p-4 flex justify-between items-center border-b border-outline-subtle cursor-pointer ${settings.theme === 'dark' ? 'bg-overlay-base' : ''}`}
            >
              <div className="flex items-center gap-3 text-content-main">
                <Moon size={20} className="text-indigo-400" />
                <span className="font-medium">{t('settings.dark')}</span>
              </div>
              {settings.theme === 'dark' ? (
                <div className="w-5 h-5 rounded-full bg-violet-500 text-content-main flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
              )}
            </div>
            
            <div 
              onClick={() => updateSettings({ theme: 'light' })} 
              className={`p-4 flex justify-between items-center border-b border-outline-subtle cursor-pointer ${settings.theme === 'light' ? 'bg-overlay-base' : ''}`}
            >
              <div className="flex items-center gap-3 text-content-main">
                <Sun size={20} className={settings.theme === 'light' ? 'text-amber-400' : 'text-content-subtle'} />
                <span className="font-medium">{t('settings.light')}</span>
              </div>
              {settings.theme === 'light' ? (
                <div className="w-5 h-5 rounded-full bg-violet-500 text-content-main flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
              )}
            </div>

            <div 
              onClick={() => updateSettings({ theme: 'system' })} 
              className={`p-4 flex justify-between items-center cursor-pointer ${settings.theme === 'system' ? 'bg-overlay-base' : ''}`}
            >
              <div className="flex items-center gap-3 text-content-main">
                <Laptop size={20} className={settings.theme === 'system' ? 'text-sky-400' : 'text-content-subtle'} />
                <span className="font-medium">{t('settings.system')}</span>
              </div>
              {settings.theme === 'system' ? (
                <div className="w-5 h-5 rounded-full bg-violet-500 text-content-main flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
              )}
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-bold text-content-subtle tracking-wider uppercase mb-3 px-2">{t('settings.language')}</h2>
          <div className="bg-surface-card border border-outline-subtle rounded-2xl overflow-hidden shadow-xl">
            <div 
              onClick={() => updateSettings({ language: 'en' })}
              className={`p-4 flex justify-between items-center border-b border-outline-subtle cursor-pointer ${settings.language === 'en' ? 'bg-overlay-base' : ''}`}
            >
               <div className="flex items-center gap-3 text-content-main">
                <Languages size={20} className={settings.language === 'en' ? 'text-sky-400' : 'text-content-subtle'} />
                <span className="font-medium">{t('settings.english')}</span>
              </div>
              {settings.language === 'en' ? (
                <div className="w-5 h-5 rounded-full bg-cyan-500 text-content-main flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
              )}
            </div>
            <div 
               onClick={() => updateSettings({ language: 'ar' })}
               className={`p-4 flex justify-between items-center cursor-pointer ${settings.language === 'ar' ? 'bg-overlay-base' : ''}`}
            >
               <div className="flex items-center gap-3 text-content-main">
                <Languages size={20} className={settings.language === 'ar' ? 'text-pink-400' : 'text-content-subtle'} />
                <span className="font-medium">{t('settings.arabic')}</span>
              </div>
              {settings.language === 'ar' ? (
                <div className="w-5 h-5 rounded-full bg-pink-500 text-content-main flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-slate-600" />
              )}
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-bold text-content-subtle tracking-wider uppercase mb-3 px-2">{t('settings.notifications')}</h2>
          <div className="bg-surface-card border border-outline-subtle rounded-2xl overflow-hidden shadow-xl">
            <div className="p-4 flex justify-between items-center border-b border-outline-subtle">
              <div className="flex items-center gap-3 text-content-main">
                <Bell size={20} className={settings.dailyReminder ? 'text-emerald-400' : 'text-content-subtle'} />
                <span className="font-medium">{t('settings.dailyReminder')}</span>
              </div>
              <div 
                onClick={() => updateSettings({ dailyReminder: !settings.dailyReminder })}
                className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors cursor-pointer ${settings.dailyReminder ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'}`}
              >
                <div className="w-4 h-4 bg-content-main rounded-full shadow-sm" />
              </div>
            </div>

            <div className="p-4 flex justify-between items-center">
              <div className="flex items-center gap-3 text-content-main">
                <Volume2 size={20} className={settings.soundEffects !== false ? 'text-sky-400' : 'text-content-subtle'} />
                <span className="font-medium">{t('settings.soundEffects')}</span>
              </div>
              <div 
                onClick={() => {
                  const newState = settings.soundEffects === false ? true : false;
                  updateSettings({ soundEffects: newState });
                }}
                className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors cursor-pointer ${settings.soundEffects !== false ? 'bg-emerald-500 justify-end' : 'bg-slate-600 justify-start'}`}
              >
                <div className="w-4 h-4 bg-content-main rounded-full shadow-sm" />
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-bold text-content-subtle tracking-wider uppercase mb-3 px-2">Magic AI</h2>
          <div className="bg-surface-card border border-outline-subtle rounded-2xl overflow-hidden shadow-xl p-4">
            <div className="flex items-center gap-3 text-content-main mb-3">
              <Sparkles size={20} className="text-fuchsia-400" />
              <span className="font-medium">{t('settings.aiApiKey')}</span>
            </div>
            <p className="text-xs text-content-subtle mb-4 leading-relaxed">
              {t('settings.aiApiKeySub')}
            </p>
            <input 
              type="password" 
              placeholder="AIzaSy..." 
              value={settings.geminiApiKey || ''}
              onChange={(e) => updateSettings({ geminiApiKey: e.target.value.trim() })}
              className="w-full bg-surface-base border border-outline-strong rounded-xl px-4 py-3 text-content-main placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-fuchsia-500/50"
            />
          </div>
        </section>

        <section>
          <h2 className="text-xs font-bold text-content-subtle tracking-wider uppercase mb-3 px-2">About</h2>
          <div className="bg-surface-card border border-outline-subtle rounded-2xl overflow-hidden shadow-xl p-4 flex justify-between items-center">
            <div className="flex items-center gap-3 text-content-main">
              <Info size={20} className="text-fuchsia-400" />
              <span className="font-medium">Version</span>
            </div>
            <span className="text-content-subtle font-medium">1.0.0</span>
          </div>
        </section>
      </div>
    </div>
  );
}
