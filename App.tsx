
import React, { useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomeScreen from './components/HomeScreen';
import CreatorStudio from './components/CreatorStudio';
import SettingsScreen from './components/SettingsScreen';
import PrivacyPolicyScreen from './components/PrivacyPolicyScreen';
import TermsOfServiceScreen from './components/TermsOfServiceScreen';
import { SavedPattern } from './types';

export type Page = 'home' | 'creator' | 'settings' | 'privacyPolicy' | 'termsOfService';

const App: React.FC = () => {
  const [page, setPage] = useState<Page>('home');
  const [previousPage, setPreviousPage] = useState<Page>('home');

  const navigateTo = (targetPage: Page) => {
    setPreviousPage(page);
    setPage(targetPage);
    window.scrollTo(0, 0); // Scroll to top on page change
  };

  const handleBack = () => {
    navigateTo(previousPage);
  }

  const renderPage = () => {
    switch (page) {
      case 'home':
        return <HomeScreen onNavigate={navigateTo} />;
      case 'creator':
        return <CreatorStudio />;
      case 'settings':
        // FIX: Pass onBack prop to SettingsScreen
        return <SettingsScreen onNavigate={navigateTo} onBack={handleBack} />;
      case 'privacyPolicy':
        // FIX: Pass onBack prop to PrivacyPolicyScreen
        return <PrivacyPolicyScreen onBack={handleBack} />;
      case 'termsOfService':
        // FIX: Pass onBack prop to TermsOfServiceScreen
        return <TermsOfServiceScreen onBack={handleBack} />;
      default:
        return <HomeScreen onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans antialiased text-slate-800 bg-slate-50">
      <Header activePage={page} onNavigate={navigateTo} />
      <main className="flex-grow w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderPage()}
      </main>
      <Footer onNavigate={navigateTo} />
    </div>
  );
};

export default App;