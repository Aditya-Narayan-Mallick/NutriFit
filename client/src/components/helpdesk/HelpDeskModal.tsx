import React, { useState, useEffect } from 'react';
import { 
  HelpCircle, 
  X, 
  Send, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  MessageSquare,
  Lock,
  Eye
} from 'lucide-react';
import { helpdeskService, HelpDeskTicket } from '../../services/helpdeskService';

interface HelpDeskModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpDeskModal: React.FC<HelpDeskModalProps> = ({ isOpen, onClose }) => {
  const [tab, setTab] = useState<'new' | 'history'>('new');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<HelpDeskTicket['category']>('NUTRITION');
  const [message, setMessage] = useState('');
  const [allowTelemetryShare, setAllowTelemetryShare] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [myTickets, setMyTickets] = useState<HelpDeskTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const fetchTickets = async () => {
    setLoadingTickets(true);
    try {
      const res = await helpdeskService.getMyTickets();
      setMyTickets(res.tickets || []);
    } catch (err: any) {
      console.warn('Could not fetch user tickets:', err);
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTickets();
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      await helpdeskService.submitTicket({
        subject,
        category,
        message,
        allowTelemetryShare,
      });

      setSuccessMsg('Your inquiry has been submitted to NutriFit Support.');
      setSubject('');
      setMessage('');
      setAllowTelemetryShare(false);
      await fetchTickets();
      setTimeout(() => {
        setTab('history');
        setSuccessMsg('');
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit inquiry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 text-content-primary relative max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1.5 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-energy/10 text-energy flex items-center justify-center border border-energy/20">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold">User Help Desk & Support</h2>
            <p className="text-xs text-content-secondary">
              Need assistance with nutrition targets, workouts, or your account? Ask our certified team.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-border-subtle gap-2">
          <button
            onClick={() => setTab('new')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center space-x-1.5 ${
              tab === 'new'
                ? 'border-energy text-energy'
                : 'border-transparent text-content-secondary hover:text-content-primary'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Ask for Help</span>
          </button>
          <button
            onClick={() => setTab('history')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center space-x-1.5 ${
              tab === 'history'
                ? 'border-energy text-energy'
                : 'border-transparent text-content-secondary hover:text-content-primary'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>My Inquiries ({myTickets.length})</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
          {tab === 'new' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-floorAlert/10 border border-floorAlert/30 text-floorAlert text-xs font-semibold flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-content-secondary">Inquiry Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="mt-1 w-full bg-app-bg border border-border-subtle rounded-xl px-3.5 py-2.5 text-xs text-content-primary focus:outline-none focus:border-energy"
                >
                  <option value="NUTRITION">Nutrition & Diet Advice</option>
                  <option value="WORKOUT">Workout Split & Exercise Guidance</option>
                  <option value="ACCOUNT_PRIVACY">Account, Data & Privacy</option>
                  <option value="BUG_REPORT">Bug Report or Glitch</option>
                  <option value="OTHER">General Feedback or Inquiries</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-secondary">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Question regarding protein target calculation"
                  className="mt-1 w-full bg-app-bg border border-border-subtle rounded-xl px-3.5 py-2.5 text-xs text-content-primary focus:outline-none focus:border-energy"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-content-secondary">Detailed Message</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Explain your question or issue in detail..."
                  className="mt-1 w-full bg-app-bg border border-border-subtle rounded-xl px-3.5 py-2.5 text-xs text-content-primary focus:outline-none focus:border-energy resize-none"
                />
              </div>

              {/* Privacy Consent Box */}
              <div className="p-3.5 rounded-xl bg-app-bg border border-border-subtle space-y-2">
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    id="telemetryConsent"
                    checked={allowTelemetryShare}
                    onChange={(e) => setAllowTelemetryShare(e.target.checked)}
                    className="mt-1 rounded accent-energy cursor-pointer w-4 h-4"
                  />
                  <label htmlFor="telemetryConsent" className="text-xs cursor-pointer select-none">
                    <span className="font-semibold text-content-primary">
                      Allow support admin to view my high-level fitness goal & logged activity count
                    </span>
                    <p className="text-[11px] text-content-tertiary mt-0.5 leading-relaxed">
                      {allowTelemetryShare ? (
                        <span className="text-energy font-medium flex items-center space-x-1">
                          <Eye className="w-3 h-3 inline mr-1" />
                          Consented: Support will only see your primary goal and total meal/workout counts to provide tailored assistance.
                        </span>
                      ) : (
                        <span className="flex items-center space-x-1">
                          <Lock className="w-3 h-3 inline mr-1" />
                          Strict Privacy: Your biometric weights, calorie numbers, and personal meal entries remain 100% hidden and confidential.
                        </span>
                      )}
                    </p>
                  </label>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all shadow-md shadow-energy/20 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loading ? 'Submitting...' : 'Send Message to Support'}</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {loadingTickets ? (
                <div className="py-12 text-center text-xs text-content-tertiary">Loading inquiries...</div>
              ) : myTickets.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <MessageSquare className="w-8 h-8 text-content-tertiary mx-auto opacity-50" />
                  <p className="text-xs text-content-secondary">You haven't submitted any inquiries yet.</p>
                  <button
                    onClick={() => setTab('new')}
                    className="text-xs text-energy font-semibold hover:underline"
                  >
                    Ask a question now
                  </button>
                </div>
              ) : (
                myTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-4 rounded-xl bg-app-bg border border-border-subtle space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 rounded-md bg-app-surface border border-border-subtle text-[10px] font-bold text-content-secondary">
                          {ticket.category}
                        </span>
                        <h4 className="font-bold text-content-primary">{ticket.subject}</h4>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          ticket.status === 'RESOLVED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : ticket.status === 'IN_PROGRESS'
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </div>

                    <p className="text-content-secondary text-[11px] leading-relaxed bg-app-surface/60 p-2.5 rounded-lg border border-border-subtle/50">
                      {ticket.message}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-content-tertiary pt-1">
                      <span>Submitted on {new Date(ticket.createdAt).toLocaleDateString()}</span>
                      <span className="flex items-center space-x-1">
                        {ticket.allowTelemetryShare ? (
                          <span className="text-emerald-400 flex items-center">
                            <Eye className="w-3 h-3 mr-1" /> Telemetry Shared
                          </span>
                        ) : (
                          <span className="text-content-tertiary flex items-center">
                            <Lock className="w-3 h-3 mr-1" /> Strict Privacy Mode
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Admin Response if available */}
                    {ticket.adminReply && (
                      <div className="mt-2 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-purple-400">
                          <span className="flex items-center space-x-1">
                            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Support Admin Response
                          </span>
                          {ticket.repliedAt && (
                            <span className="text-[10px] text-content-tertiary font-normal">
                              {new Date(ticket.repliedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-content-primary text-xs leading-relaxed">
                          {ticket.adminReply}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer Disclaimer */}
        <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-[10px] text-content-tertiary">
          <span className="flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>End-to-end encrypted user privacy architecture</span>
          </span>
          <span>Response time: ~2-4 hours</span>
        </div>
      </div>
    </div>
  );
};
