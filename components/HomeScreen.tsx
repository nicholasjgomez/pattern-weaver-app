import React from 'react';
import { Page } from '../App';
import { CircleIcon, SquareIcon, DownloadIcon } from './Icons';

interface HomeScreenProps {
  onNavigate: (page: Page) => void;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  return (
    <div className="text-center">
      <div className="py-16 sm:py-24">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight">
          Transform Your Photos into{' '}
          <span className="text-sky-500">Cross-Stitch Art</span>
        </h1>
        <p className="mt-6 max-w-2xl mx-auto text-lg text-slate-600">
          Unleash your creativity. Upload any image, convert it into a beautiful silhouette pattern, and download a print-ready PDF chart in seconds.
        </p>
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => onNavigate('creator')}
            className="px-8 py-4 bg-sky-500 text-white font-bold rounded-lg shadow-lg hover:bg-sky-600 transition-transform hover:scale-105"
          >
            Create Your First Pattern
          </button>
        </div>
      </div>
      
      <div className="py-16 sm:py-24 bg-white rounded-xl border border-slate-200">
        <h2 className="text-3xl font-bold text-slate-800 mb-12">Features at a Glance</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 px-8">
          <Feature
            icon={<CircleIcon className="w-10 h-10 text-sky-500" />}
            title="Instant Silhouette"
            description="Our smart algorithm converts any image into a clean, stitchable silhouette. Adjust the threshold to capture the perfect level of detail."
          />
          <Feature
            icon={<SquareIcon className="w-10 h-10 text-sky-500" />}
            title="Customize Your Pattern"
            description="Choose your fill style, select from classic DMC thread colors, and add a clean outline to make the design uniquely yours."
          />
           <Feature
            icon={<DownloadIcon className="w-10 h-10 text-sky-500" />}
            title="Print-Ready Downloads"
            description="Download your final pattern as a high-quality PDF with a counting grid and AI-generated instructions, or as a scalable SVG file."
          />
        </div>
      </div>
    </div>
  );
};

interface FeatureProps {
    icon: React.ReactNode;
    title: string;
    description: string;
}

const Feature: React.FC<FeatureProps> = ({ icon, title, description }) => (
    <div className="flex flex-col items-center">
        <div className="flex items-center justify-center h-20 w-20 rounded-full bg-sky-100 mb-4">
            {icon}
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">{title}</h3>
        <p className="text-slate-600">{description}</p>
    </div>
)

export default HomeScreen;
