import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import ServicesListingPage from '../pages/standalone/ServicesListingPage';
import PublicHomepage from '../pages/standalone/PublicHomepage';
import CustomerRegister from '../pages/standalone/CustomerRegister';
import LoginPage from '../components/demo components/login';
import QueueTrackingPage from '../pages/dashboard/QueueTracking';
import PublicComplaintPage from '../pages/standalone/PublicComplaintPage';
import ServiceDetailsPage from '../pages/services/ServiceDetailsPage';
import PublicBlogPage from '../pages/standalone/PublicBlogPage';
import PublicBlogPostPage from '../pages/standalone/PublicBlogPostPage';
import PublicAboutUsPage from '../pages/standalone/PublicAboutUsPage';
import PublicGalleryPage from '../pages/standalone/PublicGalleryPage';

const RequireAuthRedirect: React.FC = () => {
  const location = useLocation();
  return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
};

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
        {/* Booking & Rating require authenticated customer portal */}
        <Route path="/services/book/:serviceId" element={<RequireAuthRedirect />} />
        
        {/* Customer Auth Routes */}
        <Route path="/register" element={<CustomerRegister />} />
        <Route path="/login" element={<LoginPage />} />
        
        {/* Service Rating - redirects to login then customer rating page */}
        <Route path="/rate-services" element={<RequireAuthRedirect />} />
        <Route path="/rate-service/:id" element={<RequireAuthRedirect />} />
        
        {/* Complaints & Feedback Portal */}
        <Route path="/complaints" element={<PublicComplaintPage />} />
        <Route path="/complaint" element={<PublicComplaintPage />} />
        
        {/* Queue Tracking */}
        <Route path="/queues/track/:referenceNumber" element={<QueueTrackingPage />} />
        <Route path="/queues/track" element={<QueueTrackingPage />} />

        {/* Public Blog & SEO Editorial */}
        <Route path="/blog" element={<PublicBlogPage />} />
        <Route path="/blog/:slug" element={<PublicBlogPostPage />} />

        {/* Public About Us & Gallery */}
        <Route path="/about" element={<PublicAboutUsPage />} />
        <Route path="/gallery" element={<PublicGalleryPage />} />

        {/* Fallback Catch-all: Navigates any unauthenticated internal path to Public Homepage */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PublicLayout>
  );
};

export default StandaloneRouter;
