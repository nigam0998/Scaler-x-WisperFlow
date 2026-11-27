// ============================================================
// HisabBol Voice Parser – deterministic command processing
// Supports Hindi, Hinglish, Punjabi and English commands
// No AI/LLM dependency – pure regex + keyword matching
// ============================================================

export type CommandType = 'CREDIT' | 'PAYMENT' | 'BALANCE' | 'ADD_CUSTOMER' | 'DAILY_SUMMARY' | 'UNKNOWN';

export interface ParsedCommand {
  type: CommandType;
  customerName: string | null;
  amount: number | null;
  rawTranscript: string;
  confidence: 'high' | 'medium' | 'low';
}

// Hindi number words → digits
const HINDI_NUMBERS: Record<string, number> = {
  'ek': 1, 'do': 2, 'teen': 3, 'chaar': 4, 'paanch': 5,
  'chhah': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10,
  'gyarah': 11, 'barah': 12, 'terah': 13, 'chaudah': 14, 'pandrah': 15,
  'solah': 16, 'satrah': 17, 'atharah': 18, 'unnis': 19, 'bees': 20,
  'pachees': 25, 'tees': 30, 'paintees': 35, 'chaalees': 40, 'pachaas': 50,
  'saath': 60, 'sattar': 70, 'assi': 80, 'nabbe': 90, 'sau': 100,
  'ek sau': 100, 'do sau': 200, 'teen sau': 300, 'chaar sau': 400,
  'paanch sau': 500, 'chhah sau': 600, 'saat sau': 700, 'aath sau': 800,
  'nau sau': 900, 'hazaar': 1000, 'ek hazaar': 1000, 'do hazaar': 2000,
  'teen hazaar': 3000, 'paanch hazaar': 5000, 'das hazaar': 10000,
  'lakh': 100000, 'ek lakh': 100000,
  // Punjabi numbers
  'ikk': 1, 'panj': 5, 'chhe': 6, 'atth': 8, 'nou': 9,
  // English words
  'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50,
  'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
  'hundred': 100, 'thousand': 1000, 'lak': 100000,
};

// Credit indicators (udhaar given / credit recorded)
const CREDIT_KEYWORDS = [
  'udhaar', 'udhar', 'udhaar diya', 'udhar diya', 'credit',
  'udhaar de', 'udhar de', 'credit de', 'credit diya',
  'khata', 'khate mein', 'khate pe', 'baki', 'baaki',
  'udhaar likho', 'udhar likho', 'likh do', 'likh lo',
  'diya', 'de diya', 'de diye', 'udhaar add',
  'udhaar lagao', 'credit add', 'credit karo',
  // Punjabi
  'udhar ditta', 'udhaar ditta', 'karza ditta',
];

// Payment indicators (money received back)
const PAYMENT_KEYWORDS = [
  'wapas', 'vapas', 'payment', 'bhugtan', 'jama',
  'wapas diye', 'wapas kiye', 'wapas kar diye', 'wapas de diye',
  'payment diya', 'payment kiya', 'paisa diya', 'paise diye',
  'received', 'mila', 'mile', 'le liya', 'le liye',
  'jama kiya', 'jama kar diya', 'payment aaya', 'payment aayi',
  'paid', 'pay kiya', 'chuka diya', 'chukaya',
  // Punjabi
  'wapas kitta', 'modeya', 'payment kitta',
];

// Balance inquiry keywords
const BALANCE_KEYWORDS = [
  'balance', 'kitna', 'kitne', 'kitni', 'kितna',
  'baki', 'baaki', 'udhaar hai', 'udhar hai',
  'hisab', 'hisaab', 'account', 'khata',
  'kitna udhaar', 'kitna udhar', 'kitna baki', 'kitna baaki',
  'balance batao', 'hisab batao', 'hisaab batao',
  'check balance', 'balance check',
  'kitna dena hai', 'kitna nikalta hai',
  // Punjabi
  'kinna', 'bakaya', 'hisab dasso',
];

// Daily summary keywords
const SUMMARY_KEYWORDS = [
  'aaj', 'today', 'summary', 'daily',
  'aaj ka hisab', 'aaj ka hisaab', 'daily summary',
  'aaj ka report', 'din ka hisab', 'din ka hisaab',
  'today report', 'aaj kitna', 'today total',
  'aaj ka total', 'rozana', 'daily report',
  // Punjabi
  'ajj', 'ajj da hisab',
];

// Add customer keywords
const ADD_CUSTOMER_KEYWORDS = [
  'naya customer', 'naya grahak', 'new customer',
  'customer add', 'add customer', 'customer banao',
  'naya khata', 'new account', 'register',
  'customer jodo', 'grahak jodo',
  // Punjabi
  'nava customer', 'nava grahak',
];

