import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Upload, Info, CheckCircle2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { LAUNCH_FEE, INITIAL_SUPPLY } from '../constants';

export default function Launch() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    ticker: '',
    description: '',
    image: '',
    initialBuy: '0',
  });
  const [isDeploying, setIsDeploying] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const handleLaunch = () => {
    setIsDeploying(true);
    // Simulate deployment
    setTimeout(() => {
      setIsDeploying(false);
      navigate('/'); // Go back to home for now or to the new token page
    }, 3000);
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-8"
          >
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">LAUNCH YOUR <span className="text-arc-accent italic font-serif">LEGACY</span></h1>
              <p className="text-arc-muted">Fill in the details to deploy your token on Arc Testnet.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 bg-arc-card border border-arc-border p-8 rounded-3xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-mono text-arc-muted uppercase tracking-widest pl-1">Token Name</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Arc Pepe"
                    className="w-full bg-arc-bg border border-arc-border rounded-xl px-4 py-3 focus:outline-none focus:border-arc-accent transition-colors"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-arc-muted uppercase tracking-widest pl-1">Ticker</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. APEPE"
                    className="w-full bg-arc-bg border border-arc-border rounded-xl px-4 py-3 focus:outline-none focus:border-arc-accent transition-colors uppercase"
                    value={formData.ticker}
                    onChange={(e) => setFormData({ ...formData, ticker: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-arc-muted uppercase tracking-widest pl-1">Description</label>
                <textarea
                  rows={4}
                  placeholder="What is your token about?"
                  className="w-full bg-arc-bg border border-arc-border rounded-xl px-4 py-3 focus:outline-none focus:border-arc-accent transition-colors resize-none"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-arc-muted uppercase tracking-widest pl-1">Image URL</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="https://..."
                    className="w-full bg-arc-bg border border-arc-border rounded-xl px-4 py-3 pl-11 focus:outline-none focus:border-arc-accent transition-colors"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  />
                  <Upload className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-arc-muted" />
                </div>
                <p className="text-[10px] text-arc-muted pl-1">Use a high-quality SVG or PNG for best results.</p>
              </div>

              <div className="pt-4">
                <div className="flex items-center gap-2 p-4 bg-arc-accent/5 border border-arc-accent/20 rounded-2xl mb-6">
                  <Info className="w-5 h-5 text-arc-accent shrink-0" />
                  <p className="text-sm text-arc-muted leading-tight">
                    By launching, you'll create a bonding curve with <span className="text-arc-accent font-mono">{INITIAL_SUPPLY}</span> supply. 
                    A flat fee of <span className="text-arc-accent font-mono">{LAUNCH_FEE} USDC</span> applies.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-arc-accent text-arc-bg font-bold rounded-xl hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <Rocket className="w-5 h-5" />
                  CONTINUE TO PREVIEW
                </button>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="text-center space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">CONFIRM <span className="text-arc-accent italic font-serif">DETAILS</span></h1>
              <p className="text-arc-muted">Review your token metadata and approve the launch fee.</p>
            </div>

            <div className="bg-arc-card border border-arc-border rounded-3xl overflow-hidden">
               <div className="p-8 space-y-8">
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-2xl bg-arc-bg border border-arc-border overflow-hidden shrink-0">
                      {formData.image ? (
                        <img src={formData.image} alt="Token" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-arc-muted">
                          <Upload className="w-8 h-8 opacity-20" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold">{formData.name || 'Untitled Token'}</h2>
                      <p className="text-lg font-mono text-arc-accent tracking-widest">{formData.ticker || '$TKR'}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-arc-border">
                      <span className="text-sm text-arc-muted font-mono uppercase">Supply</span>
                      <span className="font-bold font-mono">{INITIAL_SUPPLY}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-arc-border">
                      <span className="text-sm text-arc-muted font-mono uppercase">Launch Fee</span>
                      <span className="font-bold font-mono text-arc-accent">{LAUNCH_FEE} USDC</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-arc-border">
                      <span className="text-sm text-arc-muted font-mono uppercase">Network</span>
                      <span className="flex items-center gap-2 font-bold font-mono">
                        <div className="w-2 h-2 rounded-full bg-arc-success" />
                        ARC TESTNET
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-white/5 rounded-2xl space-y-2">
                    <p className="text-[10px] font-mono text-arc-muted uppercase">Description Preview</p>
                    <p className="text-sm text-arc-muted italic leading-relaxed">
                      {formData.description || 'No description provided.'}
                    </p>
                  </div>
               </div>

               <div className="p-8 bg-black/40 border-t border-arc-border flex gap-4">
                  <button
                    onClick={() => setStep(1)}
                    disabled={isDeploying}
                    className="flex-1 py-4 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 transition-all border border-white/10 disabled:opacity-50"
                  >
                    BACK
                  </button>
                  <button
                    onClick={handleLaunch}
                    disabled={isDeploying}
                    className="flex-[2] py-4 bg-arc-accent text-arc-bg font-bold rounded-xl hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isDeploying ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        LAUNCHING...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        CONFIRM & LAUNCH
                      </>
                    )}
                  </button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
