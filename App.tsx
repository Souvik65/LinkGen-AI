import React, { useState, useRef } from 'react';
import { refactorLinkedInPost, generateSimilarImages } from './services/geminiService';
import { LinkedInPost, GenerationStatus } from './types';
import { PostDisplay } from './components/PostDisplay';

const App: React.FC = () => {
  // Input State
  const [draft, setDraft] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Output State
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [generatedPosts, setGeneratedPosts] = useState<LinkedInPost[]>([]);
  const [activePostIndex, setActivePostIndex] = useState(0);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    
    setStatus(GenerationStatus.LOADING);
    setGeneratedPosts([]);
    setGeneratedImages([]);
    setActivePostIndex(0);
    setError(null);

    try {
      let posts: LinkedInPost[];
      let images: string[] = [];

      if (selectedImage) {
        // Parallel execution if image exists
        const [p, i] = await Promise.all([
          refactorLinkedInPost(draft, selectedImage),
          generateSimilarImages(selectedImage)
        ]);
        posts = p;
        images = i;
      } else {
        // Only refactor text if no image
        posts = await refactorLinkedInPost(draft, null);
      }

      setGeneratedPosts(posts);
      setGeneratedImages(images);
      setStatus(GenerationStatus.SUCCESS);
    } catch (err: any) {
      console.error(err);
      setError("Failed to process your request. Please try again.");
      setStatus(GenerationStatus.ERROR);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-linkedin-200">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="bg-linkedin-600 text-white p-1.5 rounded-md">
                 <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-800">LinkGen<span className="text-linkedin-600">AI</span></span>
            </div>
            <div className="flex items-center gap-4">
               <span className="text-xs font-medium px-2 py-1 bg-gradient-to-r from-blue-50 to-cyan-50 text-blue-700 rounded border border-blue-100">
                 Gemini 3 Pro + Flash
               </span>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 sticky top-24">
              <h1 className="text-2xl font-bold mb-2">Content Refactor</h1>
              <p className="text-slate-500 mb-6 text-sm">
                Paste your draft. Optionally upload a reference image to generate variations.
              </p>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Image Upload */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Reference Image (Optional)</label>
                    <div 
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-lg p-4 cursor-pointer transition-colors text-center ${selectedImage ? 'border-linkedin-400 bg-linkedin-50' : 'border-slate-300 hover:border-linkedin-400 hover:bg-slate-50'}`}
                    >
                        <input 
                            type="file" 
                            ref={fileInputRef}
                            className="hidden" 
                            accept="image/*"
                            onChange={handleImageUpload}
                        />
                        
                        {selectedImage ? (
                            <div className="relative">
                                <img src={selectedImage} alt="Preview" className="max-h-48 mx-auto rounded shadow-sm" />
                                <button 
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }}
                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600"
                                >
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                        ) : (
                            <div className="py-4">
                                <svg className="mx-auto h-10 w-10 text-slate-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                                    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                <p className="mt-1 text-xs text-slate-500">Click to upload reference image</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Draft Input */}
                <div>
                  <label htmlFor="draft" className="block text-sm font-medium text-slate-700 mb-2">
                    Your Draft Post
                  </label>
                  <textarea
                    id="draft"
                    rows={6}
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-linkedin-500 focus:border-linkedin-500 transition-colors text-sm resize-none"
                    placeholder="Paste your rough draft here..."
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={status === GenerationStatus.LOADING || !draft.trim()}
                  className="w-full bg-linkedin-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-linkedin-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-linkedin-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-linkedin-200"
                >
                  {status === GenerationStatus.LOADING ? (
                    <span className="flex items-center justify-center gap-2">
                      <LoadingIcon />
                      Processing...
                    </span>
                  ) : (
                    "Refactor & Generate"
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7">
            {status === GenerationStatus.IDLE && (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl p-12 bg-slate-50/50 min-h-[400px]">
                <svg className="w-16 h-16 mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                <p className="text-lg font-medium">Ready to Upgrade Your Post?</p>
                <p className="text-sm">Paste your draft to see the magic.</p>
              </div>
            )}

            {status === GenerationStatus.LOADING && (
              <div className="space-y-6">
                  <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm animate-pulse">
                      <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
                      <div className="h-32 bg-slate-200 rounded w-full mb-4"></div>
                      <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                  </div>
                  {selectedImage && (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="aspect-square bg-slate-200 rounded-xl animate-pulse"></div>
                        <div className="aspect-square bg-slate-200 rounded-xl animate-pulse"></div>
                    </div>
                  )}
              </div>
            )}

            {status === GenerationStatus.ERROR && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl text-center">
                <p>{error}</p>
                <button 
                  onClick={() => setStatus(GenerationStatus.IDLE)}
                  className="mt-4 text-sm font-semibold underline hover:text-red-800"
                >
                  Try Again
                </button>
              </div>
            )}

            {status === GenerationStatus.SUCCESS && generatedPosts.length > 0 && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                
                {/* 1. Refactored Text - Tabbed Interface */}
                <div>
                   <div className="flex items-center justify-between mb-4">
                       <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                         <span className="bg-linkedin-100 text-linkedin-700 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                         Optimized Posts
                       </h2>
                       <div className="flex gap-2 bg-slate-100 p-1 rounded-lg">
                           {generatedPosts.map((post, idx) => (
                               <button
                                   key={idx}
                                   onClick={() => setActivePostIndex(idx)}
                                   className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                                       activePostIndex === idx 
                                       ? 'bg-white text-linkedin-700 shadow-sm' 
                                       : 'text-slate-500 hover:text-slate-700'
                                   }`}
                               >
                                   {post.variantLabel || `Option ${idx + 1}`}
                               </button>
                           ))}
                       </div>
                   </div>
                   
                   <div className="transition-all duration-300">
                        <PostDisplay post={generatedPosts[activePostIndex]} />
                   </div>
                </div>

                {/* 2. Generated Images */}
                {generatedImages.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                      <span className="bg-linkedin-100 text-linkedin-700 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                      Image Concepts
                    </h2>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {generatedImages.map((imgUrl, idx) => (
                            <div key={idx} className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm group">
                                <div className="relative overflow-hidden rounded-lg">
                                    <img src={imgUrl} alt={`Generated Variation ${idx + 1}`} className="w-full h-auto object-cover aspect-square transition-transform duration-500 group-hover:scale-105" />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                        <a 
                                            href={imgUrl} 
                                            download={`linkedin-gen-${idx}.png`}
                                            className="bg-white text-slate-900 px-4 py-2 rounded-full text-xs font-bold hover:bg-slate-100 transition-colors shadow-lg"
                                        >
                                            Download
                                        </a>
                                    </div>
                                    <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[10px] px-2 py-1 rounded">
                                        Variation {idx + 1}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

const LoadingIcon = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

export default App;