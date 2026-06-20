import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  BookOpen, 
  Upload, 
  X, 
  Copy, 
  ArrowLeft, 
  FileText, 
  Image as ImageIcon 
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import gsap from 'gsap';

import ThreeBackdrop from './components/ThreeBackdrop';
import CosmicLoader from './components/CosmicLoader';
import DreamVault from './components/DreamVault';

import { analyzeDream } from './utils/GeminiClient';
import { exportToPDF, downloadDreamCardPNG, copyAnalysisToClipboard } from './utils/ExportUtils';

// Helper to resize uploaded images client-side to keep localstorage lightweight
function resizeUploadedImage(file, maxWidth = 300, maxHeight = 300) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        
        if (w > h) {
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
        } else {
          if (h > maxHeight) {
            w = Math.round((w * maxHeight) / h);
            h = maxHeight;
          }
        }
        
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL(file.type || 'image/jpeg', 0.7));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function App() {
  // App States
  const [activeView, setActiveView] = useState('input'); // 'input' | 'results'
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Drawer States
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  
  // Drag and Drop State
  const [isDragging, setIsDragging] = useState(false);
  
  // Input States
  const [dreamText, setDreamText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [resizedBase64, setResizedBase64] = useState(null);
  
  // Storage States
  const [vault, setVault] = useState([]);
  const [currentDream, setCurrentDream] = useState(null);
  const [imageError, setImageError] = useState(false);

  // Refs
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);

  // Load vault on Mount
  useEffect(() => {
    const savedVault = localStorage.getItem('DREAM_VAULT');
    if (savedVault) {
      try {
        setVault(JSON.parse(savedVault));
      } catch (e) {
        console.error("Failed to parse local storage dreams:", e);
      }
    }
  }, []);

  // GSAP Entrance Animations (Slower, elegant easing)
  useEffect(() => {
    if (activeView === 'input' && containerRef.current) {
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      
      // Stagger items using fromTo to eliminate any FOUC and ensure robust initial parameters
      tl.fromTo('.gsap-fade-in', 
        { opacity: 0, y: 25 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.15,
          duration: 1.4,
          delay: 0.15,
        }
      );
    }
  }, [activeView]);

  // Sync Vault to Local Storage
  const updateVault = (newVault) => {
    setVault(newVault);
    localStorage.setItem('DREAM_VAULT', JSON.stringify(newVault));
  };

  // Drag and Drop Handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (!file) return;

    // Validate type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error("Please upload a valid PNG, JPG, or WEBP image");
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));

    try {
      const resized = await resizeUploadedImage(file);
      setResizedBase64(resized);
    } catch (err) {
      console.error("Image resizing error:", err);
    }
  };

  // Image File Change
  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error("Please upload a valid PNG, JPG, or WEBP image");
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));

    try {
      const resized = await resizeUploadedImage(file);
      setResizedBase64(resized);
    } catch (err) {
      console.error("Image resizing error:", err);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setResizedBase64(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Generate Dream Logic
  const handleGenerate = async () => {
    if (!dreamText.trim()) {
      toast.error("Please write a description of your dream first.");
      return;
    }

    setIsLoading(true);
    setIsAnalyzing(true);
    setImageError(false);

    try {
      const result = await analyzeDream(dreamText, imageFile);
      
      let mainEmotion = "Peace";
      let maxScore = -1;
      if (result.emotions) {
        Object.entries(result.emotions).forEach(([emotion, val]) => {
          if (val > maxScore) {
            maxScore = val;
            mainEmotion = emotion;
          }
        });
      }

      const artworkUrl = `https://image.pollinations.ai/p/${encodeURIComponent(result.imagePrompt)}?width=1024&height=1024&nologo=true`;

      const dreamEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        title: result.title || "Visions of Starlight",
        story: result.story,
        symbols: result.symbols || [],
        emotions: result.emotions || { joy: 50, curiosity: 50, peace: 50, fear: 10, hope: 50, anxiety: 10 },
        positivityScore: result.positivityScore || 50,
        reflectionQuestions: result.reflectionQuestions || [],
        affirmation: result.affirmation,
        imagePrompt: result.imagePrompt,
        artworkUrl,
        uploadedImage: resizedBase64
      };

      const updated = [dreamEntry, ...vault];
      updateVault(updated);

      setCurrentDream(dreamEntry);
      setActiveView('results');
      toast.success("Visions materialized!");
    } catch (error) {
      toast.error(error.message || "The cosmic lines are tangled. Try again.");
    } finally {
      setIsLoading(false);
      setIsAnalyzing(false);
    }
  };

  // Vault Selection
  const handleSelectVaultItem = (item) => {
    setCurrentDream(item);
    setActiveView('results');
    setImageError(false);
    toast.success(`Restored: ${item.title}`);
  };

  const handleDeleteVaultItem = (id) => {
    const updated = vault.filter(item => item.id !== id);
    updateVault(updated);
    if (currentDream && currentDream.id === id) {
      setCurrentDream(null);
      setActiveView('input');
    }
  };

  // Exports
  const handleCopyAnalysis = () => {
    if (!currentDream) return;
    copyAnalysisToClipboard(currentDream);
    toast.success("Analysis copied to clipboard");
  };

  const handleDownloadPDF = () => {
    if (!currentDream) return;
    toast.promise(
      exportToPDF(currentDream),
       {
         loading: 'Crafting cosmic document...',
         success: 'PDF downloaded!',
         error: 'Failed to generate PDF',
       }
    );
  };

  const handleDownloadCard = () => {
    if (!currentDream) return;
    toast.promise(
      downloadDreamCardPNG(currentDream),
       {
         loading: 'Etching celestial card...',
         success: 'Dream card saved!',
         error: 'Failed to generate card',
       }
    );
  };

  // Reset
  const handleNewDream = () => {
    setDreamText('');
    clearImage();
    setCurrentDream(null);
    setActiveView('input');
  };

  return (
    <div className="relative min-h-screen text-slate-100 font-outfit overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      <Toaster position="top-center" toastOptions={{
        style: {
          background: 'rgba(10, 8, 32, 0.9)',
          color: '#fff',
          border: '1px solid rgba(0, 242, 254, 0.2)',
          backdropFilter: 'blur(12px)',
          fontFamily: 'Space Grotesk, sans-serif',
        }
      }} />

      {/* R3F Space Background */}
      <ThreeBackdrop isAnalyzing={isAnalyzing} />

      {/* Ambient background glows */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[600px] cosmic-radial-cyan pointer-events-none opacity-40 z-0" />
      <div className="fixed bottom-0 right-1/4 w-[700px] h-[700px] cosmic-radial-purple pointer-events-none opacity-50 z-0" />
      <div className="fixed top-1/3 right-10 w-[400px] h-[400px] cosmic-radial-pink pointer-events-none opacity-20 z-0" />

      {/* Header / Navigation */}
      <header className="relative z-35 flex items-center justify-between px-6 py-5 max-w-7xl mx-auto border-b border-white/5 backdrop-blur-xs">
        {/* Logo */}
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={handleNewDream} style={{ minHeight: '44px' }}>
          <Sparkles className="w-6 h-6 text-cyan-400 animate-pulse" />
          <h1 className="font-space text-2xl font-bold tracking-tight text-white select-none">
            DreamScape <span className="text-glow text-cyan-400 font-cormorant text-2xl font-normal italic tracking-normal lowercase">AI</span>
          </h1>
        </div>

        {/* Cinematic Subtitle */}
        <div className="hidden md:block font-cormorant italic text-xl text-purple-300 text-glow-purple select-none opacity-80">
          Where dreams unfold into stardust and stories
        </div>

        {/* Vault Trigger */}
        <button
          onClick={() => setIsVaultOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 hover:border-indigo-400 hover:bg-indigo-500/20 transition-all text-xs font-space font-bold cursor-pointer text-indigo-300 hover:text-indigo-200"
          style={{ minHeight: '44px' }}
        >
          <BookOpen className="w-4 h-4" />
          <span className="hidden sm:inline">Dream Vault</span>
          {vault.length > 0 && (
            <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-cyan-400 text-cosmic-bg text-[10px] font-bold">
              {vault.length}
            </span>
          )}
        </button>
      </header>

      {/* Main Container */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8 md:py-16 flex flex-col items-center justify-center min-h-[calc(100vh-120px)]">
        <AnimatePresence mode="wait">
          
          {/* VIEW 1: HERO & INPUT VIEW */}
          {activeView === 'input' && (
            <div ref={containerRef} className="w-full max-w-3xl flex flex-col items-center relative">
              
              {/* Faint aurora radial gradient behind hero section */}
              <div className="absolute top-[8%] left-1/2 -translate-x-1/2 w-[90%] max-w-[600px] h-[300px] bg-gradient-to-r from-purple-500/5 via-cyan-500/5 to-pink-500/5 filter blur-[100px] rounded-full pointer-events-none z-0" />
              
              {/* Hero Section */}
              <div className="text-center mb-10 md:mb-14 relative z-10">
                <span className="gsap-fade-in inline-block font-space text-xs uppercase tracking-widest text-glow text-cyan-400 font-bold bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
                  ASTRAL JOURNAL
                </span>
                
                {/* Cormorant Garamond Hero Title, clamp sizing, polished shadow */}
                <h2 className="gsap-fade-in font-cormorant text-[clamp(4.0rem,8vw,7.0rem)] font-bold italic text-white tracking-tight leading-none mt-6 mb-4 md:mb-6 hero-title-polished">
                  DreamScape AI
                </h2>
                
                {/* Tagline in Space Grotesk SemiBold with increased spacing */}
                <p className="gsap-fade-in font-space text-lg md:text-xl font-semibold text-slate-300 mt-4 md:mt-6 select-none">
                  Where Dreams Become Stories, Symbols and Wonder
                </p>
                
                {/* Decoupled from technical jargon, slate-300 for high readability contrast */}
                <p className="gsap-fade-in text-slate-300 font-outfit mt-6 md:mt-8 text-sm md:text-base max-w-lg mx-auto leading-relaxed select-none">
                  Capture the visions of your night and let DreamScape AI transform them into stories, emotions, and cinematic artwork inspired by your imagination.
                </p>
              </div>

              {/* Dream Input panel with soft glass borders */}
              <div 
                className="gsap-fade-in w-full glass-panel glass-border-glow p-6 md:p-8 rounded-2xl flex flex-col gap-6 relative z-10"
              >
                
                {/* Dream Text input */}
                <div className="flex flex-col gap-2">
                  <label htmlFor="dream-textarea" className="font-space text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Describe your dream vision
                  </label>
                  <textarea
                    id="dream-textarea"
                    value={dreamText}
                    onChange={(e) => setDreamText(e.target.value)}
                    placeholder="I dreamed I was wandering beneath silver trees while stars rained across the sky..."
                    className="w-full h-44 p-5 md:p-6 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 focus:border-cyan-400/40 focus:outline-none transition-all duration-300 resize-none font-outfit text-sm md:text-base placeholder-slate-500/70 text-slate-100 focus:ring-1 focus:ring-cyan-400/10 leading-relaxed"
                  />
                </div>

                {/* Image Upload Zone (Drag & Drop) */}
                <div className="flex flex-col gap-2">
                  <span className="font-space text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Attune a dream image (Optional)
                  </span>

                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current.click()}
                    className={`flex flex-col items-center justify-center p-6 rounded-xl cursor-pointer border border-dashed transition-all duration-300 min-h-[110px] ${
                      isDragging 
                        ? 'border-cyan-400 bg-cyan-400/10 scale-[1.01]' 
                        : 'border-white/5 bg-white/5 hover:border-cyan-400/40 hover:bg-white/10'
                    }`}
                  >
                    {!imagePreview ? (
                      <div className="flex flex-col items-center text-center">
                        <Upload className="w-5 h-5 text-slate-400 mb-2" />
                        <span className="text-xs font-space font-semibold text-slate-300">
                          Drag & Drop or click to browse
                        </span>
                        <span className="text-[9px] text-slate-500 mt-1">
                          PNG, JPG, WEBP (Downscaled locally)
                        </span>
                      </div>
                    ) : (
                      <div className="w-full flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-3">
                          <img 
                            src={imagePreview} 
                            alt="Dream sketch base" 
                            className="w-12 h-12 object-cover rounded-lg border border-white/10"
                          />
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold text-slate-200 truncate max-w-[170px] sm:max-w-[240px]">
                              {imageFile.name}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {(imageFile.size / 1024 / 1024).toFixed(2)} MB • Attuned
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={clearImage}
                          className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 cursor-pointer transition-colors"
                          style={{ minWidth: '40px', minHeight: '40px' }}
                        >
                          <X className="w-4 h-4 mx-auto" />
                        </button>
                      </div>
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageChange}
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Pill-shaped Submit Trigger in Space Grotesk Bold */}
                <button
                  onClick={handleGenerate}
                  className="w-full py-4 rounded-full font-space font-bold text-sm md:text-base text-white hover:text-cyan-200 btn-cosmic cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-cyan-400/10 group transition-all"
                  style={{ minHeight: '52px' }}
                >
                  <Sparkles className="w-5 h-5 transition-transform group-hover:rotate-12" />
                  Interpret My Dream
                </button>

              </div>
            </div>
          )}

          {/* VIEW 2: RESULTS DASHBOARD */}
          {activeView === 'results' && currentDream && (
            <motion.div
              key="results-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-6xl flex flex-col gap-6 md:gap-8"
            >
              {/* Back & Export Bar */}
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/5 pb-5">
                <button
                  onClick={handleNewDream}
                  className="flex items-center gap-2 text-sm font-space font-bold text-slate-400 hover:text-white cursor-pointer group transition-colors"
                  style={{ minHeight: '44px' }}
                >
                  <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  Interpret Another Dream
                </button>
                
                {/* Export controls with touch friendly buttons */}
                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                  <button
                    onClick={handleCopyAnalysis}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-xs font-space font-bold cursor-pointer text-slate-300 hover:text-white"
                    style={{ minHeight: '44px' }}
                  >
                    <Copy className="w-4 h-4 text-purple-400" />
                    Copy Text
                  </button>
                  <button
                    onClick={handleDownloadCard}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-xs font-space font-bold cursor-pointer text-slate-300 hover:text-white"
                    style={{ minHeight: '44px' }}
                  >
                    <ImageIcon className="w-4 h-4 text-pink-400" />
                    Save Card (PNG)
                  </button>
                  <button
                    onClick={handleDownloadPDF}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-white text-black transition-all text-xs font-space font-bold cursor-pointer hover:shadow-lg hover:shadow-cyan-400/10"
                    style={{ minHeight: '44px' }}
                  >
                    <FileText className="w-4 h-4" />
                    Download PDF Report
                  </button>
                </div>
              </div>

              {/* Title Header */}
              <div className="text-center md:text-left">
                <span className="font-space text-xs font-bold uppercase tracking-widest text-pink-400">
                  Celestial Translation
                </span>
                
                {/* Dream titles in Space Grotesk Bold */}
                <h2 className="font-space text-3xl md:text-4xl font-bold text-white mt-2 leading-snug text-glow">
                  {currentDream.title}
                </h2>
                
                <p className="text-[10px] text-slate-500 mt-2 font-space uppercase tracking-wider">
                  Decoded on {new Date(currentDream.date).toLocaleDateString()}
                </p>
              </div>

              {/* Responsive Layout Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
                
                {/* LEFT SIDE: THE CENTERPIECE ARTWORK & AFFIRMATION */}
                <div className="lg:col-span-5 flex flex-col gap-6">
                  
                  {/* Artwork Container - 1.02 Smooth Hover Scale */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="relative group overflow-hidden rounded-2xl glass-panel border border-white/10 aspect-square shadow-2xl flex items-center justify-center cursor-pointer"
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40 z-10 pointer-events-none" />
                    
                    {currentDream.artworkUrl && !imageError ? (
                      <img 
                        src={currentDream.artworkUrl} 
                        alt={currentDream.title}
                        onError={() => setImageError(true)}
                        className="w-full h-full object-cover transition-transform duration-700 md:group-hover:scale-103 z-0"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-900/60 flex flex-col items-center justify-center p-6 text-center text-slate-500">
                        <ImageIcon className="w-12 h-12 mb-3 text-slate-600 animate-pulse" />
                        <span className="text-sm font-space">Canvas Drawing Backdrop</span>
                        <span className="text-[10px] mt-1 text-slate-700">Image endpoint took too long or is unavailable. Canvas card PNG still works.</span>
                      </div>
                    )}

                    {/* Bottom Prompt Overlay */}
                    <div className="absolute bottom-0 inset-x-0 p-4 z-20 flex flex-col gap-1 backdrop-blur-xs bg-black/40 border-t border-white/5">
                      <span className="font-space text-[10px] uppercase font-bold text-pink-400 tracking-wider">
                        Dream Prompt
                      </span>
                      <p className="text-xs text-slate-300 font-outfit italic line-clamp-2 leading-relaxed pr-6">
                        "{currentDream.imagePrompt}"
                      </p>
                      
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(currentDream.imagePrompt);
                          toast.success("Prompt copied for Midjourney / Ghibli generator!");
                        }}
                        className="absolute right-3 bottom-3 p-1.5 text-slate-400 hover:text-white rounded hover:bg-white/5 transition-colors"
                        title="Copy Midjourney Prompt"
                        style={{ minWidth: '32px', minHeight: '32px' }}
                      >
                        <Copy className="w-3.5 h-3.5 mx-auto" />
                      </button>
                    </div>
                  </motion.div>

                  {/* Cosmic Affirmation - 1.02 Smooth Hover Scale */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="glass-panel glass-border-glow p-6 rounded-2xl flex flex-col gap-3 items-center text-center relative overflow-hidden cursor-pointer"
                  >
                    <div className="absolute -top-10 -left-10 w-24 h-24 cosmic-radial-cyan opacity-30" />
                    <span className="font-space text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                      Cosmic Affirmation
                    </span>
                    
                    {/* Personalized Affirmations in Rustic Roadway */}
                    <p className="font-cursive text-3xl md:text-4xl text-white leading-relaxed text-glow mt-1 px-4 max-w-md">
                      "{currentDream.affirmation}"
                    </p>
                  </motion.div>
                </div>

                {/* RIGHT SIDE: CARDS GRID (1.02 Smooth Hover Scales) */}
                <div className="lg:col-span-7 flex flex-col gap-6">
                  
                  {/* Story Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="glass-panel p-6 md:p-7 rounded-2xl flex flex-col gap-4 border border-white/5 cursor-pointer"
                  >
                    <h3 className="font-space text-lg font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      Story Retelling
                    </h3>
                    <div className="text-slate-300 font-outfit text-sm md:text-base leading-relaxed space-y-4">
                      {currentDream.story.split('\n\n').map((para, i) => (
                        <p key={i}>{para}</p>
                      ))}
                    </div>
                  </motion.div>

                  {/* Dual Grid: Emotions & Positivity */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    
                    {/* Emotional Analysis Card */}
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 1.02, y: -2 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="glass-panel p-6 rounded-2xl flex flex-col gap-4 border border-white/5 cursor-pointer"
                    >
                      <h3 className="font-space text-base font-bold text-white">
                        Emotional Diagnostics
                      </h3>
                      
                      <div className="flex flex-col gap-3.5">
                        {currentDream.emotions && Object.entries(currentDream.emotions).map(([emotion, val]) => (
                          <div key={emotion} className="flex flex-col gap-1 text-xs">
                            <div className="flex justify-between font-space text-[10px] uppercase font-bold text-slate-300">
                              <span>{emotion}</span>
                              <span className="text-slate-200">{val}%</span>
                            </div>
                            
                            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${
                                  ['joy', 'hope', 'peace'].includes(emotion) ? 'bg-cyan-400 shadow-sm shadow-cyan-400/30' : 'bg-pink-500 shadow-sm shadow-pink-500/30'
                                }`} 
                                style={{ width: `${val}%` }} 
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>

                    {/* Positivity Score Gauge */}
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 1.02, y: -2 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                      className="glass-panel p-6 rounded-2xl flex flex-col items-center justify-center text-center gap-4 border border-white/5 relative overflow-hidden cursor-pointer"
                    >
                      <h3 className="font-space text-base font-bold text-white absolute top-6 left-6">
                        Positivity Score
                      </h3>

                      <div className="relative w-32 h-32 flex items-center justify-center mt-4">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle 
                            cx="64" 
                            cy="64" 
                            r="48" 
                            stroke="rgba(255, 255, 255, 0.05)" 
                            strokeWidth="6" 
                            fill="transparent" 
                          />
                          <circle 
                            cx="64" 
                            cy="64" 
                            r="48" 
                            stroke="url(#cyanPurpleGrad5)" 
                            strokeWidth="8" 
                            fill="transparent" 
                            strokeDasharray={2 * Math.PI * 48}
                            strokeDashoffset={2 * Math.PI * 48 * (1 - currentDream.positivityScore / 100)}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-out"
                          />
                          <defs>
                            <linearGradient id="cyanPurpleGrad5" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#00f2fe" />
                              <stop offset="100%" stopColor="#6a0dad" />
                            </linearGradient>
                          </defs>
                        </svg>
                        
                        <div className="absolute flex flex-col items-center justify-center">
                          <span className="font-space text-3xl font-bold text-white">
                            {currentDream.positivityScore}%
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-slate-300 font-medium">
                            Alignment
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 font-outfit max-w-[180px] leading-relaxed mt-1">
                        {currentDream.positivityScore > 65 
                          ? "Your subconscious aligns strongly with optimism." 
                          : currentDream.positivityScore > 40
                            ? "A balanced dreamscape integrating light and shadow."
                            : "Heavy subconscious processing detected."}
                      </p>
                    </motion.div>
                  </div>

                  {/* Symbols Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="glass-panel p-6 rounded-2xl flex flex-col gap-4 border border-white/5 cursor-pointer"
                  >
                    <h3 className="font-space text-base font-bold text-white">
                      Archetypal Symbol Meanings
                    </h3>
                    <div className="flex flex-col gap-4">
                      {currentDream.symbols && currentDream.symbols.map((symbolObj, i) => (
                        <div key={i} className="flex flex-col gap-1 border-l-2 border-pink-500/40 pl-3">
                          <span className="font-space text-xs font-bold text-pink-400">
                            {symbolObj.symbol}
                          </span>
                          <p className="text-xs text-slate-300 font-outfit leading-relaxed">
                            {symbolObj.meaning}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>

                  {/* Reflection Questions Card */}
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="glass-panel p-6 rounded-2xl flex flex-col gap-4 border border-white/5 cursor-pointer"
                  >
                    <h3 className="font-space text-base font-bold text-white">
                      Reflection Questions
                    </h3>
                    <ul className="flex flex-col gap-3">
                      {currentDream.reflectionQuestions && currentDream.reflectionQuestions.map((q, idx) => (
                        <li key={idx} className="flex gap-2 text-xs md:text-sm text-slate-300 leading-relaxed font-outfit">
                          <span className="text-purple-400 font-bold font-space select-none">Q{idx + 1}.</span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                </div>
              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Floating Side Drawer: Vault */}
      <DreamVault 
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        dreams={vault}
        onSelect={handleSelectVaultItem}
        onDelete={handleDeleteVaultItem}
      />

      {/* Cosmic Loader overlay during analysis */}
      <CosmicLoader isLoading={isLoading} />
    </div>
  );
}
