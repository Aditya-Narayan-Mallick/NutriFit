/**
 * Smart Email Domain Typo Detection and Correction Utility
 * Detects common typos for popular email providers (Gmail, Outlook/Hotmail, Yahoo, iCloud)
 * and provides canonical corrections.
 */

export interface ProviderRule {
  name: string;
  canonicalDomain: string;
  allowedDomains: string[];
  knownTypoDomains: string[];
  prefixMatches: string[];
}

export const POPULAR_PROVIDERS: ProviderRule[] = [
  {
    name: 'Gmail',
    canonicalDomain: 'gmail.com',
    allowedDomains: ['gmail.com', 'googlemail.com'],
    knownTypoDomains: [
      'gmai.com', 'gmaill.com', 'gamil.com', 'gmial.com', 'gmale.com',
      'gmail.con', 'gmail.co', 'gmail.comm', 'gmail.coom', 'gmail.cm',
      'gmail.cpm', 'gmail.om', 'gmail.comy', 'gmai.con', 'gmaill.co', 'gmaill.con'
    ],
    prefixMatches: ['gmail.', 'gmai.', 'gamil.', 'gmial.', 'gmaill.', 'googlemail.']
  },
  {
    name: 'Outlook',
    canonicalDomain: 'outlook.com',
    allowedDomains: ['outlook.com', 'hotmail.com', 'live.com', 'msn.com'],
    knownTypoDomains: [
      'outlok.com', 'outloo.com', 'outllok.com', 'outlook.con',
      'outlook.co', 'outlook.comm', 'outlook.comy', 'outlook.cm',
      'hotmial.com', 'hotmaill.com', 'hotmail.con', 'hotmail.co',
      'hotmail.comy', 'hotmail.comm'
    ],
    prefixMatches: ['outlook.', 'outlok.', 'hotmail.', 'hotmial.', 'live.', 'msn.']
  },
  {
    name: 'Yahoo',
    canonicalDomain: 'yahoo.com',
    allowedDomains: [
      'yahoo.com', 'yahoo.co.in', 'yahoo.co.uk', 'yahoo.ca',
      'yahoo.com.au', 'yahoo.fr', 'yahoo.de', 'yahoo.es', 'yahoo.it', 'ymail.com'
    ],
    knownTypoDomains: [
      'yaho.com', 'yahooo.com', 'yahu.com', 'yaho.con',
      'yahoo.con', 'yahoo.co', 'yahoo.comm', 'yahoo.comy', 'yahoo.cm'
    ],
    prefixMatches: ['yahoo.', 'yaho.', 'yahooo.', 'ymail.']
  },
  {
    name: 'iCloud',
    canonicalDomain: 'icloud.com',
    allowedDomains: ['icloud.com', 'me.com', 'mac.com'],
    knownTypoDomains: [
      'iclou.com', 'iclod.com', 'icloud.con', 'icloud.co',
      'icloud.comm', 'icloud.comy', 'icloud.cm'
    ],
    prefixMatches: ['icloud.', 'iclou.']
  }
];

export interface EmailTypoResult {
  hasTypo: boolean;
  originalEmail: string;
  suggestedEmail?: string;
  suggestedDomain?: string;
  originalDomain?: string;
  providerName?: string;
  isEnforcedCorrection: boolean;
  message?: string;
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/**
 * Validates whether an email has an accidental typo in its domain for major providers.
 */
export function checkEmailTypo(email: string): EmailTypoResult {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');

  if (atIndex === -1 || atIndex === 0 || atIndex === trimmed.length - 1) {
    return { hasTypo: false, originalEmail: email, isEnforcedCorrection: false };
  }

  const localPart = email.trim().slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);

  // Check against all provider rules
  for (const provider of POPULAR_PROVIDERS) {
    // 1. If it's explicitly an allowed valid domain, it's valid
    if (provider.allowedDomains.includes(domainPart)) {
      return { hasTypo: false, originalEmail: email, isEnforcedCorrection: false };
    }

    // 2. Known explicit typo list
    if (provider.knownTypoDomains.includes(domainPart)) {
      const suggestedEmail = `${localPart}@${provider.canonicalDomain}`;
      return {
        hasTypo: true,
        originalEmail: email,
        suggestedEmail,
        suggestedDomain: provider.canonicalDomain,
        originalDomain: domainPart,
        providerName: provider.name,
        isEnforcedCorrection: true,
        message: `Did you mean @${provider.canonicalDomain}? "${domainPart}" appears to be a typo.`
      };
    }

    // 3. Prefix matching: if user started with "gmail." or "outlook." etc. but domain wasn't allowed
    const hasProviderPrefix = provider.prefixMatches.some(prefix => domainPart.startsWith(prefix));
    if (hasProviderPrefix) {
      // Pick matching canonical domain (or hotmail if starts with hotmail)
      const targetCanonical = domainPart.startsWith('hotmail')
        ? 'hotmail.com'
        : provider.canonicalDomain;

      const suggestedEmail = `${localPart}@${targetCanonical}`;
      return {
        hasTypo: true,
        originalEmail: email,
        suggestedEmail,
        suggestedDomain: targetCanonical,
        originalDomain: domainPart,
        providerName: provider.name,
        isEnforcedCorrection: true,
        message: `Did you mean @${targetCanonical}? "${domainPart}" is not a valid ${provider.name} domain.`
      };
    }

    // 4. Fuzzy Levenshtein Distance match (distance <= 2 for strings with length > 5)
    // Only compare if domain length is close to canonical
    const distance = levenshteinDistance(domainPart, provider.canonicalDomain);
    if (distance <= 2 && Math.abs(domainPart.length - provider.canonicalDomain.length) <= 2) {
      const suggestedEmail = `${localPart}@${provider.canonicalDomain}`;
      return {
        hasTypo: true,
        originalEmail: email,
        suggestedEmail,
        suggestedDomain: provider.canonicalDomain,
        originalDomain: domainPart,
        providerName: provider.name,
        isEnforcedCorrection: true,
        message: `Did you mean @${provider.canonicalDomain}? "${domainPart}" appears to be a typo.`
      };
    }
  }

  return { hasTypo: false, originalEmail: email, isEnforcedCorrection: false };
}
