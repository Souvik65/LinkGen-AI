import React, { useState } from 'react';
import { LinkedInPost } from '../types';

interface PostDisplayProps {
  post: LinkedInPost;
}

export const PostDisplay: React.FC<PostDisplayProps> = ({ post }) => {
  const [copied, setCopied] = useState(false);

  const fullText = `${post.body}\n\n${post.hashtags.join(' ')}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
        <div className="flex items-center gap-2">
           <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-linkedin-600 font-bold text-xs">Li</span>
           </div>
           <span className="text-sm font-medium text-slate-600">Post Preview</span>
        </div>
        <button
          onClick={handleCopy}
          className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
            copied 
              ? 'bg-green-100 text-green-700' 
              : 'bg-linkedin-50 text-linkedin-700 hover:bg-linkedin-100'
          }`}
        >
          {copied ? 'Copied to Clipboard!' : 'Copy Text'}
        </button>
      </div>

      {/* Content */}
      <div className="p-6 text-slate-800 whitespace-pre-wrap font-sans text-base leading-relaxed">
        <p className="mb-4 text-slate-700">{post.body}</p>
        <p className="text-linkedin-600 font-medium mt-4">
          {post.hashtags.map(tag => `${tag} `)}
        </p>
      </div>
      
      {/* Sources / Grounding */}
      {post.groundingUrls && post.groundingUrls.length > 0 && (
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-100">
           <p className="text-xs text-slate-400 font-medium mb-1 uppercase tracking-wider">Sources & Context</p>
           <ul className="space-y-1">
             {post.groundingUrls.map((url, idx) => (
               <li key={idx}>
                 <a href={url.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-linkedin-500 hover:underline truncate block">
                   {url.title || url.uri}
                 </a>
               </li>
             ))}
           </ul>
        </div>
      )}
    </div>
  );
};