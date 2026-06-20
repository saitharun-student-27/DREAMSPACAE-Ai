import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LOADING_STEPS = [
  "Opening the gates of memory...",
  "Translating neural constellations...",
  "Mapping emotional nebula coordinates...",
  "Harvesting Jungian archetypes...",
  "Synthesizing astral brushstrokes...",
  "Materializing your dreamscape..."
];

export default function CosmicLoader({ isLoading }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  // Cycle through text steps
  useEffect(() => {
    if (!isLoading) {
      setProgress(0);
      setStepIndex(0);
      return;
    }

    const textInterval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1500);

    // Simulate progress bar (0% -> 99% quickly, stays until finished)
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev < 92) {
          return prev + Math.floor(Math.random() * 8) + 1;
        } else if (prev < 98) {
          return prev + 1;
        }
        return prev;
      });
    }, 180);

    return () => {
      clearInterval(textInterval);
      clearInterval(progressInterval);
    };
  }, [isLoading]);

  return (
    <AnimatePresence>
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-black/45 backdrop-blur-xl pointer-events-auto"
        >
          {/* Glowing central radial effect */}
          <div className="absolute w-[500px] h-[500px] rounded-full cosmic-radial-purple animate-pulse-slow pointer-events-none" />
          
          <div className="relative flex flex-col items-center text-center max-w-sm px-6">
            
            {/* Spinning glowing ring */}
            <div className="relative w-28 h-28 mb-8 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-white/5 border-t-cyan-400 border-r-purple-500 animate-spin-slow" />
              <div className="absolute inset-2 rounded-full border border-dashed border-white/10 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '4s' }} />
              <span className="font-space text-lg font-bold text-white tracking-widest">
                {progress}%
              </span>
            </div>

            {/* Subtitle */}
            <motion.p
              key={stepIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4 }}
              className="font-space text-sm tracking-wider uppercase text-cyan-300 font-bold mb-2 text-glow"
            >
              Analyzing Cosmos
            </motion.p>

            {/* Current Step */}
            <motion.p
              key={`text-${stepIndex}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="text-base text-slate-300 font-outfit"
            >
              {LOADING_STEPS[stepIndex]}
            </motion.p>
            
            {/* Ambient indicator lights */}
            <div className="flex gap-1.5 mt-8 justify-center">
              {LOADING_STEPS.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                    idx === stepIndex ? 'bg-cyan-400 w-3 shadow-lg shadow-cyan-400/50' : 'bg-white/15'
                  }`}
                />
              ))}
            </div>

          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
