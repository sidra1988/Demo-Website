import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { User } from 'firebase/auth';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { generateQuestion, evaluateAnswer } from '../lib/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Loader2, Sparkles, AlertCircle, Quote } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/error-handler';

interface InterviewProps {
  user: User;
}

export default function Interview({ user }: InterviewProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get('sessionId');
  const role = searchParams.get('role');

  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previousQuestions, setPreviousQuestions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const fetchQuestion = async () => {
    if (!role) return;
    setLoading(true);
    setError(null);
    try {
      const q = await generateQuestion(role, previousQuestions);
      if (q) {
        setQuestion(q);
        setPreviousQuestions(prev => [...prev, q]);
      }
    } catch (e) {
      setError("Failed to generate question. Please try again.");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionId || !role) {
      navigate('/');
      return;
    }
    fetchQuestion();
  }, []);

  const handleSubmit = async () => {
    if (!answer.trim() || !question || !sessionId) return;

    setSubmitting(true);
    setError(null);
    const path = `sessions/${sessionId}/responses`;
    try {
      const evaluation = await evaluateAnswer(question, answer, role!);
      
      const responseData = {
        sessionId,
        userId: user.uid,
        question,
        answer,
        ...evaluation,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, path), responseData);
      
      // Navigate to feedback for this specific response
      navigate(`/feedback/${sessionId}/${docRef.id}?role=${encodeURIComponent(role!)}`);
    } catch (e) {
      setError("Failed to evaluate answer. Please try again.");
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Current Session</h2>
          <p className="text-xl font-bold text-slate-900">{role}</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold uppercase tracking-tighter">
          <Sparkles size={12} />
          Question {previousQuestions.length}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20 space-y-4"
          >
            <Loader2 className="animate-spin text-indigo-600" size={48} />
            <p className="text-slate-500 font-medium">Interviewer is thinking of a question...</p>
          </motion.div>
        ) : error ? (
          <motion.div 
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-6 bg-red-50 border-2 border-red-100 rounded-2xl flex flex-col items-center gap-4 text-center"
          >
            <AlertCircle className="text-red-500" size={48} />
            <div>
              <h3 className="text-lg font-bold text-red-900">Oops!</h3>
              <p className="text-red-700">{error}</p>
            </div>
            <button 
              onClick={fetchQuestion}
              className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </motion.div>
        ) : (
          <motion.div 
            key="content"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="relative p-8 bg-white border-2 border-slate-200 rounded-3xl shadow-sm">
              <Quote className="absolute -top-3 -left-3 text-indigo-600 bg-white" size={32} />
              <h3 className="text-2xl font-bold text-slate-800 leading-tight">
                {question}
              </h3>
            </div>

            <div className="space-y-4">
              <label className="block text-sm font-bold text-slate-700 uppercase tracking-widest">
                Your Answer
              </label>
              <textarea
                ref={textareaRef}
                className="w-full h-48 p-6 rounded-3xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-0 outline-none transition-all resize-none text-lg leading-relaxed placeholder:text-slate-300"
                placeholder="Type your answer here..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={submitting}
              />
              <div className="flex justify-end items-center gap-4">
                <p className="text-sm text-slate-400">
                  {answer.length > 50 ? 'Press submit to get AI feedback' : 'Try to be detailed...'}
                </p>
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !answer.trim()}
                  className={`px-8 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg ${
                    submitting || !answer.trim()
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-200'
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      <span>Evaluating...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Answer</span>
                      <Send size={20} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
