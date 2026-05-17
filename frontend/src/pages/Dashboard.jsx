import React, { useState, useEffect } from 'react';
import { getMyVault } from '../api';
import GlassCard from '../components/GlassCard';
import PageHeader from '../components/PageHeader';
import SeverityBadge from '../components/SeverityBadge';
import { Link } from 'react-router-dom';

const Dashboard = ({ user }) => {
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getMyVault();
        setEvidence(res.data);
      } catch (error) {
        console.error("Failed to fetch vault data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="text-center mt-20 text-white">Loading Analytics...</div>;

  const total = evidence.length;
  const verified = evidence.filter(e => e.proofScore >= 80).length;
  const totalSize = evidence.reduce((acc, curr) => acc + (curr.fileSize || 0), 0);
  const sizeMB = (totalSize / (1024 * 1024)).toFixed(2);

  return (
    <div className="pb-24 max-w-6xl mx-auto">
      <PageHeader 
        title="My Analytics Dashboard" 
        description="Monitor your secured evidence, storage usage, and verification scores."
      />
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 mt-8">
        <GlassCard className="text-center border-t-4 border-t-primary-cyan relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary-cyan/10 rounded-full blur-[20px] pointer-events-none"></div>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Total Evidence</p>
          <p className="text-5xl font-mono text-white font-black">{total}</p>
        </GlassCard>

        <GlassCard className="text-center border-t-4 border-t-accent-green relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-accent-green/10 rounded-full blur-[20px] pointer-events-none"></div>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Verified Integrity (&gt;80%)</p>
          <p className="text-5xl font-mono text-accent-green font-black">{verified}</p>
        </GlassCard>

        <GlassCard className="text-center border-t-4 border-t-warning-amber relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-warning-amber/10 rounded-full blur-[20px] pointer-events-none"></div>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Storage Used</p>
          <p className="text-4xl font-mono text-white font-black mt-2">{sizeMB} <span className="text-lg text-gray-500">MB</span></p>
        </GlassCard>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-white">Recent Activity</h3>
        <Link to="/vault" className="text-primary-cyan text-sm font-bold hover:underline">View All in Vault</Link>
      </div>
      
      <GlassCard className="!p-0 overflow-hidden">
        {evidence.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No evidence secured yet.</div>
        ) : (
          <div className="divide-y divide-gray-800">
            {evidence.slice(0, 5).map(ev => (
              <div key={ev._id} className="p-4 flex items-center justify-between hover:bg-gray-900/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded bg-gray-800 shrink-0 overflow-hidden">
                     {ev.mediaType === 'video' ? (
                       <div className="w-full h-full flex items-center justify-center text-primary-cyan"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></div>
                     ) : (
                       <img src={ev.mediaUrl} alt="Thumb" className="w-full h-full object-cover" />
                     )}
                  </div>
                  <div>
                    <h4 className="text-white font-bold line-clamp-1">{ev.title}</h4>
                    <p className="text-xs text-gray-500">{new Date(ev.capturedAt).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <SeverityBadge severity={ev.severity} />
                  <div className={`px-2 py-1 rounded text-xs font-mono font-bold border ${ev.proofScore >= 80 ? 'border-accent-green text-accent-green bg-accent-green/10' : 'border-warning-amber text-warning-amber bg-warning-amber/10'}`}>
                    {ev.proofScore}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default Dashboard;
