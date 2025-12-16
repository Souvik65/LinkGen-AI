import React, { useState } from 'react';
import { ImageConcept } from '../types';
import { generateImageFromPrompt } from '../services/geminiService';
import { LoadingSpinner } from './LoadingSpinner';

interface ImageConceptCardProps {
  concept: ImageConcept;
}

export const ImageConceptCard: React.FC<ImageConceptCardProps> = ({ concept }) => {
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const base64Image = await generateImageFromPrompt(concept.visualPrompt);
      setGeneratedImage(base64Image);
    } catch (err) {
      setError("Failed to generate image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Generated Image Preview or Placeholder */}
      <div className="aspect-square bg-slate-50 relative border-b border-slate-100">
        {generatedImage ? (
          <img 
            src={generatedImage} 
            alt={concept.title} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-400">
            {loading ? (
              <LoadingSpinner />
            ) : (
              <div className="text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-sm font-medium">Concept Visualization</span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-semibold text-slate-800 text-sm">{concept.title}</h4>
        </div>
        
        <p className="text-xs text-slate-500 mb-3">{concept.description}</p>
        
        <div className="bg-slate-50 p-2 rounded text-[10px] text-slate-400 font-mono mb-4 leading-relaxed truncate hover:whitespace-normal hover:text-clip">
          {concept.visualPrompt}
        </div>

        {!generatedImage && (
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-2 px-3 bg-white border border-linkedin-500 text-linkedin-600 hover:bg-linkedin-50 text-xs font-semibold rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? 'Designing...' : 'Visualize with Gemini'}
          </button>
        )}

        {generatedImage && (
          <a
            href={generatedImage}
            download={`linkedin-concept-${concept.id}.png`}
            className="block w-full text-center py-2 px-3 bg-linkedin-600 hover:bg-linkedin-700 text-white text-xs font-semibold rounded transition-colors"
          >
            Download Image
          </a>
        )}

        {error && <p className="text-red-500 text-xs mt-2 text-center">{error}</p>}
      </div>
    </div>
  );
};
