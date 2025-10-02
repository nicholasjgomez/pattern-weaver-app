import React, { useState } from 'react';
import UploadScreen from './UploadScreen';
import EditorScreen from './EditorScreen';

const CreatorStudio: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleImageUpload = (file: File) => {
    setImageFile(file);
  };

  const handleStartOver = () => {
    setImageFile(null);
  };

  return (
    <div>
      {!imageFile ? (
        <UploadScreen onImageUpload={handleImageUpload} />
      ) : (
        <EditorScreen imageFile={imageFile} onStartOver={handleStartOver} />
      )}
    </div>
  );
};

export default CreatorStudio;
