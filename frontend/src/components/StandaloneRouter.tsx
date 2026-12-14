import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import ServicesListingPage from '../pages/standalone/ServicesListingPage';
import ServiceBookingPage from '../pages/standalone/ServiceBookingPage';
import PublicHomepage from '../pages/standalone/PublicHomepage';
import CustomerRegister from '../pages/standalone/CustomerRegister';
import LoginPage from '../components/demo components/login';
import QueueTrackingPage from '../pages/dashboard/QueueTracking';
import RateServicePage from '../pages/standalone/RateServicePage';
import PublicComplaintPage from '../pages/standalone/PublicComplaintPage';
import ServiceDetailsPage from '../pages/services/ServiceDetailsPage';
import PublicBlogPage from '../pages/standalone/PublicBlogPage';
import PublicBlogPostPage from '../pages/standalone/PublicBlogPostPage';

const StandaloneRouter: React.FC = () => {
  return (
    <PublicLayout>
      <Routes>
        {/* Public Homepage - Services Display */}
        <Route path="/" element={<PublicHomepage />} />
        
        {/* Legacy Routes & Details */}
        <Route path="/services" element={<ServicesListingPage />} />
        <Route path="/services/:id" element={<ServiceDetailsPage />} />
        <Route path="/services/details/:id" element={<ServiceDetailsPage />} />
        <Route path="/services/book/:serviceId" element={<ServiceBookingPage />} />
        
        {/* Customer Auth Routes */}
        <Route path="/register" element={<CustomerRegister />} />
        <Route path="/login" element={<LoginPage />} />
        
        {/* Service Rating */}
        <Route path="/rate-services" element={<RateServicePage />} />
        <Route path="/rate-service/:id" element={<RateServicePage />} />
        
        {/* Complaints & Feedback Portal */}
        <Route path="/complaints" element={<PublicComplaintPage />} />
        <Route path="/complaint" element={<PublicComplaintPage />} />
        
        {/* Queue Tracking */}
        <Route path="/queues/track/:referenceNumber" element={<QueueTrackingPage />} />
        <Route path="/queues/track" element={<QueueTrackingPage />} />

        {/* Public Blog & SEO Editorial */}
        <Route path="/blog" element={<PublicBlogPage />} />
        <Route path="/blog/:slug" element={<PublicBlogPostPage />} />

        {/* Fallback Catch-all: Navigates any unauthenticated internal path to Public Homepage */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PublicLayout>
  );
};

export default StandaloneRouter;
