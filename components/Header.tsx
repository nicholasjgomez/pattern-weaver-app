import React from 'react';
import { SettingsIcon, StitchIcon } from './Icons';
import { Page } from '../App';

interface HeaderProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
}

const Header: React.FC<HeaderProps> = ({ activePage, onNavigate }) => {
  return (
    <header className="sticky top-0 z-30 w-full bg-white/80 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Site branding */}
          <div className="flex-shrink-0 mr-4">
            <button onClick={() => onNavigate('home')} className="flex items-center gap-2 text-slate-800 hover:text-sky-500 transition-colors">
              <StitchIcon className="w-8 h-8 text-sky-500" />
              <span className="text-xl font-bold">Pattern Weaver</span>
            </button>
          </div>

          {/* Site navigation */}
          <nav className="flex items-center space-x-6">
            <NavLink
              label="Home"
              isActive={activePage === 'home'}
              onClick={() => onNavigate('home')}
            />
            <NavLink
              label="Creator Studio"
              isActive={activePage === 'creator'}
              onClick={() => onNavigate('creator')}
            />
            <button
              onClick={() => onNavigate('settings')}
              className={`p-2 rounded-full transition-colors ${
                activePage === 'settings' ? 'bg-slate-200 text-slate-800' : 'text-slate-500 hover:bg-slate-100'
              }`}
              aria-label="Settings"
            >
              <SettingsIcon active={activePage === 'settings'} className="w-6 h-6" />
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
};

interface NavLinkProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

const NavLink: React.FC<NavLinkProps> = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`hidden sm:inline-block text-sm font-semibold transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-sky-500 after:transition-transform after:duration-300 after:ease-out ${
      isActive ? 'text-sky-500 after:scale-x-100' : 'text-slate-600 hover:text-sky-500 after:scale-x-0'
    }`}
  >
    {label}
  </button>
);

export default Header;
