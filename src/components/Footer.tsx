import React from 'react';
import { Page } from '../App';
import { StitchIcon } from './Icons';

interface FooterProps {
    onNavigate: (page: Page) => void;
}

const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-white border-t border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="md:flex md:items-center md:justify-between">
            <div className="flex items-center justify-center md:justify-start mb-4 md:mb-0">
                 <StitchIcon className="w-8 h-8 text-sky-500" />
                 <span className="text-lg font-bold ml-2">Pattern Weaver</span>
            </div>
          <div className="text-sm text-slate-500 text-center md:text-left mb-4 md:mb-0">
            &copy; {new Date().getFullYear()} Pattern Weaver. All rights reserved.
          </div>
          <nav className="flex justify-center space-x-6">
            <button onClick={() => onNavigate('privacyPolicy')} className="text-sm text-slate-500 hover:text-sky-500 transition-colors">Privacy Policy</button>
            <button onClick={() => onNavigate('termsOfService')} className="text-sm text-slate-500 hover:text-sky-500 transition-colors">Terms of Service</button>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
