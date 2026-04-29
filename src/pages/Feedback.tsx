import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { User } from 'firebase/auth';
import { db } from '../lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { InterviewResponse, SessionStatus } from '../types';
import { motion } from 'motion/react';
import { ChevronRight, ArrowLeft, CheckCircle2, MessageSquare, Lightbulb, Trophy, Star } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';

interface FeedbackProps {
  user: User;
}

export default function Feedback({ user }: FeedbackProps) {
  const { sessionId, responseId } = useParams();
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role');
  const navigate = useNavigate();

  const [data, setData] = useState<InterviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!sessionId || !responseId) return;
      try {
        const docRef = doc(db, `sessions/${sessionId}/responses`, responseId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setData(docSnap.data() as InterviewResponse);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [sessionId, responseId]);

  const handleNext = () => {
    navigate(`/interview?sessionId=${sessionId}&role=${encodeURIComponent(role || '')}`);
  };

  const handleFinish = async () => {
    if (!sessionId) return;
    // Update session status to completed
    try {
      await updateDoc(doc(db, 'sessions', sessionId), {
        status: SessionStatus.COMPLETED
      });
      navigate('/dashboard');
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
    </div>
  );

  if (!data) return (
    <div className="text-center py-20">
      <h2 className="text-2xl font-bold text-slate-800">Feedback not found</h2>
      <button onClick={() => navigate('/')} className="mt-4 text-indigo-600 font-bold hover:underline">
        Return Home
      </button>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-5xl mx-auto space-y-12 pb-20"
    >
      <div className="flex items-center justify-between">
        <button 
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-medium"
        >
          <ArrowLeft size={18} />
          <span>Dashboard</span>
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={handleFinish}
            className="px-6 py-2 rounded-xl text-slate-600 hover:bg-slate-200 font-bold transition-all"
          >
            End Interview
          </button>
          <button
            onClick={handleNext}
            className="px-6 py-2 bg-indigo-600 text-white rounded-xl flex items-center gap-2 font-bold hover:bg-indigo-700 shadow-md transition-all active:scale-95"
          >
            Next Question
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Scores Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-8 bg-indigo-600 text-white rounded-3xl shadow-xl space-y-6">
            <div className="text-center space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-widest opacity-80">Overall Score</h3>
              <div className="text-7xl font-black">{Math.round(data.overallScore)}%</div>
            </div>
            
            <div className="space-y-4 pt-4 border-t border-indigo-500/50">
              <ScoreItem label="Technical Accuracy" score={data.technicalScore} />
              <ScoreItem label="Communication" score={data.communicationScore} />
              <ScoreItem label="Confidence" score={data.confidenceScore} />
            </div>
          </div>

          <div className="p-6 bg-emerald-50 border-2 border-emerald-100 rounded-2xl">
            <div className="flex items-center gap-3 text-emerald-700 font-bold mb-4">
              <Trophy size={20} />
              <span>Great Job!</span>
            </div>
            <p className="text-emerald-800 text-sm leading-relaxed">
              You showed strong knowledge in your communication. Focus on the refinement areas to hit 90%+.
            </p>
          </div>
        </div>

        {/* Feedback Content */}
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-4">
            <div className="flex items-center gap-3 text-indigo-600 font-bold uppercase tracking-widest text-sm">
              <MessageSquare size={18} />
              <span>AI Feedback</span>
            </div>
            <div className="bg-white p-8 rounded-3xl border-2 border-slate-100 shadow-sm text-slate-700 leading-relaxed prose prose-indigo max-w-none">
              <ReactMarkdown>{data.feedback}</ReactMarkdown>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3 text-amber-600 font-bold uppercase tracking-widest text-sm">
              <Lightbulb size={18} />
              <span>Suggestions for Improvement</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.improvementSuggestions?.map((suggestion, i) => (
                <div key={i} className="flex gap-3 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                  <div className="w-6 h-6 bg-amber-200 rounded-full flex items-center justify-center shrink-0">
                    <CheckCircle2 size={14} className="text-amber-700" />
                  </div>
                  <p className="text-sm text-amber-900 leading-relaxed font-medium">
                    {suggestion}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center gap-3 text-purple-600 font-bold uppercase tracking-widest text-sm">
              <Star size={18} />
              <span>Ideal Answer Reference</span>
            </div>
            <div className="bg-indigo-50/50 p-8 rounded-3xl border-2 border-indigo-100 text-indigo-900 border-dashed">
              <p className="text-sm font-bold uppercase tracking-widest text-indigo-400 mb-4">Study this approach:</p>
              <div className="prose prose-sm prose-indigo max-w-none">
                <ReactMarkdown>{data.idealAnswer}</ReactMarkdown>
              </div>
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

function ScoreItem({ label, score }: { label: string; score: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-bold uppercase tracking-tighter">
        <span>{label}</span>
        <span>{Math.round(score)}%</span>
      </div>
      <div className="h-1.5 w-full bg-indigo-900/30 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.5)]"
        />
      </div>
    </div>
  );
}
