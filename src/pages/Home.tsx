import { useState } from 'react';
import { User } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { db, signInWithGoogle } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { SessionStatus } from '../types';
import { motion } from 'motion/react';
import { Briefcase, Code, Database, Palette, Cpu, TrendingUp, Sparkles, LogIn } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface HomeProps {
  user: User | null;
}

const ROLES = [
  { id: 'swe', name: 'Software Engineer', icon: Code, color: 'text-blue-600', bg: 'bg-blue-50' },
  { id: 'data', name: 'Data Analyst', icon: Database, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { id: 'ux', name: 'UI/UX Designer', icon: Palette, color: 'text-purple-600', bg: 'bg-purple-50' },
  { id: 'ai', name: 'AI Engineer', icon: Cpu, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { id: 'marketing', name: 'Marketing Executive', icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50' },
  { id: 'custom', name: 'Custom Role', icon: Briefcase, color: 'text-slate-600', bg: 'bg-slate-50' },
];

export default function Home({ user }: HomeProps) {
  const [selectedRole, setSelectedRole] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleStart = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }

    const role = selectedRole === 'Custom Role' ? customRole : selectedRole;
    if (!role) return;

    setLoading(true);
    const path = 'sessions';
    try {
      const docRef = await addDoc(collection(db, path), {
        userId: user.uid,
        role: role,
        status: SessionStatus.IN_PROGRESS,
        createdAt: serverTimestamp(),
      });
      navigate(`/interview?sessionId=${docRef.id}&role=${encodeURIComponent(role)}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-12"
    >
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-sm font-medium border border-indigo-100"
        >
          <Sparkles size={16} />
          <span>Elevate your career with AI coaching</span>
        </motion.div>
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
          Master any interview with <span className="text-indigo-600">AI</span>
        </h1>
        <p className="text-xl text-slate-600 leading-relaxed">
          Realistic mock interviews, instant evaluations, and personalized feedback. 
          Pick a role and start practicing today.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {ROLES.map((role) => {
          const Icon = role.icon;
          const isSelected = selectedRole === role.name;
          return (
            <button
              key={role.id}
              onClick={() => setSelectedRole(role.name)}
              className={`relative flex flex-col p-6 rounded-2xl border-2 transition-all group overflow-hidden ${
                isSelected 
                  ? 'border-indigo-600 ring-4 ring-indigo-50 shadow-lg translate-y-[-4px]' 
                  : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${role.bg} ${role.color}`}>
                <Icon size={24} />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-bold text-slate-900">{role.name}</h3>
                <p className="text-sm text-slate-500">Practice questions specific to this domain.</p>
              </div>
              {isSelected && (
                <div className="absolute top-0 right-0 p-2 text-indigo-600">
                  <div className="w-4 h-4 bg-indigo-600 rounded-full" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedRole === 'Custom Role' && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="max-w-md mx-auto"
        >
          <input
            type="text"
            placeholder="Enter your target role (e.g., Product Manager)"
            className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-0 outline-none transition-all"
            value={customRole}
            onChange={(e) => setCustomRole(e.target.value)}
          />
        </motion.div>
      )}

      <div className="flex justify-center pt-4">
        <button
          onClick={handleStart}
          disabled={loading || (!selectedRole && user !== null) || (selectedRole === 'Custom Role' && !customRole)}
          className={`px-10 py-4 rounded-xl text-lg font-bold shadow-xl transition-all active:scale-95 flex items-center gap-3 ${
            loading 
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
              : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-200'
          }`}
        >
          {loading ? (
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
          ) : !user ? (
            <>
              <LogIn size={24} />
              <span>Sign in to Start</span>
            </>
          ) : (
            <>
              <Sparkles size={24} />
              <span>Start Mock Interview</span>
            </>
          )}
        </button>
      </div>

      {!user && (
        <p className="text-center text-slate-500 text-sm">
          Join thousands of applicants improving their skills.
        </p>
      )}
    </motion.div>
  );
}
