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
            <main className="flex-1 container mx-auto px-4 py-8">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/launch" element={<Launch />} />
                <Route path="/token/:address" element={<TokenView />} />
              </Routes>
            </main>
            <footer className="border-t border-arc-border py-6 text-center text-sm text-arc-muted bg-arc-bg/80 backdrop-blur-sm">
              <p>Built on Arc Testnet — The stablecoin-native L1 by Circle</p>
            </footer>
          </div>
        </BrowserRouter>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