// Stop words to exclude from name extraction
const STOP_WORDS = new Set([
  'ko', 'ka', 'ki', 'ke', 'ne', 'se', 'mein', 'me', 'par', 'pe',
  'hai', 'hain', 'tha', 'the', 'thi', 'ho', 'hoga',
  'rupaye', 'rupee', 'rupees', 'rs', 'rupaiye', 'paisa', 'paise',
  'udhaar', 'udhar', 'credit', 'payment', 'wapas', 'vapas',
  'diya', 'diye', 'kiya', 'kiye', 'karo', 'kar', 'do', 'de',
  'add', 'batao', 'bata', 'check', 'kitna', 'kitne', 'kitni',
  'naya', 'naye', 'new', 'customer', 'grahak',
  'aaj', 'today', 'kal', 'hisab', 'hisaab', 'account', 'khata',
  'balance', 'total', 'baki', 'baaki', 'mila', 'mile',
  'save', 'confirm', 'cancel', 'haan', 'nahi', 'yes', 'no',
  'the', 'a', 'an', 'is', 'of', 'to', 'for', 'and', 'in', 'on',
  'my', 'his', 'her', 'their', 'with', 'from', 'has', 'have',
  'was', 'were', 'been', 'be', 'are', 'am',
  'please', 'kripya', 'thank', 'thanks', 'shukriya',
  'ji', 'sahab', 'bhai', 'didi', 'madam', 'sir',
  'yeh', 'woh', 'ye', 'vo', 'kya', 'kaun', 'kahan',
  'likh', 'likho', 'lagao', 'jama', 'le', 'liya', 'liye',
  'received', 'paid', 'pay', 'chuka', 'chukaya',
  'ditta', 'kitta', 'dasso', 'kinna',
  'summary', 'report', 'daily', 'rozana',
]);

/**
 * Normalize a speech transcript for processing
 */
export function normalizeTranscript(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:'"()]/g, '')    // Remove punctuation
    .replace(/₹/g, '')               // Remove rupee symbol
    .replace(/\s+/g, ' ')            // Normalize whitespace
    .replace(/rupay(?:e|a)?/gi, 'rupaye')  // Normalize rupaye variations
    .replace(/rs\.?\s*/gi, '')        // Remove Rs. prefix
    .trim();
}

/**
 * Extract amount from text – supports digits, Hindi word numbers, and compound expressions
 */
export function extractAmount(text: string): number | null {
  const normalized = normalizeTranscript(text);

  // Try direct numeric extraction first (e.g., "500", "1,200", "1200.50")
  const numericMatch = normalized.match(/(\d[\d,]*\.?\d*)/);
  if (numericMatch) {
    const num = parseFloat(numericMatch[1].replace(/,/g, ''));
    if (num > 0 && isFinite(num)) return num;
  }

  // Try compound Hindi numbers: "paanch sau" = 500, "do hazaar" = 2000
  const compoundPatterns: [RegExp, number][] = [
    [/(\w+)\s+lakh/i, 100000],
    [/(\w+)\s+hazaar/i, 1000],
    [/(\w+)\s+sau/i, 100],
    [/(\w+)\s+thousand/i, 1000],
    [/(\w+)\s+hundred/i, 100],
  ];

  for (const [pattern, multiplier] of compoundPatterns) {
    const match = normalized.match(pattern);
    if (match) {
      const prefix = match[1];
      const prefixNum = HINDI_NUMBERS[prefix];
      if (prefixNum) return prefixNum * multiplier;
      const parsed = parseInt(prefix);
      if (!isNaN(parsed) && parsed > 0) return parsed * multiplier;
    }
  }

  // Try single Hindi number words
  for (const [word, value] of Object.entries(HINDI_NUMBERS).sort((a, b) => b[0].length - a[0].length)) {
    if (normalized.includes(word) && value > 0) {
      return value;
    }
  }

  return null;
}

/**
 * Extract customer name from transcript
 */
