"use client";

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router';
import { usePathname } from 'next/navigation';
import Navbar from './components/layout/Navbar';
import ComingSoonServicePage from './original-pages/services/ComingSoonServicePage';
import OrderServiceReviewContent from './components/services/OrderServiceReviewContent';
import CustomServicePage from './original-pages/services/CustomServicePage';
import VisualStudioPage from './original-pages/branding/VisualStudioPage';
import GoodsPackagePage from './original-pages/branding/GoodsPackagePage';
import Store from './original-pages/Store';
import AiSupportChatLauncher from './support/chat/AiSupportChatLauncher';
import Footer from './components/layout/Footer';

const ScrollToTop = () => {
  const pathname = usePathname();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export default function App() {
  const pathname = usePathname();

  return (
    <BrowserRouter>
      <ScrollToTop />
      {/* Added 'relative' to ensure any absolute/fixed children or libraries requiring a positioned ancestor find one immediately */}
      <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 relative">
        <Navbar />
        <AiSupportChatLauncher />
        
        <main className="relative">
          {/* Next Link owns navigation; never match against BrowserRouter's stale pathname. */}
          <Routes location={pathname}>
            <Route path="/services/qr-order" element={<ComingSoonServicePage kind="qr-order" />} />
            <Route path="/services/smart-call" element={<ComingSoonServicePage kind="smart-call" />} />
            <Route path="/services/custom" element={<CustomServicePage />} />
            <Route path="/services/pro-v1" element={<OrderServiceReviewContent />} />
            <Route path="/services/design-customizing" element={<CustomServicePage />} />
            <Route path="/branding/visual-studio" element={<VisualStudioPage />} />
            <Route path="/branding/goods-package" element={<GoodsPackagePage />} />
            <Route path="/store" element={<Store />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
