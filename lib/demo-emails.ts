import type { EmailAnalysis, EmailItem, Priority } from './types';
import type { PersonaId } from './personas';
import { getCachedAnalysis } from './db';

type DemoScenario = {
    id: string;
    personaId: PersonaId;
    scenarioTitle: string;
    subject: string;
    from: string;
    fromEmail: string;
    snippet: string;
    body: string;
    hoursAgo: number;
    isUnread?: boolean;
};

const SCENARIOS: DemoScenario[] = [
    // ── 01 Startup Founder ──────────────────────────────────────
    {
        id: 'demo-startup-investor-followup',
        personaId: 'startup-founder',
        scenarioTitle: 'Investor Follow-Up',
        subject: 'Re: Q3 Financial Projections — Needed Before Thursday Board',
        from: 'Priya Mehta',
        fromEmail: 'priya.mehta@sequoia-cap.com',
        snippet: 'Following up on our call — could you share updated Q3 projections and burn rate before the board meeting…',
        body: `Hi,\n\nFollowing up on our conversation last week. The partnership committee meets Thursday morning and we'd like your updated Q3 financial projections, monthly burn rate, and revised ARR forecast.\n\nCould you send these by end of day tomorrow? Happy to jump on a quick call if easier.\n\nBest,\nPriya Mehta\nSequoia Capital`,
        hoursAgo: 2,
    },
    {
        id: 'demo-startup-hiring-pipeline',
        personaId: 'startup-founder',
        scenarioTitle: 'Hiring Pipeline Automation',
        subject: 'Application: Senior Backend Engineer — Arjun Kulkarni',
        from: 'Arjun Kulkarni',
        fromEmail: 'arjun.k@email.com',
        snippet: 'I am applying for the Senior Backend Engineer role. 8 years experience with distributed systems…',
        body: `Dear Hiring Team,\n\nI am applying for the Senior Backend Engineer position posted on your careers page.\n\nI have 8 years of experience building distributed systems at Flipkart and Razorpay. My resume is attached. I am available for interviews starting next week and can join within 30 days.\n\nRegards,\nArjun Kulkarni`,
        hoursAgo: 8,
    },
    {
        id: 'demo-startup-client-escalation',
        personaId: 'startup-founder',
        scenarioTitle: 'Client Escalation at 11 PM',
        subject: 'URGENT: Production API Down — Enterprise SLA Breach',
        from: 'Marcus Chen',
        fromEmail: 'marcus.chen@globalretail.com',
        snippet: 'Our checkout integration has been failing for 45 minutes. This is a P0 for us — need immediate response…',
        body: `Team,\n\nOur production checkout integration has been returning 503 errors for the past 45 minutes. This is affecting live transactions across 12 stores.\n\nPer our enterprise SLA we need a response within 1 hour. Please confirm someone is looking at this immediately and propose a war-room call.\n\nMarcus Chen\nVP Engineering, GlobalRetail`,
        hoursAgo: 1,
    },
    {
        id: 'demo-startup-partnership',
        personaId: 'startup-founder',
        scenarioTitle: 'High-Value Partnership Outreach',
        subject: 'API Integration Partnership — 50,000 Active Users',
        from: 'Sofia Andersson',
        fromEmail: 'sofia@flowstack.io',
        snippet: 'FlowStack has 50k active users who need your payments API. Would love to explore an integration partnership…',
        body: `Hello,\n\nI'm Sofia, Head of Partnerships at FlowStack. We have 50,000 active SMB users on our workflow platform, and payments is our #1 requested integration.\n\nWe'd like to explore a formal API partnership — co-marketing, revenue share, and a joint launch. Are you open to a discovery call next week?\n\nBest,\nSofia Andersson\nFlowStack`,
        hoursAgo: 5,
    },

    // ── 02 Hospital Administrator ───────────────────────────────
    {
        id: 'demo-hospital-appointment',
        personaId: 'hospital-admin',
        scenarioTitle: 'Patient Appointment Request',
        subject: 'Appointment Request — Orthopaedic Consultation',
        from: 'Rajesh Pillai',
        fromEmail: 'rajesh.pillai@gmail.com',
        snippet: 'I need an orthopaedic consultation for persistent knee pain. Available weekday mornings…',
        body: `Dear Sir/Madam,\n\nI would like to book an orthopaedic consultation for persistent knee pain following a sports injury three weeks ago.\n\nI am available weekday mornings and can bring prior X-rays. Please advise the earliest available slot with Dr. Sharma.\n\nThank you,\nRajesh Pillai\n+91 98765 43210`,
        hoursAgo: 3,
    },
    {
        id: 'demo-hospital-lab-alert',
        personaId: 'hospital-admin',
        scenarioTitle: 'Urgent Lab Result Alert',
        subject: 'CRITICAL: Urgent Blood Work — Patient ID #44821',
        from: 'City Diagnostics Lab',
        fromEmail: 'critical@citydiagnostics.in',
        snippet: 'CRITICAL VALUES flagged for Patient ID #44821. Potassium 6.8 mmol/L. Immediate physician review required…',
        body: `URGENT LAB ALERT\n\nPatient: Anita Deshmukh (ID #44821)\nAttending: Dr. Kavitha Nair\n\nCRITICAL VALUES:\n- Potassium: 6.8 mmol/L (Ref: 3.5-5.0)\n- Creatinine: 2.4 mg/dL\n\nFlagged as URGENT. Immediate physician review required.\n\nReport attached. Contact lab: 080-4455-9900\n\nCity Diagnostics Lab`,
        hoursAgo: 0.5,
    },
    {
        id: 'demo-hospital-insurance',
        personaId: 'hospital-admin',
        scenarioTitle: 'Insurance Compliance Deadline',
        subject: 'Discharge Documents Required — 48 Hour Deadline (Policy #HX-99201)',
        from: 'HDFC Ergo Claims',
        fromEmail: 'claims@hdfcergo.com',
        snippet: 'Please submit complete discharge summary, itemised bill, and investigation reports within 48 hours…',
        body: `Dear Hospital Administration,\n\nRe: Patient Meera Joshi — Policy #HX-99201\n\nWe require the following documents within 48 hours of discharge to process the cashless claim:\n1. Complete discharge summary\n2. Itemised hospital bill\n3. All investigation reports\n\nFailure to submit may delay claim settlement. Please acknowledge receipt and expected submission date.\n\nRegards,\nHDFC Ergo Claims Team`,
        hoursAgo: 6,
    },
    {
        id: 'demo-hospital-shift-swap',
        personaId: 'hospital-admin',
        scenarioTitle: 'Staff Shift Swap Request',
        subject: 'Shift Swap Request — Ward 4B Night Shift (Family Emergency)',
        from: 'Nurse Ananya Reddy',
        fromEmail: 'ananya.reddy@cityhospital.in',
        snippet: 'I need to swap my Friday night shift due to a family emergency. Can someone cover Ward 4B…',
        body: `Hi Scheduling Team,\n\nI am writing to request a shift swap for this Friday's night shift (11 PM – 7 AM) on Ward 4B due to a family emergency.\n\nI can cover someone else's Sunday day shift in exchange. Please check roster availability and confirm if a swap is possible.\n\nThank you,\nAnanya Reddy, RN\nWard 4B`,
        hoursAgo: 4,
    },

    // ── 03 Sales Team ───────────────────────────────────────────
    {
        id: 'demo-sales-hot-lead',
        personaId: 'sales-team',
        scenarioTitle: 'Hot Lead Buying Signal',
        subject: 'Re: Platform Demo — This looks interesting, can you send a proposal?',
        from: 'David Okonkwo',
        fromEmail: 'david.okonkwo@techscale.io',
        snippet: 'Thanks for the demo yesterday. This looks interesting — can you send a formal proposal with pricing…',
        body: `Hi,\n\nThanks for the demo yesterday — the analytics dashboard is exactly what our ops team has been asking for.\n\nThis looks interesting. Can you send a formal proposal with pricing for 50 seats? We'd also like to book a call with our CFO next week to discuss implementation timeline.\n\nBest,\nDavid Okonkwo\nCOO, TechScale`,
        hoursAgo: 1,
    },
    {
        id: 'demo-sales-ghosted',
        personaId: 'sales-team',
        scenarioTitle: 'Ghosted Prospect Re-engagement',
        subject: 'Re: Workflow Automation for Finance Team',
        from: 'Lisa Park',
        fromEmail: 'lisa.park@meridian-finance.com',
        snippet: '(No reply in 7 days — last message was about security questionnaire concerns…)',
        body: `Hi Lisa,\n\nJust circling back on the workflow automation discussion from last week. You mentioned concerns about our SOC 2 documentation — I've attached the updated compliance pack.\n\nWould love to hear your thoughts when you have a moment.\n\nBest,\n[Your last outbound — no reply in 7 days]`,
        hoursAgo: 168,
        isUnread: false,
    },
    {
        id: 'demo-sales-price-objection',
        personaId: 'sales-team',
        scenarioTitle: 'Price Objection Handling',
        subject: 'Re: Pricing — Higher than competitors',
        from: 'Tom Bradley',
        fromEmail: 'tom.bradley@retailmax.com',
        snippet: 'Your pricing is significantly higher than CompetitorX. We need a better justification before moving forward…',
        body: `Hi,\n\nWe've reviewed your proposal and frankly your pricing is 40% higher than CompetitorX for a similar feature set.\n\nBefore we can move forward, we need a clear ROI justification. Can you explain what we're getting that justifies the premium?\n\nTom Bradley\nProcurement, RetailMax`,
        hoursAgo: 3,
    },
    {
        id: 'demo-sales-contract',
        personaId: 'sales-team',
        scenarioTitle: 'Contract and Legal Queries',
        subject: 'Contract Redlines — Legal Review Required Before Sign-Off',
        from: 'Sarah Mitchell',
        fromEmail: 'sarah.mitchell@legal@acmecorp.com',
        snippet: 'Our legal team has returned redlines on Sections 4.2, 7.1, and 12. Need your sign-off by Friday…',
        body: `Dear Sales Team,\n\nOur legal team has completed review of the Master Service Agreement. Please find attached redlines on:\n- Section 4.2: Liability cap\n- Section 7.1: Data processing terms\n- Section 12: Termination notice period\n\nWe need your team's sign-off by Friday EOD to keep the Q1 go-live on track. Can we schedule a contract review call with all stakeholders?\n\nSarah Mitchell\nLegal Counsel, Acme Corp`,
        hoursAgo: 2,
    },

    // ── 04 HR Manager ───────────────────────────────────────────
    {
        id: 'demo-hr-application-flood',
        personaId: 'hr-manager',
        scenarioTitle: 'Application Flood Management',
        subject: 'Application: Product Manager — Sneha Iyer',
        from: 'Sneha Iyer',
        fromEmail: 'sneha.iyer@email.com',
        snippet: 'Applying for Product Manager role. 5 years B2B SaaS experience. Resume attached…',
        body: `Dear HR Team,\n\nI am applying for the Product Manager position advertised on LinkedIn.\n\nI have 5 years of B2B SaaS product experience at Freshworks and Zoho. Strong in roadmap planning, user research, and cross-functional leadership. Resume attached.\n\nLooking forward to hearing from you.\n\nSneha Iyer`,
        hoursAgo: 1,
    },
    {
        id: 'demo-hr-interview-scheduling',
        personaId: 'hr-manager',
        scenarioTitle: 'Interview Scheduling',
        subject: 'Re: Interview — My availability this week',
        from: 'Vikram Singh',
        fromEmail: 'vikram.singh@email.com',
        snippet: 'Thank you for shortlisting me. I am available Tue 2-5 PM, Wed 10 AM-1 PM, or Thu all day…',
        body: `Hi,\n\nThank you for shortlisting me for the Engineering Manager role.\n\nMy availability this week:\n- Tuesday: 2 PM – 5 PM IST\n- Wednesday: 10 AM – 1 PM IST\n- Thursday: All day\n\nPlease let me know what works for the panel interview. Happy to do video call.\n\nBest,\nVikram Singh`,
        hoursAgo: 2,
    },
    {
        id: 'demo-hr-offer-negotiation',
        personaId: 'hr-manager',
        scenarioTitle: 'Offer Counter-Negotiation',
        subject: 'Re: Offer Letter — Salary Discussion',
        from: 'Amrita Das',
        fromEmail: 'amrita.das@email.com',
        snippet: 'Thank you for the offer. I was hoping for ₹28 LPA base given my experience and competing offer…',
        body: `Dear HR Team,\n\nThank you for the offer for the Senior Designer role. I'm excited about the team and product.\n\nI was hoping we could discuss the base salary. Your offer of ₹24 LPA is below my expectation of ₹28 LPA given my 7 years of experience and a competing offer at ₹26 LPA.\n\nIs there flexibility on base or sign-on bonus? I'd like to accept quickly if we can align.\n\nWarm regards,\nAmrita Das`,
        hoursAgo: 1,
    },
    {
        id: 'demo-hr-grievance',
        personaId: 'hr-manager',
        scenarioTitle: 'Employee Grievance Detection',
        subject: 'Confidential — Workplace Concern',
        from: 'Rohan Mehta',
        fromEmail: 'rohan.mehta@company.com',
        snippet: 'I need to report repeated inappropriate comments from my manager in team meetings. This is confidential…',
        body: `Dear HR,\n\nI am writing to report a serious workplace concern that I need handled confidentially.\n\nOver the past month, my direct manager has made repeated inappropriate and demeaning comments toward me in team meetings. I have documented three incidents with dates.\n\nI am uncomfortable escalating to my manager's manager directly. I request a confidential discussion with HR leadership only.\n\nThis is deeply affecting my wellbeing and ability to work.\n\nRohan Mehta\nEngineering`,
        hoursAgo: 0.5,
    },

    // ── 05 University Coordinator ─────────────────────────────────
    {
        id: 'demo-uni-exam-queries',
        personaId: 'university-coordinator',
        scenarioTitle: 'Bulk Student Exam Queries',
        subject: 'Exam Timetable & Hall Allocation — CS Dept May 2026',
        from: 'Kavya Nair',
        fromEmail: 'kavya.nair@student.uni.edu',
        snippet: 'Could you confirm my exam hall for CS401 on May 18? I also need info on extra time accommodation…',
        body: `Dear Department Office,\n\nI am writing regarding the May 2026 examination schedule for Computer Science.\n\n1. Could you confirm my exam hall for CS401 on May 18?\n2. I have approved extra-time accommodation (50%) — will this be reflected in my hall assignment?\n3. Will the revised timetable be posted before May 10?\n\nStudent ID: CS2022041\n\nThank you,\nKavya Nair`,
        hoursAgo: 2,
    },
    {
        id: 'demo-uni-faculty-meeting',
        personaId: 'university-coordinator',
        scenarioTitle: 'Faculty Meeting Coordination',
        subject: 'URGENT: All-Department Meeting — Dean Request',
        from: 'Dean Prof. Raghavan',
        fromEmail: 'dean.raghavan@uni.edu',
        snippet: 'Please schedule an urgent 90-minute all-department heads meeting this week. Topic: accreditation review…',
        body: `Dear Coordinator,\n\nPlease schedule an urgent all-department heads meeting this week — 90 minutes minimum.\n\nTopic: Upcoming accreditation review and curriculum audit timeline.\n\nAll department heads must attend. Please find the earliest common slot across faculty calendars and send invites with a draft agenda by tomorrow.\n\nProf. Raghavan\nDean, Faculty of Engineering`,
        hoursAgo: 1,
    },
    {
        id: 'demo-uni-prospective-student',
        personaId: 'university-coordinator',
        scenarioTitle: 'Prospective Student Inquiry',
        subject: 'Admission Requirements & Scholarship — B.Tech CS 2026',
        from: 'Aditya Krishnan',
        fromEmail: 'aditya.krishnan@gmail.com',
        snippet: 'I am a school leaver with 96% in PCM. What are the admission requirements and merit scholarship options…',
        body: `Dear Admissions Team,\n\nI am Aditya Krishnan, completing Class 12 this year with 96% in PCM and strong JEE Main rank (15,200).\n\nI am very interested in your B.Tech Computer Science programme. Could you please share:\n1. Admission requirements and important dates\n2. Merit-based scholarship opportunities\n3. Campus visit or virtual tour options\n\nThank you,\nAditya Krishnan`,
        hoursAgo: 4,
    },
    {
        id: 'demo-uni-event-logistics',
        personaId: 'university-coordinator',
        scenarioTitle: 'Academic Event Logistics',
        subject: 'Symposium Logistics — Venue, AV & Catering (June 12)',
        from: 'EuroScience Conference Org',
        fromEmail: 'logistics@euroscience-conf.org',
        snippet: 'Confirming symposium setup June 12: main hall 9 AM, AV rehearsal June 11, catering for 200 delegates…',
        body: `Dear Events Team,\n\nConfirming logistics for the International AI Symposium on June 12:\n\n- Main hall booking: 8 AM – 6 PM\n- AV rehearsal: June 11, 2 PM – 5 PM (projectors, mics, livestream)\n- Catering: lunch for 200 delegates, two coffee breaks\n- Setup crew access from 7 AM\n\nPlease confirm responsible staff for each phase and send calendar invites to AV, catering, and facilities leads.\n\nBest,\nEuroScience Conference Organisers`,
        hoursAgo: 6,
    },

    // ── 06 Freelancer ───────────────────────────────────────────
    {
        id: 'demo-freelancer-project-inquiry',
        personaId: 'freelancer',
        scenarioTitle: 'New Project Inquiry',
        subject: '3-Month Branding Project — Availability & Rates?',
        from: 'Helena Costa',
        fromEmail: 'helena@bloomstudio.co',
        snippet: 'We are a D2C skincare brand looking for a brand strategist for a 3-month engagement. Are you available…',
        body: `Hi,\n\nI'm Helena from Bloom Studio. We're a D2C skincare brand launching in Q3 and looking for an experienced brand strategist for a 3-month engagement.\n\nScope: brand positioning, visual identity direction, and launch campaign strategy.\n\nAre you available starting July? Could you share your day rate and typical process?\n\nWould love to schedule a discovery call.\n\nHelena Costa\nFounder, Bloom Studio`,
        hoursAgo: 2,
    },
    {
        id: 'demo-freelancer-invoice',
        personaId: 'freelancer',
        scenarioTitle: 'Overdue Invoice Follow-Up',
        subject: 'Re: Invoice #INV-2026-042 — Payment Status',
        from: 'Accounts Payable',
        fromEmail: 'ap@northwind-agency.com',
        snippet: '(No payment received — Invoice #INV-2026-042 for ₹2,40,000 was due 30 days ago…)',
        body: `Dear Accounts Team,\n\nI am following up on Invoice #INV-2026-042 for ₹2,40,000 issued on 15 April 2026 for the website redesign project (completed and signed off 10 April).\n\nPayment was due 15 May per our contract (Net 30). It is now 30 days overdue with no response to my previous reminder on 20 May.\n\nPlease confirm payment status and expected transfer date.\n\nRegards,\n[Your outbound follow-up — client has not replied]`,
        hoursAgo: 720,
        isUnread: false,
    },
    {
        id: 'demo-freelancer-scope-creep',
        personaId: 'freelancer',
        scenarioTitle: 'Scope Creep Detection',
        subject: 'Re: Website Project — Quick additions',
        from: 'James Wu',
        fromEmail: 'james.wu@startup.io',
        snippet: 'While you are at it, could you also add a blog section, email capture popup, and multilingual support…',
        body: `Hey,\n\nThe homepage is looking great! While you're at it, could you also add:\n1. A full blog section with CMS\n2. Email capture popup on every page\n3. Multilingual support (English + Hindi)\n\nShould be quick since you're already in the codebase. Let me know!\n\nJames`,
        hoursAgo: 3,
    },
    {
        id: 'demo-freelancer-deadline',
        personaId: 'freelancer',
        scenarioTitle: 'Deadline Renegotiation',
        subject: 'Re: Final Deliverable — Can we move deadline up 2 weeks?',
        from: 'Maria Gonzalez',
        fromEmail: 'maria@fintechlabs.com',
        snippet: 'Our board meeting moved up — we need the final analytics dashboard two weeks earlier than agreed…',
        body: `Hi,\n\nOur board meeting has been moved up, so we need the final analytics dashboard deliverable two weeks earlier than our agreed date of July 15.\n\nNew target: July 1. I know it's tight but this is critical for our Series B pitch.\n\nCan you make it work?\n\nMaria Gonzalez\nCEO, FinTech Labs`,
        hoursAgo: 1,
    },
];

function scenarioToEmail(scenario: DemoScenario): EmailItem {
    return {
        id: scenario.id,
        subject: scenario.subject,
        from: scenario.from,
        fromEmail: scenario.fromEmail,
        snippet: scenario.snippet,
        body: scenario.body,
        date: new Date(Date.now() - scenario.hoursAgo * 3600000).toISOString(),
        isUnread: scenario.isUnread ?? true,
        labelIds: scenario.isUnread === false ? ['INBOX'] : ['INBOX', 'UNREAD'],
        personaId: scenario.personaId,
        scenarioTitle: scenario.scenarioTitle,
    };
}

export const DEMO_EMAILS: EmailItem[] = SCENARIOS.map(scenarioToEmail);

export function getDemoEmails(options?: {
    personaId?: PersonaId | 'all';
}): EmailItem[] {
    const personaId = options?.personaId ?? 'startup-founder';
    if (personaId === 'all') return [...DEMO_EMAILS];
    return DEMO_EMAILS.filter((e) => e.personaId === personaId);
}

export function getDemoEmailById(id: string): EmailItem | null {
    return DEMO_EMAILS.find((e) => e.id === id) ?? null;
}

export function isDemoEmailId(id: string): boolean {
    return id.startsWith('demo-');
}