export function extractCustomerName(text: string, commandType: CommandType): string | null {
  const normalized = normalizeTranscript(text);
  const words = normalized.split(' ');

  // For ADD_CUSTOMER, look for name after "customer" or "grahak" keywords
  if (commandType === 'ADD_CUSTOMER') {
    const addPatterns = [
      /(?:naya|naye|new|nava)\s+(?:customer|grahak|khata)\s+(\w+(?:\s+\w+)?)\s*(?:add|banao|jodo|karo)?/i,
      /(?:add|register)\s+(?:customer|grahak)?\s*(\w+(?:\s+\w+)?)/i,
      /(\w+(?:\s+\w+)?)\s+(?:add|register|banao)\s*(?:karo)?/i,
    ];
    for (const pattern of addPatterns) {
      const match = normalized.match(pattern);
      if (match && match[1]) {
        const name = cleanName(match[1]);
        if (name) return name;
      }
    }
  }

  // General extraction: find the first capitalized-looking or proper noun word
  // that is not a stop word, number, or keyword
  const candidates: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (STOP_WORDS.has(word)) continue;
    if (/^\d+$/.test(word)) continue;
    if (HINDI_NUMBERS[word]) continue;

    // Check if this word is part of any keyword phrase
    let isKeyword = false;
    const allKeywords = [...CREDIT_KEYWORDS, ...PAYMENT_KEYWORDS, ...BALANCE_KEYWORDS, ...SUMMARY_KEYWORDS, ...ADD_CUSTOMER_KEYWORDS];
    for (const kw of allKeywords) {
      if (kw.split(' ').includes(word)) {
        isKeyword = true;
        break;
      }
    }
    if (isKeyword) continue;

    // This word is likely a name
    candidates.push(word);
  }

  if (candidates.length > 0) {
    // Take up to 2 consecutive candidate words as the name
    const name = candidates.slice(0, 2).join(' ');
    return cleanName(name);
  }

  return null;
}

function cleanName(name: string): string | null {
  const cleaned = name
    .split(' ')
    .filter(w => !STOP_WORDS.has(w) && !/^\d+$/.test(w))
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
    .trim();

  return cleaned.length >= 2 ? cleaned : null;
}

/**
 * Identify the command type from transcript
 */
export function identifyCommandType(text: string): CommandType {
  const normalized = normalizeTranscript(text);

  // Check daily summary first (more specific)
  for (const keyword of SUMMARY_KEYWORDS) {
    if (normalized.includes(keyword)) {
      // Needs at least summary-related + not clearly a transaction
      const hasTransactionWord = CREDIT_KEYWORDS.some(k => normalized.includes(k)) ||
                                  PAYMENT_KEYWORDS.some(k => normalized.includes(k));
      if (!hasTransactionWord) return 'DAILY_SUMMARY';
    }
  }

  // Check add customer
  for (const keyword of ADD_CUSTOMER_KEYWORDS) {
    if (normalized.includes(keyword)) return 'ADD_CUSTOMER';
  }

  // Check balance inquiry
  const hasAmount = extractAmount(text) !== null;
  for (const keyword of BALANCE_KEYWORDS) {
    if (normalized.includes(keyword)) {
      // If there is no amount, a balance keyword (kitna, balance, baki, udhaar hai, etc.) is a balance inquiry
      if (!hasAmount) return 'BALANCE';
    }
  }

  // Check payment (before credit since payment keywords are more specific)
  let paymentScore = 0;
  for (const keyword of PAYMENT_KEYWORDS) {
    if (normalized.includes(keyword)) paymentScore++;
  }

  let creditScore = 0;
  for (const keyword of CREDIT_KEYWORDS) {
    if (normalized.includes(keyword)) creditScore++;
  }

  if (paymentScore > 0 && paymentScore >= creditScore) return 'PAYMENT';
  if (creditScore > 0) return 'CREDIT';

  // If amount found but no clear type, default to CREDIT (most common for shopkeepers)
  if (extractAmount(text) !== null) return 'CREDIT';

  return 'UNKNOWN';
}

/**
 * Parse a full voice command transcript
 */
export function parseVoiceCommand(transcript: string): ParsedCommand {
  const type = identifyCommandType(transcript);
  const amount = type !== 'BALANCE' && type !== 'DAILY_SUMMARY' && type !== 'ADD_CUSTOMER'
    ? extractAmount(transcript) : null;
  const customerName = type !== 'DAILY_SUMMARY'
    ? extractCustomerName(transcript, type) : null;

  let confidence: 'high' | 'medium' | 'low' = 'low';

  if (type === 'DAILY_SUMMARY') {
    confidence = 'high';
  } else if (type === 'ADD_CUSTOMER' && customerName) {
    confidence = 'high';
  } else if (type === 'BALANCE' && customerName) {
    confidence = 'high';
  } else if ((type === 'CREDIT' || type === 'PAYMENT') && customerName && amount) {
    confidence = 'high';
  } else if ((type === 'CREDIT' || type === 'PAYMENT') && (customerName || amount)) {
    confidence = 'medium';
  }

  return {
    type,
    customerName,
    amount,
    rawTranscript: transcript,
    confidence,
  };
}

