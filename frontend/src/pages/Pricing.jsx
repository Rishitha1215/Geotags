import React, { useState } from 'react';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import api from '../api';
import { toast } from 'react-toastify';

const Pricing = () => {
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async (planId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error("Please login to subscribe");
        return;
      }
      const res = await api.post('/api/payments/create-checkout-session', { planId });
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (error) {
      toast.error('Payment initiation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-24">
      <PageHeader 
        title="Storage & Verification Plans" 
        description="Choose the level of cryptographic protection and storage that fits your needs."
      />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
        {/* Basic Plan */}
        <GlassCard className="border-t-4 border-t-gray-500 relative flex flex-col">
          <div className="p-6 flex-grow">
            <h3 className="text-2xl font-bold text-white mb-2">Basic</h3>
            <div className="text-4xl font-black text-gray-300 mb-6">$0<span className="text-lg text-gray-500 font-normal">/mo</span></div>
            
            <ul className="space-y-4 mb-8">
              <li className="flex items-center gap-3 text-gray-300">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>500MB Secure Storage</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>Basic Metadata Extraction</span>
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>Public Map Visibility</span>
              </li>
              <li className="flex items-center gap-3 text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                <span className="line-through">AI Tampering Detection</span>
              </li>
              <li className="flex items-center gap-3 text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                <span className="line-through">Video Watermarking</span>
              </li>
            </ul>
          </div>
          <div className="p-6 border-t border-gray-800">
            <button className="w-full py-3 rounded-md bg-gray-800 text-white font-bold cursor-default opacity-50">Current Plan</button>
          </div>
        </GlassCard>

        {/* Premium Plan */}
        <GlassCard className="border-t-4 border-t-primary-cyan relative flex flex-col shadow-[0_0_30px_rgba(0,212,255,0.15)] transform md:-translate-y-4">
          <div className="absolute top-0 right-0 bg-primary-cyan text-black text-xs font-bold px-3 py-1 rounded-bl-lg">RECOMMENDED</div>
          <div className="absolute inset-0 bg-primary-cyan/5 pointer-events-none rounded-xl"></div>
          
          <div className="p-6 flex-grow relative z-10">
            <h3 className="text-2xl font-bold text-white mb-2">Premium Shield</h3>
            <div className="text-4xl font-black text-primary-cyan mb-6">$9.99<span className="text-lg text-primary-cyan/60 font-normal">/mo</span></div>
            
            <ul className="space-y-4 mb-8">
              <li className="flex items-center gap-3 text-white">
                <svg className="w-5 h-5 text-primary-cyan drop-shadow-[0_0_5px_rgba(0,212,255,0.8)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>50GB Secure Cloud Storage</span>
              </li>
              <li className="flex items-center gap-3 text-white">
                <svg className="w-5 h-5 text-primary-cyan drop-shadow-[0_0_5px_rgba(0,212,255,0.8)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>Advanced AI Tampering Detection</span>
              </li>
              <li className="flex items-center gap-3 text-white">
                <svg className="w-5 h-5 text-primary-cyan drop-shadow-[0_0_5px_rgba(0,212,255,0.8)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>Automated Video Watermarking</span>
              </li>
              <li className="flex items-center gap-3 text-white">
                <svg className="w-5 h-5 text-primary-cyan drop-shadow-[0_0_5px_rgba(0,212,255,0.8)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>Priority Database Sync</span>
              </li>
              <li className="flex items-center gap-3 text-white">
                <svg className="w-5 h-5 text-primary-cyan drop-shadow-[0_0_5px_rgba(0,212,255,0.8)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                <span>Authority-Only Privacy Tier</span>
              </li>
            </ul>
          </div>
          <div className="p-6 border-t border-primary-cyan/20 relative z-10">
            <button 
              onClick={() => handleSubscribe('premium')} 
              disabled={loading}
              className="btn-primary w-full py-4 text-lg"
            >
              {loading ? 'Processing...' : 'UPGRADE TO PREMIUM'}
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default Pricing;
