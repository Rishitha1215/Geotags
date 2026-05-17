import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const sessionId = query.get('session_id');

    if (!sessionId) {
      navigate('/dashboard');
      return;
    }

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/dashboard');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate, location]);

  return (
    <div className="max-w-2xl mx-auto pb-24 mt-20 text-center">
      <div className="w-24 h-24 rounded-full bg-accent-green/20 text-accent-green border border-accent-green/50 flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(0,255,136,0.3)]">
        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
      </div>
      
      <PageHeader 
        title="Payment Successful!" 
        description="Your account has been upgraded to the Premium Shield tier."
      />

      <GlassCard className="mt-8 !p-8">
        <p className="text-gray-300 mb-6 text-lg">Thank you for securing your evidence with GeoVision.</p>
        <p className="text-gray-500 font-mono text-sm">
          Redirecting to your Analytics Dashboard in <span className="text-primary-cyan font-bold">{countdown}</span> seconds...
        </p>

        <div className="w-full bg-gray-800 h-1.5 mt-8 rounded-full overflow-hidden">
          <div 
            className="bg-accent-green h-full transition-all duration-1000 ease-linear"
            style={{ width: `${(1 - countdown/5) * 100}%` }}
          ></div>
        </div>
      </GlassCard>
    </div>
  );
};

export default PaymentSuccess;