/**
 * Detect confirmation/cancellation intent
 */
export function detectConfirmation(text: string): 'confirm' | 'cancel' | 'unknown' {
  const normalized = normalizeTranscript(text);

  const confirmWords = ['haan', 'ha', 'yes', 'confirm', 'save', 'theek', 'thik', 'ok', 'okay', 'sahi', 'kar do', 'karo', 'hnji', 'bilkul', 'zaroor'];
  const cancelWords = ['nahi', 'nhi', 'na', 'no', 'cancel', 'ruk', 'mat', 'band', 'chhodo', 'chodo', 'rehne do', 'delete', 'hatao'];

  for (const word of cancelWords) {
    if (normalized.includes(word)) return 'cancel';
  }
  for (const word of confirmWords) {
    if (normalized.includes(word)) return 'confirm';
  }

  return 'unknown';
}

/**
 * Generate spoken response in Hindi/Hinglish
 */
export function generateResponse(type: string, data: Record<string, any>, lang: string = 'hi'): string {
  switch (type) {
    case 'CREDIT_CONFIRM':
      return lang === 'en'
        ? `Adding ₹${data.amount} credit to ${data.name}'s account. Should I save this?`
        : `${data.name} ke account mein ₹${data.amount} udhaar add karne hain. Kya main save kar doon?`;

    case 'PAYMENT_CONFIRM':
      return lang === 'en'
        ? `Recording ₹${data.amount} payment from ${data.name}. Should I save this?`
        : `${data.name} se ₹${data.amount} payment receive hua. Kya main save kar doon?`;

    case 'CREDIT_SUCCESS':
      return lang === 'en'
        ? `Done! ₹${data.amount} credit added to ${data.name}'s account. New balance: ₹${data.balance}`
        : `Ho gaya! ${data.name} ke account mein ₹${data.amount} udhaar add ho gaya. Naya balance: ₹${data.balance}`;

    case 'PAYMENT_SUCCESS':
      return lang === 'en'
        ? `Done! ₹${data.amount} payment recorded for ${data.name}. Remaining balance: ₹${data.balance}`
        : `Ho gaya! ${data.name} ka ₹${data.amount} payment save ho gaya. Baki balance: ₹${data.balance}`;

    case 'BALANCE_RESPONSE':
      return lang === 'en'
        ? `${data.name}'s outstanding balance is ₹${data.balance}`
        : `${data.name} par ₹${data.balance} udhaar baki hai`;

    case 'DAILY_SUMMARY':
      return lang === 'en'
        ? `Today's summary: ${data.count} transactions. Credit given: ₹${data.credit}. Payments received: ₹${data.payments}.`
        : `Aaj ka hisaab: ${data.count} transactions. Udhaar diya: ₹${data.credit}. Payment mila: ₹${data.payments}.`;

    case 'ADD_CUSTOMER_CONFIRM':
      return lang === 'en'
        ? `Create new customer "${data.name}"? Say yes to confirm.`
        : `Naya customer "${data.name}" banayein? Haan bolo confirm karne ke liye.`;

    case 'ADD_CUSTOMER_SUCCESS':
      return lang === 'en'
        ? `New customer "${data.name}" has been created successfully!`
        : `Naya customer "${data.name}" ban gaya!`;

    case 'CANCELLED':
      return lang === 'en'
        ? 'Transaction cancelled.'
        : 'Transaction cancel kar diya gaya.';

    case 'NOT_UNDERSTOOD':
      return lang === 'en'
        ? "Sorry, I didn't understand that. Please try again."
        : 'Maaf kijiye, samajh nahi aaya. Phir se boliye.';

    case 'NO_AMOUNT':
      return lang === 'en'
        ? 'Please specify the amount.'
        : 'Amount batayiye please.';

    case 'NO_CUSTOMER':
      return lang === 'en'
        ? 'Please specify the customer name.'
        : 'Customer ka naam batayiye.';

    case 'CUSTOMER_NOT_FOUND':
      return lang === 'en'
        ? `Customer "${data.name}" not found. Would you like to create a new customer?`
        : `"${data.name}" naam ka customer nahi mila. Kya naya customer banana hai?`;

    case 'MULTIPLE_CUSTOMERS':
      return lang === 'en'
        ? `Multiple customers found matching "${data.name}". Please select one.`
        : `"${data.name}" naam ke kai customer mile. Kripya ek select karein.`;

    default:
      return lang === 'en' ? 'Command processed.' : 'Command process ho gaya.';
  }
}
