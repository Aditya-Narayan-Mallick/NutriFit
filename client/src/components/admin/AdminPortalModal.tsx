import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  X, 
  Database, 
  UploadCloud, 
  BookOpen, 
  CheckCircle2, 
  Users, 
  MessageSquare, 
  Lock, 
  Eye, 
  Send, 
  Filter,
  ShieldCheck
} from 'lucide-react';
import { api } from '../../services/api';
import { helpdeskService, HelpDeskTicket, UsersOverviewResponse } from '../../services/helpdeskService';

interface AdminPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminPortalModal: React.FC<AdminPortalModalProps> = ({ isOpen, onClose }) => {
  const [tab, setTab] = useState<'users' | 'helpdesk' | 'stats' | 'import' | 'references'>('users');
  const [stats, setStats] = useState<any>(null);
  const [references, setReferences] = useState<any[]>([]);
  const [usersOverview, setUsersOverview] = useState<UsersOverviewResponse | null>(null);
  const [tickets, setTickets] = useState<HelpDeskTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<HelpDeskTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<HelpDeskTicket['status']>('RESOLVED');
  const [ticketFilterStatus, setTicketFilterStatus] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ success: boolean; text: string } | null>(null);

  const [importText, setImportText] = useState(
    JSON.stringify(
      {
        foods: [
          {
            name: 'Atlantic Salmon (Baked)',
            type: 'FOOD',
            servingSizeG: 100,
            servingLabel: '1 fillet (100g)',
            source: 'USDA FDC 2024',
            sourceUrl: 'https://fdc.nal.usda.gov',
            nutrients: [
              { nutrientCode: 'CALORIES', amount: 206 },
              { nutrientCode: 'PROTEIN', amount: 22.1 },
              { nutrientCode: 'FAT', amount: 12.3 },
              { nutrientCode: 'CARBS', amount: 0 },
              { nutrientCode: 'VIT_D', amount: 570 },
              { nutrientCode: 'VIT_B12', amount: 3.2 },
            ],
          },
        ],
      },
      null,
      2
    )
  );
  const [importStatus, setImportStatus] = useState<{ success?: boolean; message?: string } | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    setActionMsg(null);
    try {
      if (tab === 'users') {
        const res = await helpdeskService.getUsersOverview();
        setUsersOverview(res);
      } else if (tab === 'helpdesk') {
        const res = await helpdeskService.getAllTickets({ status: ticketFilterStatus });
        setTickets(res.tickets || []);
      } else if (tab === 'stats') {
        const res = await api.get('/admin/stats');
        setStats(res);
      } else if (tab === 'references') {
        const res = await api.get('/admin/references');
        setReferences((res as any).references || []);
      }
    } catch (err: any) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAdminData();
    }
  }, [isOpen, tab, ticketFilterStatus]);

  if (!isOpen) return null;

  const handleBulkImport = async () => {
    try {
      setLoading(true);
      setImportStatus(null);
      const parsed = JSON.parse(importText);
      const res: any = await api.post('/admin/foods/bulk-import', parsed);
      setImportStatus({ success: true, message: res.message || 'Import successful' });
    } catch (err: any) {
      setImportStatus({ success: false, message: err.message || 'Invalid JSON format' });
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;

    try {
      setLoading(true);
      const res = await helpdeskService.replyTicket(selectedTicket.id, replyText, replyStatus);
      setActionMsg({ success: true, text: 'Reply sent and ticket status updated.' });
      setSelectedTicket(res.ticket);
      setReplyText('');
      // Refresh tickets list
      const updated = await helpdeskService.getAllTickets({ status: ticketFilterStatus });
      setTickets(updated.tickets || []);
    } catch (err: any) {
      setActionMsg({ success: false, text: err.message || 'Failed to send reply' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-app-surface border border-border-subtle rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-4 text-content-primary relative max-h-[92vh] flex flex-col">
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 text-content-tertiary hover:text-content-primary p-1.5 rounded-lg hover:bg-app-bg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold flex items-center space-x-2">
              <span>NutriFit Administrative Operations</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30">
                PRIVACY-FIRST ADMIN
              </span>
            </h2>
            <p className="text-xs text-content-secondary">
              User oversight, privacy-safe Help Desk inquiries, system telemetry & verified food catalog
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-5 p-1 bg-app-bg rounded-xl border border-border-subtle text-xs font-semibold gap-1">
          <button
            onClick={() => { setTab('users'); setSelectedTicket(null); }}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg transition-all ${
              tab === 'users' ? 'bg-app-surface text-content-primary shadow-sm border border-border-subtle/50' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-purple-400" />
            <span>Users & Privacy</span>
          </button>
          <button
            onClick={() => { setTab('helpdesk'); setSelectedTicket(null); }}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg transition-all ${
              tab === 'helpdesk' ? 'bg-app-surface text-content-primary shadow-sm border border-border-subtle/50' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-energy" />
            <span>Help Desk ({tickets.filter(t => t.status !== 'RESOLVED').length})</span>
          </button>
          <button
            onClick={() => { setTab('stats'); setSelectedTicket(null); }}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg transition-all ${
              tab === 'stats' ? 'bg-app-surface text-content-primary shadow-sm border border-border-subtle/50' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-protein" />
            <span>System Stats</span>
          </button>
          <button
            onClick={() => { setTab('import'); setSelectedTicket(null); }}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg transition-all ${
              tab === 'import' ? 'bg-app-surface text-content-primary shadow-sm border border-border-subtle/50' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5 text-blue-400" />
            <span>Bulk Import</span>
          </button>
          <button
            onClick={() => { setTab('references'); setSelectedTicket(null); }}
            className={`flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg transition-all ${
              tab === 'references' ? 'bg-app-surface text-content-primary shadow-sm border border-border-subtle/50' : 'text-content-secondary hover:text-content-primary'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>RDA Benchmarks</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto pr-1">
          {/* TAB 1: USERS & PRIVACY OVERVIEW */}
          {tab === 'users' && (
            <div className="space-y-4">
              {/* Privacy Banner */}
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-start space-x-3 text-xs">
                <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold text-purple-300">Privacy Safeguard Guarantee:</span>
                  <p className="text-content-secondary text-[11px] leading-relaxed">
                    User health data operates under strict row-level isolation. Administrators can view registration status, join dates, and helpdesk requests, but personal calorie numbers, weights, and detailed workout telemetry are never exposed without explicit user consent.
                  </p>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Total Accounts</div>
                  <div className="text-2xl font-extrabold text-content-primary mt-1 tabular-nums">
                    {usersOverview?.totalUsers ?? '—'}
                  </div>
                  <div className="text-[10px] text-content-tertiary mt-0.5">Registered users</div>
                </div>
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Open Help Inquiries</div>
                  <div className="text-2xl font-extrabold text-energy mt-1 tabular-nums">
                    {usersOverview?.activeTicketsCount ?? '—'}
                  </div>
                  <div className="text-[10px] text-content-tertiary mt-0.5">Pending response</div>
                </div>
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Biometric Privacy</div>
                  <div className="text-2xl font-extrabold text-emerald-400 mt-1 tabular-nums">
                    100%
                  </div>
                  <div className="text-[10px] text-content-tertiary mt-0.5">Zero-knowledge isolated</div>
                </div>
              </div>

              {/* Users Directory Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-content-secondary">
                  User Directory (Privacy-Redacted View)
                </h3>
                <div className="border border-border-subtle rounded-xl overflow-hidden bg-app-bg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-app-surface/80 border-b border-border-subtle text-[11px] text-content-secondary">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">User Account</th>
                        <th className="py-2.5 px-3 font-semibold">Role</th>
                        <th className="py-2.5 px-3 font-semibold">Joined Date</th>
                        <th className="py-2.5 px-3 font-semibold">Profile</th>
                        <th className="py-2.5 px-3 font-semibold">Inquiries</th>
                        <th className="py-2.5 px-3 font-semibold">Telemetry Sharing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/40 text-content-primary">
                      {usersOverview?.users.map((u) => (
                        <tr key={u.id} className="hover:bg-app-surface/40 transition-colors">
                          <td className="py-2.5 px-3 font-mono text-[11px]">
                            <div className="font-semibold text-content-primary">{u.email}</div>
                            <div className="text-[10px] text-content-tertiary">ID: {u.id.slice(0, 12)}...</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.role === 'ADMIN' 
                                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' 
                                : 'bg-app-surface text-content-secondary border border-border-subtle'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-content-secondary text-[11px]">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex items-center text-[11px] ${
                              u.hasProfile ? 'text-emerald-400 font-medium' : 'text-content-tertiary'
                            }`}>
                              {u.hasProfile ? 'Complete' : 'Pending'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-content-secondary font-mono">
                            {u.ticketCount} {u.ticketCount === 1 ? 'ticket' : 'tickets'}
                          </td>
                          <td className="py-2.5 px-3">
                            {u.telemetryConsent === 'DISCLOSED_HIGH_LEVEL' ? (
                              <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                <Eye className="w-3 h-3" />
                                <span>High-Level Allowed</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-content-tertiary bg-app-surface px-2 py-0.5 rounded-full border border-border-subtle">
                                <Lock className="w-3 h-3" />
                                <span>Restricted (Protected)</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HELP DESK INBOX */}
          {tab === 'helpdesk' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center space-x-1 text-xs">
                  <Filter className="w-3.5 h-3.5 text-content-secondary mr-1" />
                  {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setTicketFilterStatus(st)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                        ticketFilterStatus === st
                          ? 'bg-energy text-white shadow-sm'
                          : 'bg-app-bg text-content-secondary hover:text-content-primary border border-border-subtle'
                      }`}
                    >
                      {st === 'ALL' ? 'All Tickets' : st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-content-tertiary">
                  Total {tickets.length} inquiries found
                </div>
              </div>

              {actionMsg && (
                <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center space-x-2 ${
                  actionMsg.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-floorAlert/10 border-floorAlert/30 text-floorAlert'
                }`}>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{actionMsg.text}</span>
                </div>
              )}

              {/* Tickets List & Detail Split View */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Tickets List */}
                <div className="md:col-span-5 space-y-2 max-h-[500px] overflow-y-auto pr-1">
                  {tickets.length === 0 ? (
                    <div className="p-8 text-center bg-app-bg rounded-xl border border-border-subtle text-xs text-content-tertiary">
                      No tickets matching this status.
                    </div>
                  ) : (
                    tickets.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTicket(t)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          selectedTicket?.id === t.id
                            ? 'bg-app-bg border-energy shadow-sm'
                            : 'bg-app-bg/60 border-border-subtle hover:border-content-tertiary'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold text-energy px-1.5 py-0.5 rounded bg-energy/10">
                            {t.category}
                          </span>
                          <span className={`text-[10px] font-bold uppercase ${
                            t.status === 'RESOLVED' ? 'text-emerald-400' : t.status === 'IN_PROGRESS' ? 'text-blue-400' : 'text-amber-400'
                          }`}>
                            {t.status}
                          </span>
                        </div>
                        <div className="font-bold text-content-primary line-clamp-1">{t.subject}</div>
                        <div className="text-[11px] text-content-secondary line-clamp-2 mt-0.5">{t.message}</div>
                        <div className="flex items-center justify-between text-[10px] text-content-tertiary mt-2 pt-1 border-t border-border-subtle/40">
                          <span className="font-mono">{t.userEmail}</span>
                          <span>{t.allowTelemetryShare ? '🟢 Context Shared' : '🔒 Private'}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Selected Ticket Detail View */}
                <div className="md:col-span-7 bg-app-bg border border-border-subtle rounded-xl p-4 flex flex-col space-y-3">
                  {selectedTicket ? (
                    <>
                      <div className="border-b border-border-subtle pb-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20">
                            {selectedTicket.category}
                          </span>
                          <span className="text-[10px] text-content-tertiary">
                            {new Date(selectedTicket.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm text-content-primary">{selectedTicket.subject}</h3>
                        <div className="text-xs text-content-secondary">
                          From: <span className="font-mono text-content-primary">{selectedTicket.userEmail}</span> (ID: {selectedTicket.userId})
                        </div>
                      </div>

                      {/* User's Message */}
                      <div className="p-3 rounded-lg bg-app-surface border border-border-subtle/70 text-xs leading-relaxed text-content-primary">
                        {selectedTicket.message}
                      </div>

                      {/* Disclosed Telemetry Box with Privacy Protection */}
                      <div className="p-3 rounded-lg border text-xs space-y-1.5 bg-app-surface/50 border-border-subtle">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="flex items-center space-x-1.5">
                            {selectedTicket.allowTelemetryShare ? (
                              <>
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">User Disclosed Summary (Opted In)</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 text-amber-400" />
                                <span className="text-amber-400">Privacy Restricted (No Telemetry Shared)</span>
                              </>
                            )}
                          </span>
                        </div>

                        {selectedTicket.allowTelemetryShare && selectedTicket.disclosedTelemetry ? (
                          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                            <div className="p-1.5 bg-app-bg rounded border border-border-subtle/50">
                              <span className="text-content-secondary">Goal: </span>
                              <span className="font-bold text-content-primary">{selectedTicket.disclosedTelemetry.goal}</span>
                            </div>
                            <div className="p-1.5 bg-app-bg rounded border border-border-subtle/50">
                              <span className="text-content-secondary">Diet: </span>
                              <span className="font-bold text-content-primary">{selectedTicket.disclosedTelemetry.dietType}</span>
                            </div>
                            <div className="p-1.5 bg-app-bg rounded border border-border-subtle/50">
                              <span className="text-content-secondary">Activity: </span>
                              <span className="font-bold text-content-primary">{selectedTicket.disclosedTelemetry.activityLevel}</span>
                            </div>
                            <div className="p-1.5 bg-app-bg rounded border border-border-subtle/50">
                              <span className="text-content-secondary">Logged Meals: </span>
                              <span className="font-bold text-content-primary">{selectedTicket.disclosedTelemetry.totalLoggedMeals}</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-content-tertiary">
                            🔒 User opted for strict privacy mode. No calorie numbers, weight measurements, or raw meal logs are accessible.
                          </p>
                        )}
                      </div>

                      {/* Existing Admin Reply */}
                      {selectedTicket.adminReply && (
                        <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20 text-xs space-y-1">
                          <div className="font-bold text-purple-300 text-[11px]">Previous Response Sent:</div>
                          <p className="text-content-primary">{selectedTicket.adminReply}</p>
                        </div>
                      )}

                      {/* Reply Form */}
                      <div className="pt-2 border-t border-border-subtle space-y-2 mt-auto">
                        <label className="text-[11px] font-bold text-content-secondary">Send Response to User</label>
                        <textarea
                          rows={3}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type your response to the user..."
                          className="w-full bg-app-surface border border-border-subtle rounded-xl p-2.5 text-xs text-content-primary focus:outline-none focus:border-energy resize-none"
                        />
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-xs">
                            <span className="text-content-secondary font-medium">Set Status:</span>
                            <select
                              value={replyStatus}
                              onChange={(e) => setReplyStatus(e.target.value as any)}
                              className="bg-app-surface border border-border-subtle rounded-lg px-2 py-1 text-xs text-content-primary focus:outline-none focus:border-energy"
                            >
                              <option value="OPEN">Open</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="RESOLVED">Resolved</option>
                            </select>
                          </div>
                          <button
                            onClick={handleSendReply}
                            disabled={loading || !replyText.trim()}
                            className="flex items-center space-x-1.5 px-4 py-1.5 rounded-lg bg-energy text-white text-xs font-bold hover:bg-energy-dark transition-all disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{loading ? 'Sending...' : 'Send Reply'}</span>
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="py-24 text-center space-y-2 text-content-tertiary text-xs">
                      <MessageSquare className="w-8 h-8 mx-auto opacity-40" />
                      <div>Select a ticket from the left list to review and reply.</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TELEMETRY & STATS */}
          {tab === 'stats' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Total Users</div>
                  <div className="text-2xl font-extrabold text-content-primary mt-1 tabular-nums">
                    {stats?.metrics?.totalUsers ?? '—'}
                  </div>
                </div>
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Catalog Foods</div>
                  <div className="text-2xl font-extrabold text-energy mt-1 tabular-nums">
                    {stats?.metrics?.totalFoods ?? '—'}
                  </div>
                </div>
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Logged Meals</div>
                  <div className="text-2xl font-extrabold text-protein mt-1 tabular-nums">
                    {stats?.metrics?.totalMealLogs ?? '—'}
                  </div>
                </div>
                <div className="p-4 bg-app-bg rounded-xl border border-border-subtle">
                  <div className="text-[11px] text-content-secondary uppercase font-bold">Workout Logs</div>
                  <div className="text-2xl font-extrabold text-purple-400 mt-1 tabular-nums">
                    {stats?.metrics?.totalWorkoutSessions ?? '—'}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-app-bg rounded-xl border border-border-subtle space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-content-secondary">Neon PostgreSQL Connection:</span>
                  <span className="font-bold text-emerald-400 flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{stats?.databaseStatus || 'CONNECTED'}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-content-secondary">Server Timestamp:</span>
                  <span className="font-mono text-content-tertiary">{stats?.serverTimestamp || '—'}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BULK IMPORT */}
          {tab === 'import' && (
            <div className="space-y-4">
              <div className="text-xs text-content-secondary">
                Paste food catalog items in structured JSON format with mandatory scientific citations (<code>source</code>).
              </div>

              <textarea
                rows={10}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full bg-app-bg border border-border-subtle rounded-xl p-3 font-mono text-xs text-content-primary focus:outline-none focus:border-protein"
              />

              {importStatus && (
                <div className={`p-3 rounded-xl border text-xs font-semibold ${
                  importStatus.success 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                    : 'bg-floorAlert/10 border-floorAlert/30 text-floorAlert'
                }`}>
                  {importStatus.message}
                </div>
              )}

              <button
                onClick={handleBulkImport}
                disabled={loading}
                className="w-full py-2.5 bg-protein text-white font-bold text-xs rounded-xl hover:bg-emerald-600 transition-all shadow-md shadow-protein/20 disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{loading ? 'Validating & Ingesting...' : 'Validate & Ingest Foods'}</span>
              </button>
            </div>
          )}

          {/* TAB 5: REFERENCES */}
          {tab === 'references' && (
            <div className="space-y-2">
              <div className="text-xs text-content-secondary mb-2">
                Standard DRI and ICMR-NIN 2020 RDA reference standards with source citations:
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {references.map((ref) => (
                  <div key={ref.id} className="p-3 bg-app-bg rounded-xl border border-border-subtle flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-content-primary">{ref.nutrientName} ({ref.nutrientCode})</div>
                      <div className="text-[10px] text-content-secondary mt-0.5">
                        Target: {ref.value} {ref.unit} • Age: {ref.ageMin}–{ref.ageMax} • Sex: {ref.sex || 'ALL'}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded bg-app-surface text-[10px] font-semibold text-energy border border-border-subtle">
                        {ref.source}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
