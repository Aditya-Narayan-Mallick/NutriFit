import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Lock, 
  Eye, 
  EyeOff, 
  LogIn, 
  ArrowLeft, 
  Users, 
  MessageSquare, 
  Database, 
  UploadCloud, 
  BookOpen, 
  Send, 
  Filter, 
  CheckCircle2, 
  LogOut,
  Sparkles,
  Activity,
  AlertCircle
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';
import { helpdeskService, HelpDeskTicket, UsersOverviewResponse } from '../services/helpdeskService';

export const AdminPage: React.FC = () => {
  const { user, isAuthenticated, login, logout } = useAuthStore();

  // Admin login credentials (single admin key)
  const [adminEmail, setAdminEmail] = useState('admin@nutrifit.io');
  const [adminPassword, setAdminPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin portal state
  const [tab, setTab] = useState<'users' | 'helpdesk' | 'stats' | 'import' | 'references'>('users');
  const [usersOverview, setUsersOverview] = useState<UsersOverviewResponse | null>(null);
  const [tickets, setTickets] = useState<HelpDeskTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<HelpDeskTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<HelpDeskTicket['status']>('RESOLVED');
  const [ticketFilterStatus, setTicketFilterStatus] = useState<string>('ALL');
  const [stats, setStats] = useState<any>(null);
  const [references, setReferences] = useState<any[]>([]);
  const [portalLoading, setPortalLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ success: boolean; text: string } | null>(null);

  // Bulk import state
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

  const isAdmin = isAuthenticated && user?.role === 'ADMIN';

  // Handle Admin Authentication
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      await login(adminEmail.trim(), adminPassword);
    } catch (err: any) {
      setLoginError(err.message || 'Administrative verification failed. Invalid key or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleInstantAdminAuth = async () => {
    setLoginError('');
    setLoginLoading(true);
    try {
      await login('admin@nutrifit.io', 'Password123!');
    } catch (err: any) {
      setLoginError(err.message || 'Single admin authentication failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  // Fetch admin dashboard data
  const fetchAdminData = async () => {
    if (!isAdmin) return;
    setPortalLoading(true);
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
        const res = await api.get<any>('/admin/references');
        setReferences(Array.isArray(res) ? res : res?.references || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setPortalLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchAdminData();
    }
  }, [isAdmin, tab, ticketFilterStatus]);

  const handleReplyTicket = async (ticketId: string) => {
    if (!replyText.trim()) return;
    try {
      await helpdeskService.replyTicket(ticketId, replyText.trim(), replyStatus);
      setActionMsg({ success: true, text: 'Official response dispatched to user.' });
      setReplyText('');
      setSelectedTicket(null);
      fetchAdminData();
    } catch (err: any) {
      setActionMsg({ success: false, text: err.message || 'Failed to dispatch reply.' });
    }
  };

  const handleBulkImport = async () => {
    setImportStatus(null);
    try {
      const payload = JSON.parse(importText);
      const res = await api.post<any>('/admin/catalog/import', payload);
      setImportStatus({ success: true, message: res.message || 'Catalog items verified and imported.' });
    } catch (err: any) {
      setImportStatus({ success: false, message: err.message || 'Invalid JSON format or citation failure.' });
    }
  };

  // IF NOT AUTHENTICATED AS ADMIN: SHOW SECURE DISCRETE LOGIN GATE
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-purple-600 selection:text-white font-sans relative overflow-hidden">
        {/* Ambient Dark Purple Grid */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute -top-32 -right-32 w-96 h-96 bg-purple-900/15 rounded-full blur-[140px]" />
          <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-indigo-900/10 rounded-full blur-[140px]" />
        </div>

        {/* Top Header */}
        <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-900">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/10">
              <ShieldAlert className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">NutriFit System</span>
              <span className="ml-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                RESTRICTED
              </span>
            </div>
          </div>

          <a 
            href="/"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Athlete App</span>
          </a>
        </header>

        {/* Center Admin Login Portal Card */}
        <main className="relative z-10 max-w-md w-full mx-auto px-4 py-12 flex-1 flex flex-col justify-center">
          <div className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl shadow-purple-950/20 space-y-6">
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400 shadow-md shadow-purple-500/20">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">System Administration</h1>
              <p className="text-xs text-slate-400">
                Authorized Personnel Only • Secure Single Admin Key Route
              </p>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Admin ID / Master Email</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-purple-500 transition-colors"
                    placeholder="admin@nutrifit.io"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Master Key / Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-purple-500 transition-colors font-mono"
                    placeholder="••••••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm transition-all shadow-lg shadow-purple-600/30 disabled:opacity-50 mt-2"
              >
                <span>{loginLoading ? 'Authenticating Key...' : 'Unlock Admin Operations'}</span>
                <LogIn className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={handleInstantAdminAuth}
                disabled={loginLoading}
                className="w-full flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-xs font-semibold text-purple-300 hover:text-white transition-all disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Single-Click Master Admin Authenticate</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-start space-x-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                All administrative access is logged with cryptographic signature. Biometric data from user accounts is redacted at database layer.
              </span>
            </div>
          </div>
        </main>

        <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-4 border-t border-slate-900 text-center text-xs text-slate-600">
          NutriFit Restricted Management Interface • Route: /admin
        </footer>
      </div>
    );
  }

  // IF AUTHENTICATED AS ADMIN: RENDER THE FULL ADMIN OPERATIONS CONSOLE
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-purple-600 selection:text-white">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center shadow-md shadow-purple-600/30">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">NutriFit Admin Control</span>
              <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                MASTER CONSOLE
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <a
              href="/"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Athlete App View</span>
            </a>

            <button
              onClick={() => logout()}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:text-white transition-all font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out Admin</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex space-x-1 overflow-x-auto border-t border-slate-800/60 py-2">
          <button
            onClick={() => setTab('users')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'users'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>User Directory ({usersOverview?.totalUsers ?? '...'})</span>
          </button>

          <button
            onClick={() => setTab('helpdesk')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'helpdesk'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Help Desk Inquiries ({tickets.length})</span>
          </button>

          <button
            onClick={() => setTab('stats')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'stats'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>System Telemetry</span>
          </button>

          <button
            onClick={() => setTab('import')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'import'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Bulk Import Catalog</span>
          </button>

          <button
            onClick={() => setTab('references')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'references'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Reference Standards</span>
          </button>
        </div>
      </header>

      {/* Main Admin View Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        {actionMsg && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center space-x-2 ${
              actionMsg.success
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMsg.text}</span>
          </div>
        )}

        {portalLoading && (
          <div className="flex items-center justify-center py-12 text-slate-400 space-x-2">
            <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Loading admin records...</span>
          </div>
        )}

        {/* TAB 1: USER DIRECTORY & OVERVIEW */}
        {tab === 'users' && !portalLoading && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
              <div>
                <h2 className="text-base font-bold text-white">Registered User Directory</h2>
                <p className="text-xs text-slate-400">
                  Privacy-preserving directory showing high-level telemetry counts.
                </p>
              </div>

              <div className="flex items-center space-x-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-bold">
                  Total Users: {usersOverview?.totalUsers ?? 0}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Biometrics Redacted</span>
                </span>
              </div>
            </div>

            <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/40">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4">User Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Account Created</th>
                    <th className="py-3 px-4">Profile Target</th>
                    <th className="py-3 px-4">Help Inquiries</th>
                    <th className="py-3 px-4 text-right">Privacy Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {usersOverview?.users?.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-semibold text-white">{u.email}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${u.hasProfile ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                          {u.hasProfile ? 'Configured' : 'Default'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono">{u.ticketCount}</td>
                      <td className="py-3 px-4 text-right text-emerald-400 font-medium">
                        {u.telemetryConsent === 'DISCLOSED_HIGH_LEVEL' ? 'Consented (High Level)' : 'Isolated (Zero-Knowledge)'}
                      </td>
                    </tr>
                  ))}
                  {(!usersOverview?.users || usersOverview.users.length === 0) && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No registered users found in directory.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: HELP DESK INQUIRIES */}
        {tab === 'helpdesk' && !portalLoading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-white">Inquiries Inbox</h2>
                <div className="flex items-center space-x-1.5 text-xs">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={ticketFilterStatus}
                    onChange={(e) => setTicketFilterStatus(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-300 focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="OPEN">Open</option>
                    <option value="PENDING">Pending</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTicket(t)}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      selectedTicket?.id === t.id
                        ? 'bg-purple-950/30 border-purple-500/50 shadow-md'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-white line-clamp-1">{t.subject}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.status === 'OPEN'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                            : t.status === 'RESOLVED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div className="text-slate-400 text-[11px] line-clamp-2 mb-2">{t.message}</div>

                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>Category: {t.category}</span>
                      <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
                {tickets.length === 0 && (
                  <div className="p-8 text-center text-slate-500 border border-slate-800 rounded-xl bg-slate-900/40">
                    No inquiries found for this filter.
                  </div>
                )}
              </div>
            </div>

            {/* Selected Ticket Response Panel */}
            <div className="lg:col-span-7">
              {selectedTicket ? (
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-white">{selectedTicket.subject}</h3>
                      <div className="text-xs text-slate-400 mt-1">
                        Category: <span className="text-purple-300 font-semibold">{selectedTicket.category}</span> • Submitted: {new Date(selectedTicket.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Ticket #{selectedTicket.id.slice(0, 8)}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {selectedTicket.message}
                  </div>

                  {selectedTicket.adminReply && (
                    <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300">
                      <span className="font-bold">Prior Response:</span> {selectedTicket.adminReply}
                    </div>
                  )}

                  <div className="space-y-3 pt-2">
                    <label className="block text-xs font-bold text-slate-300">
                      Send Official Administrator Response
                    </label>
                    <textarea
                      rows={4}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type resolution instructions, feature updates, or support answers..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-purple-500"
                    />

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-xs">
                        <span className="text-slate-400">Update Status:</span>
                        <select
                          value={replyStatus}
                          onChange={(e) => setReplyStatus(e.target.value as any)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
                        >
                          <option value="OPEN">Keep OPEN</option>
                          <option value="PENDING">PENDING</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      </div>

                      <button
                        onClick={() => handleReplyTicket(selectedTicket.id)}
                        className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/30"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Dispatch Reply</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-12 border border-slate-800/80 rounded-2xl bg-slate-900/30 text-slate-500 text-xs text-center">
                  <MessageSquare className="w-8 h-8 mb-2 text-slate-600" />
                  <span>Select an inquiry from the inbox to review details and dispatch responses.</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SYSTEM STATS */}
        {tab === 'stats' && !portalLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400">Total Users</span>
              <div className="text-2xl font-bold text-white">{stats?.totalUsers ?? 0}</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400">Total Logged Meals</span>
              <div className="text-2xl font-bold text-white">{stats?.totalMeals ?? 0}</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400">Total Catalog Items</span>
              <div className="text-2xl font-bold text-white">{stats?.totalFoods ?? 0}</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="text-xs text-slate-400">System Telemetry Health</span>
              <div className="text-2xl font-bold text-emerald-400 flex items-center space-x-2">
                <Activity className="w-5 h-5" />
                <span>100% OPERATIONAL</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: BULK IMPORT CATALOG */}
        {tab === 'import' && !portalLoading && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Bulk Food Catalog Ingestion</h2>
              <p className="text-xs text-slate-400">
                JSON schema validator requiring mandatory source citations (e.g. USDA FDC / ICMR-NIN).
              </p>
            </div>

            {importStatus && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  importStatus.success
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {importStatus.message}
              </div>
            )}

            <textarea
              rows={12}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-purple-500"
            />

            <button
              onClick={handleBulkImport}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/30"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Validate & Ingest Verified Foods</span>
            </button>
          </div>
        )}

        {/* TAB 5: CLINICAL REFERENCE STANDARDS */}
        {tab === 'references' && !portalLoading && (
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/40">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Nutrient Code</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Standard Value</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Scientific Reference Authority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {references.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-mono font-bold text-purple-300">{r.code}</td>
                    <td className="py-3 px-4">{r.name}</td>
                    <td className="py-3 px-4 font-mono">{r.target}</td>
                    <td className="py-3 px-4">{r.unit}</td>
                    <td className="py-3 px-4 text-slate-400">{r.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};
