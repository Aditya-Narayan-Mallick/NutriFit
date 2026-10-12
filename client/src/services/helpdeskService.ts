import { api } from './api';

export interface HelpDeskTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  category: 'NUTRITION' | 'WORKOUT' | 'ACCOUNT_PRIVACY' | 'BUG_REPORT' | 'OTHER';
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
  updatedAt: string;
  adminReply?: string;
  repliedAt?: string;
  allowTelemetryShare: boolean;
  disclosedTelemetry?: {
    goal?: string;
    dietType?: string;
    activityLevel?: string;
    totalLoggedMeals?: number;
    totalWorkoutsCompleted?: number;
  } | null;
}

export interface UserOverviewItem {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  hasProfile: boolean;
  ticketCount: number;
  telemetryConsent: 'RESTRICTED' | 'DISCLOSED_HIGH_LEVEL';
}

export interface UsersOverviewResponse {
  totalUsers: number;
  activeTicketsCount: number;
  privacyProtectedPercent: number;
  users: UserOverviewItem[];
}

export const helpdeskService = {
  // User methods
  async submitTicket(data: {
    subject: string;
    category: HelpDeskTicket['category'];
    message: string;
    allowTelemetryShare: boolean;
  }): Promise<{ message: string; ticket: HelpDeskTicket }> {
    return api.post('/helpdesk/tickets', data);
  },

  async getMyTickets(): Promise<{ tickets: HelpDeskTicket[] }> {
    return api.get('/helpdesk/my-tickets');
  },

  // Admin methods
  async getUsersOverview(): Promise<UsersOverviewResponse> {
    return api.get('/admin/users');
  },

  async getAllTickets(filter?: { status?: string; category?: string }): Promise<{ total: number; tickets: HelpDeskTicket[] }> {
    const params = new URLSearchParams();
    if (filter?.status && filter.status !== 'ALL') params.append('status', filter.status);
    if (filter?.category && filter.category !== 'ALL') params.append('category', filter.category);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return api.get(`/admin/helpdesk/tickets${queryString}`);
  },

  async replyTicket(ticketId: string, reply: string, status?: HelpDeskTicket['status']): Promise<{ message: string; ticket: HelpDeskTicket }> {
    return api.patch(`/admin/helpdesk/tickets/${ticketId}`, { reply, status });
  },
};
