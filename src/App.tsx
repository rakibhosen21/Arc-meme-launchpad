/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { WagmiProvider } from 'wagmi';
import { config } from './lib/web3';
import Home from './pages/Home';
import Launch from './pages/Launch';
import TokenView from './pages/TokenView';
import Header from './components/Header';

const queryClient = new QueryClient();

export default function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col arc-grid">
            <Header />
            <main className="flex-1 container mx-auto px-4 py-4">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/launch" element={<Launch />} />
                <Route path="/token/:address" element={<TokenView />} />
              </Routes>
            </main>
            <footer className="border-t border-arc-border py-3 px-4 bg-arc-bg/80 backdrop-blur-sm">
              <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-mono text-arc-muted">
                <span>ARCFORGE · BUILT ON ARC TESTNET · STABLECOIN-NATIVE L1 BY CIRCLE</span>
                <a
                  href="https://x.com/rakib_hosen01"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 hover:text-arc-accent transition-colors"
                >
                  <span>BUILT BY</span>
                  <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  <span className="text-arc-accent">@rakib_hosen01</span>
                </a>
              </div>
            </footer>
          </div>
        </BrowserRouter>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
