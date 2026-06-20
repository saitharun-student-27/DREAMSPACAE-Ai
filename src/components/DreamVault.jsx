import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Calendar, Star, Compass } from 'lucide-react';
import toast from 'react-hot-toast';

export default function DreamVault({ isOpen, onClose, dreams, onSelect, onDelete }) {
  const handleDelete = (e, id) => {
    e.stopPropagation(); // Avoid triggering card selection
    if (window.confirm("Are you sure you want to release this dream back to the ether?")) {
      onDelete(id);
      toast.success("Dream dissolved from vault");
    }
  };

  const getEmotionColor = (emotion) => {
    const e = (emotion || '').toLowerCase();
    if (['joy', 'hope'].includes(e)) return 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10';
    if (['peace'].includes(e)) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (['fear', 'anxiety'].includes(e)) return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
    return 'text-purple-400 border-purple-500/30 bg-purple-500/10'; // default/curiosity
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop Blur Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm pointer-events-auto"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md glass-panel-heavy border-l border-white/10 p-6 flex flex-col pointer-events-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-cyan-400 animate-spin-slow" />
                <h2 className="font-space text-xl font-bold text-glow text-white">Dream Vault</h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {dreams.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <Star className="w-12 h-12 text-purple-500/40 mb-3 animate-pulse-slow" />
                  <p className="font-space text-lg text-slate-300">Vault is Empty</p>
                  <p className="text-sm mt-1 text-slate-500 max-w-[240px]">
                    Your interpreted dreams will be stored locally in this browser's cosmos.
                  </p>
                </div>
              ) : (
                dreams.map((dream, idx) => (
                  <motion.div
                    key={dream.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => {
                      onSelect(dream);
                      onClose();
                    }}
                    className="group relative glass-panel hover:glass-border-glow border border-white/5 p-4 rounded-xl cursor-pointer transition-all hover:scale-[1.02] duration-300"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-space font-semibold text-white group-hover:text-cyan-400 transition-colors text-base line-clamp-1 pr-6">
                        {dream.title}
                      </h3>
                      <button
                        onClick={(e) => handleDelete(e, dream.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-all cursor-pointer absolute top-3 right-3"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{new Date(dream.date).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      {/* Emotion Badge */}
                      <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${getEmotionColor(dream.mainEmotion)}`}>
                        {dream.mainEmotion || 'Ethereal'}
                      </span>
                      
                      {/* Positivity Score Indicator */}
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-500 uppercase">Positivity:</span>
                        <span className="text-xs font-bold font-space text-cyan-400">
                          {dream.positivityScore}%
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Vault statistics */}
            {dreams.length > 0 && (
              <div className="mt-6 border-t border-white/10 pt-4 text-xs text-slate-500 flex justify-between">
                <span>Stored Dreams: {dreams.length}</span>
                <span className="italic text-slate-600">Pure Local Storage</span>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
