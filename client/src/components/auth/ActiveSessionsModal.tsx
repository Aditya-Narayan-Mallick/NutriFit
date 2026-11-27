import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  X, 
  Smartphone, 
  Laptop, 
  Trash2, 
  Clock, 
  AlertTriangle, 
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { authService, SessionInfo } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';

interface ActiveSessionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ActiveSessionsModal: React.FC<ActiveSessionsModalProps> = ({ isOpen, onClose }) => {
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { logout } = useAuthStore();

  const fetchSessions = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await authService.getSessions();
      setSessions(res.sessions || []);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to load active sessions.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchSessions();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRevokeSingle = async (sessionId: string, isCurrent: boolean) => {
    setActionLoadingId(sessionId);
    setFeedback(null);
    try {
      await authService.revokeSession(sessionId);
      if (isCurrent) {
        logout();
        onClose();
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setFeedback({ type: 'success', message: 'Session revoked successfully.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to revoke session.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRevokeAllOther = async () => {
    if (!window.confirm('Are you sure you want to log out of all other devices?')) return;
    setRevokingAll(true);
    setFeedback(null);
    try {
      await authService.logoutAll();
      // Refetch sessions (only current session will remain or user logged out)
      await fetchSessions();
      setFeedback({ type: 'success', message: 'All other sessions have been terminated.' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to terminate other sessions.' });
    } finally {
      setRevokingAll(false);
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 2) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch {
      return dateStr;
    }
  };

  const parseBrowser = (ua: string | null) => {
    if (!ua) return 'Unknown Browser';
    if (/Chrome/i.test(ua) && !/Edg/i.test(ua)) return 'Google Chrome';
    if (/Edg/i.test(ua)) return 'Microsoft Edge';
    if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return 'Apple Safari';
    if (/Firefox/i.test(ua)) return 'Mozilla Firefox';
    return ua.slice(0, 30);
  };

  const hasOtherSessions = sessions.some((s) => !s.isCurrent);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-white relative">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Active Devices & Sessions</h2>
              <p className="text-xs text-slate-400">
                Manage your logged-in web and mobile devices. Revoke any unrecognized access.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center space-x-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Action Header */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-semibold text-slate-400">
            {loading ? 'Refreshing...' : `${sessions.length} Active ${sessions.length === 1 ? 'Device' : 'Devices'}`}
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={fetchSessions}
              disabled={loading}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              title="Refresh sessions"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            </button>
            {hasOtherSessions && (
              <button
                onClick={handleRevokeAllOther}
                disabled={revokingAll || loading}
                className="text-xs font-medium text-rose-400 hover:text-rose-300 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all cursor-pointer disabled:opacity-50"
              >
                {revokingAll ? 'Revoking...' : 'Log out all other devices'}
              </button>
            )}
          </div>
        </div>

        {/* Sessions List */}
        <div className="max-h-[320px] overflow-y-auto space-y-2.5 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
          {loading && sessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 flex flex-col items-center space-y-2">
              <RefreshCw className="w-5 h-5 animate-spin text-blue-400" />
              <span>Checking active sessions...</span>
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No active sessions found.
            </div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className={`p-3.5 rounded-xl border transition-all flex items-center justify-between ${
                  session.isCurrent
                    ? 'bg-blue-500/5 border-blue-500/30 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center space-x-3 truncate">
                  <div className={`p-2.5 rounded-xl border ${
                    session.isCurrent
                      ? 'bg-blue-500/20 border-blue-500/40 text-blue-400'
                      : 'bg-slate-800 border-slate-750 text-slate-400'
                  }`}>
                    {session.deviceType === 'MOBILE' ? (
                      <Smartphone className="w-4 h-4" />
                    ) : (
                      <Laptop className="w-4 h-4" />
                    )}
                  </div>
                  <div className="truncate">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-white truncate">
                        {session.deviceLabel || parseBrowser(session.userAgent)}
                      </span>
                      {session.isCurrent && (
                        <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-bold text-emerald-400">
                          Current Device
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-3 text-[11px] text-slate-400 mt-0.5">
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>Active {formatRelativeTime(session.lastUsedAt)}</span>
                      </span>
                      <span>•</span>
                      <span>{session.deviceType}</span>
                    </div>
                  </div>
                </div>

                {/* Revoke button */}
                <div className="pl-3 shrink-0">
                  {session.isCurrent ? (
                    <button
                      onClick={() => handleRevokeSingle(session.id, true)}
                      disabled={actionLoadingId === session.id}
                      className="px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                      title="Log out of this device"
                    >
                      {actionLoadingId === session.id ? 'Logging out...' : 'Sign Out'}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleRevokeSingle(session.id, false)}
                      disabled={actionLoadingId === session.id}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                      title="Revoke device access"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Sessions use refresh token rotation with family reuse protection.</span>
          <button
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
