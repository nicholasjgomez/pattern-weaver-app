import React from 'react';
import { BackIcon } from './Icons';

interface TermsOfServiceScreenProps {
  onBack: () => void;
}

const TermsOfServiceScreen: React.FC<TermsOfServiceScreenProps> = ({ onBack }) => {
  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 font-semibold mb-6">
            <BackIcon />
            <span>Back</span>
      </button>
      <div className="flex flex-col space-y-4 text-slate-700 leading-relaxed bg-white p-8 rounded-lg border border-slate-200">
        <h1 className="text-3xl font-bold text-slate-800 border-b pb-4 mb-2">Terms of Service</h1>
        <p><strong>Last Updated: [Date]</strong></p>

        <p>This is a placeholder for your application's Terms of Service. This agreement sets the rules for using your app.</p>

        <h2 className="text-xl font-semibold pt-4">1. Acceptance of Terms</h2>
        <p>By accessing or using our service, you agree to be bound by these Terms. If you disagree with any part of the terms, then you may not access the service.</p>

        <h2 className="text-xl font-semibold pt-4">2. User Content</h2>
        <p>You are responsible for the content that you upload to the service, including its legality, reliability, and appropriateness. You retain any and all of your rights to any content you submit.</p>

        <h2 className="text-xl font-semibold pt-4">3. Prohibited Uses</h2>
        <p>You may not use the service for any illegal or unauthorized purpose. You agree to comply with all laws, rules, and regulations applicable to your use of the service.</p>
        
        <h2 className="text-xl font-semibold pt-4">4. Termination</h2>
        <p>We may terminate or suspend your access to our service immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.</p>

        <p className="pt-4">Please replace this placeholder text with your own comprehensive Terms of Service.</p>
      </div>
    </div>
  );
};

export default TermsOfServiceScreen;
