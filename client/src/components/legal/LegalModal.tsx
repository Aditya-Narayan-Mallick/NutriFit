import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  Shield, 
  AlertTriangle, 
  Scale, 
  CheckCircle2, 
  HelpCircle, 
  Mail, 
  MessageSquare,
  Clock
} from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'terms' | 'privacy' | 'support';
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
}) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy' | 'support'>(initialTab);

  // Sync activeTab when modal opens with initialTab
  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0e1424] border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl text-slate-200 relative overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              {activeTab === 'support' ? <HelpCircle className="w-4 h-4" /> : <Scale className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {activeTab === 'support' ? 'NutriFit Support & Help Center' : 'NutriFit Policies & Legal'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {activeTab === 'support' ? 'Help guides & direct inquiry support' : 'Last updated: October 2026'}
              </p>
            </div>
          </div>
          
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="px-5 pt-3 pb-2 bg-slate-950/20 border-b border-slate-800/60 flex space-x-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'terms'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Terms of Service</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('support')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'support'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Support & Help</span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs text-slate-300 leading-relaxed font-normal">
          {activeTab === 'terms' && (
            <div className="space-y-4">
              
              {/* Important Medical Disclaimer Notice */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 space-y-1">
                <div className="flex items-center space-x-2 font-bold text-amber-400 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Important Medical & Health Disclaimer</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  NutriFit is an informational tracking application and does NOT provide medical advice, diagnosis, or clinical dietary treatment. Always consult a qualified physician or healthcare professional before initiating any fitness, diet, or caloric restriction program.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">1. Acceptance of Terms</h4>
                <p>
                  By registering an account, accessing, or using NutriFit (&ldquo;the Service&rdquo;), you acknowledge that you have read, understood, and agreed to be bound by these Terms of Service. If you do not agree to these terms, you may not access or use the application.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">2. Eligibility & Account Security</h4>
                <p>
                  You must be at least 18 years of age (or the age of majority in your jurisdiction) to create an account, or have verifiable parental/guardian consent. You are solely responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">3. Assumption of Risk & Physical Exercise</h4>
                <p>
                  Participating in physical training, weightlifting, cardiovascular workouts, and dietary changes involves inherent risks of injury or health complications. You agree that your participation in any exercise or workout regimen logged or referenced within NutriFit is voluntary, and you assume all associated risks. NutriFit disclaims any liability for injuries, strains, or accidents resulting from exercise routines.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">4. Nutritional & Caloric Calculations</h4>
                <p>
                  Energy expenditure calculations (Mifflin–St Jeor, TDEE), macronutrient estimates (AMDR), and automated meal parsing results are approximations based on general scientific models and user input. Actual metabolic rates and food contents vary. NutriFit does not warrant the clinical precision of any numerical nutritional output.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">5. Acceptable Use</h4>
                <p>
                  You agree not to misuse the Service, including attempting unauthorized access to server infrastructure, scraping system data, introducing malicious code, or submitting unlawful or abusive material via support channels.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">6. Limitation of Liability</h4>
                <p>
                  To the maximum extent permitted by applicable law, NutriFit and its operators shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your access to or inability to use the Service.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">7. Modifications to Terms</h4>
                <p>
                  We reserve the right to modify these Terms periodically. Continued use of NutriFit following any published updates constitutes acceptance of the amended terms.
                </p>
              </div>

            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-200 space-y-1">
                <div className="flex items-center space-x-2 font-bold text-blue-400 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Our Privacy Commitment</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  We respect your personal fitness journey. We collect only what is necessary to power your nutrition and workout tracking, and we do not sell your personal logs or biometric data to third-party advertising brokers.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">1. Information We Collect</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li><strong className="text-white">Account Details:</strong> Email address and encrypted (hashed) password.</li>
                  <li><strong className="text-white">Profile & Biometrics:</strong> Optional height, weight, activity level, training experience, and target goals entered by you.</li>
                  <li><strong className="text-white">Activity Logs:</strong> Meals logged, custom foods, exercise sets, reps, and workout volume.</li>
                  <li><strong className="text-white">Technical Logs:</strong> Basic device information and session tokens necessary to authenticate requests and secure the application.</li>
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">2. How We Use Your Information</h4>
                <p>
                  We use your information exclusively to:
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-300 mt-1">
                  <li>Compute personalized maintenance calories, macro targets, and workout volume trends.</li>
                  <li>Store your historical meal and exercise logs for your personal review.</li>
                  <li>Maintain application security, authenticate sessions, and respond to support inquiries.</li>
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">3. Data Sharing & Third Parties</h4>
                <p>
                  We do not sell, rent, or trade your personal biometric information. Data is processed solely through trusted infrastructure hosting providers (e.g., cloud database and server hosting) bound by strict confidentiality and security standards. Data is disclosed only when required by valid legal process.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">4. Data Security</h4>
                <p>
                  We implement industry-standard safeguards, including TLS encryption in transit, one-way password hashing (bcrypt), and account-level access controls to protect your data against unauthorized access.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">5. Your Rights & Data Retention</h4>
                <p>
                  You have the right to access, update, or correct your personal metrics at any time within your profile. You may also request deletion of your account and associated records by submitting an inquiry through our Help Desk.
                </p>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white mb-1.5">6. Updates to This Policy</h4>
                <p>
                  We may update this Privacy Policy from time to time. Any material changes will be reflected with a revised &ldquo;Last updated&rdquo; date at the top of this document.
                </p>
              </div>

            </div>
          )}

          {activeTab === 'support' && (
            <div className="space-y-4">
              
              {/* Direct Support Card */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-blue-950/40 via-slate-900/60 to-indigo-950/40 border border-blue-500/20 space-y-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Direct Support Inquiry</h4>
                    <p className="text-[11px] text-slate-400">Our customer care and technical team typically replies within 24 hours.</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                  <div className="text-xs">
                    <span className="text-slate-400 block text-[11px]">Official Support Email:</span>
                    <a 
                      href="mailto:support@nutrifit.io" 
                      className="font-mono text-blue-400 font-semibold hover:underline"
                    >
                      support@nutrifit.io
                    </a>
                  </div>

                  <a
                    href="mailto:support@nutrifit.io?subject=NutriFit%20User%20Support%20Request"
                    className="inline-flex items-center justify-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-600/20"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send Support Email</span>
                  </a>
                </div>
              </div>

              {/* In-App Help Desk Notice */}
              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <span>In-App Help Desk Ticketing</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Already have an account? Log in and open the <strong className="text-slate-200">Help Desk</strong> from your dashboard to create categorized support tickets (Nutrition, Workouts, Account, or Bug Reports) and track replies directly.
                </p>
                <div className="flex items-center space-x-1.5 text-[10px] text-slate-500 pt-0.5">
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>Average ticket response time: 2–4 hours</span>
                </div>
              </div>

              {/* Frequently Asked Questions */}
              <div className="space-y-2.5 pt-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Frequently Asked Questions</h4>

                <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-1">
                  <div className="font-semibold text-white text-xs">How does natural language meal logging work?</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Type what you ate in everyday sentences (e.g., &ldquo;2 scrambled eggs and 1 slice whole wheat toast&rdquo;). NutriFit analyzes the description and extracts calories, protein, carbs, and fats in seconds.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-1">
                  <div className="font-semibold text-white text-xs">How are daily calorie and macro targets calculated?</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    NutriFit uses the Mifflin–St Jeor formula to determine your Basal Metabolic Rate (BMR) and Total Daily Energy Expenditure (TDEE), mapped to Acceptable Macronutrient Distribution Ranges (AMDR) for your goal.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-1">
                  <div className="font-semibold text-white text-xs">Need help with login or credentials?</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    If you encounter an issue logging in, ensure your email address matches exactly, or email <a href="mailto:support@nutrifit.io" className="text-blue-400 underline">support@nutrifit.io</a> for account recovery assistance.
                  </p>
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            NutriFit · Evidence-based fitness tracking
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
