import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { InterviewSession } from '../types';
import { motion } from 'motion/react';
import { Calendar, Briefcase, ChevronRight, BarChart3, Clock, TrendingUp, History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { cn } from '../lib/utils';

interface DashboardProps {
  user: User;
}

export default function Dashboard({ user }: DashboardProps) {
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const q = query(
          collection(db, 'sessions'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(20)
        );
        const querySnapshot = await getDocs(q);
        const sessionData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as InterviewSession[];
        setSessions(sessionData);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchSessions();
  }, [user]);

  const chartData = [...sessions]
    .filter(s => s.status === 'completed' && s.overallScore)
    .reverse()
    .map(s => ({
      date: new Date(s.createdAt?.toString() || '').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      score: s.overallScore
    }));

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-12 pb-20"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 border-b-4 border-indigo-100 inline-block pb-2">
            Performance History
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Tracking your progress towards interview mastery.</p>
        </div>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all active:scale-95 flex items-center gap-2"
        >
          <Briefcase size={20} />
          <span>New Session</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Statistics & Chart */}
        <div className="lg:col-span-12 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatCard 
              label="Total Sessions" 
              value={sessions.length.toString()} 
              icon={History} 
              color="blue" 
            />
            <StatCard 
              label="Average Score" 
              value={sessions.length ? `${Math.round(sessions.reduce((acc, s) => acc + (s.overallScore || 0), 0) / sessions.filter(s => s.overallScore).length || 0)}%` : '0%'} 
              icon={TrendingUp} 
              color="emerald" 
            />
            <StatCard 
              label="Completed" 
              value={sessions.filter(s => s.status === 'completed').length.toString()} 
              icon={Clock} 
              color="purple" 
            />
          </div>

          {chartData.length > 1 && (
            <div className="bg-white p-8 rounded-3xl border-2 border-slate-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 text-indigo-600 font-bold uppercase tracking-widest text-sm">
                <BarChart3 size={18} />
                <span>Growth Trajectory</span>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#64748b', fontSize: 12}}
                    />
                    <YAxis 
                      hide
                      domain={[0, 100]}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                      cursor={{ stroke: '#4f46e5', strokeWidth: 2 }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#4f46e5" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorScore)" 
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Recent Sessions List */}
        <div className="lg:col-span-12 space-y-6">
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            Recent Activity
          </h2>
          
          {loading ? (
            <div className="py-20 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl">
              <History className="mx-auto text-slate-300 mb-4" size={48} />
              <p className="text-slate-500 font-medium">No sessions yet. Start your first interview session to see history!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sessions.map((session) => (
                <SessionCard key={session.id} session={session} navigate={navigate} />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({ label, value, icon: Icon, color }: { label: string, value: string, icon: any, color: string }) {
  const colors = {
    blue: 'text-blue-600 bg-blue-50 border-blue-100',
    emerald: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    purple: 'text-purple-600 bg-purple-50 border-purple-100',
  };

  return (
    <div className="bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm flex items-center gap-6">
      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center border", (colors as any)[color])}>
        <Icon size={28} />
      </div>
      <div>
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest">{label}</h3>
        <p className="text-3xl font-black text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function SessionCard({ session, navigate }: { session: InterviewSession, navigate: any }) {
  const dateStr = session.createdAt ? new Date(session.createdAt.toString()).toLocaleDateString() : 'Unknown date';
  
  return (
    <button 
      onClick={() => navigate(`/interview?sessionId=${session.id}&role=${encodeURIComponent(session.role)}`)}
      className="group w-full text-left bg-white p-6 rounded-3xl border-2 border-slate-100 shadow-sm hover:border-indigo-600 hover:shadow-xl hover:translate-y-[-4px] transition-all"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors">
          <Briefcase size={20} />
        </div>
        <div className={cn(
          "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
          session.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
        )}>
          {session.status}
        </div>
      </div>
      
      <h3 className="text-xl font-bold text-slate-900 mb-1 group-hover:text-indigo-600 transition-colors">{session.role}</h3>
      <div className="flex items-center gap-2 text-slate-400 text-sm font-medium mb-4">
        <Calendar size={14} />
        <span>{dateStr}</span>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-50">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Score</span>
          <span className="text-lg font-black text-slate-800">{session.overallScore ? `${Math.round(session.overallScore)}%` : '---'}</span>
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
          <ChevronRight size={20} />
        </div>
      </div>
    </button>
  );
}
