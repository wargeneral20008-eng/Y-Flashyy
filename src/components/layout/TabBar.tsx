import { PiHouseFill, PiHouseLight, PiCardsFill, PiCardsLight, PiBookOpenTextFill, PiBookOpenTextLight, PiChartBarFill, PiChartBarLight, PiGearFill, PiGearLight } from 'react-icons/pi';
import { NavLink } from 'react-router-dom';
import { sounds } from '../../lib/sounds';
import { useTranslation } from '../../hooks/useTranslation';

export function TabBar() {
  const { t } = useTranslation();
  return (
    <nav className="fixed bottom-0 w-full bg-surface-base/95 backdrop-blur-md border-t border-outline-subtle z-50">
      <div className="max-w-md mx-auto flex justify-between items-center px-6 py-3">
        <NavItem to="/" iconActive={PiHouseFill} iconInactive={PiHouseLight} label={t('nav.home')} />
        <NavItem to="/decks" iconActive={PiCardsFill} iconInactive={PiCardsLight} label={t('nav.decks')} />
        <NavItem to="/study" iconActive={PiBookOpenTextFill} iconInactive={PiBookOpenTextLight} label={t('nav.study')} />
        <NavItem to="/stats" iconActive={PiChartBarFill} iconInactive={PiChartBarLight} label={t('nav.stats')} />
        <NavItem to="/settings" iconActive={PiGearFill} iconInactive={PiGearLight} label={t('nav.settings')} />
      </div>
    </nav>
  );
}

function NavItem({ to, iconActive: IconActive, iconInactive: IconInactive, label }: { to: string, iconActive: any, iconInactive: any, label: string }) {
  return (
    <NavLink 
      to={to}
      onClick={() => sounds.playTap()}
      className={({ isActive }) => `flex flex-col items-center justify-center space-y-1 w-12 transition-colors duration-300 ${
        isActive ? 'text-violet-500 dark:text-violet-400' : 'text-content-subtle hover:text-content-muted'
      }`}
    >
      {({ isActive }) => (
        <>
          {isActive ? <IconActive size={24} /> : <IconInactive size={24} />}
          <span className="text-[10px] font-bold">{label}</span>
        </>
      )}
    </NavLink>
  );
}
