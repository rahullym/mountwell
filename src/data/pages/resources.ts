import type { Page } from './types';
import { site } from '../site';
import { toolPages } from './tools';

export const resources: Page[] = [
  {
    path: '/tools/', crumb: 'Tools', wide: true,
    title: 'Free Immigration Calculators | Mount Bell',
    description: 'Free immigration calculators from Mount Bell: an eligibility calculator, the Australia PR points calculator and the Germany Opportunity Card points calculator.',
    h1: 'Free Immigration Calculators',
    lede: 'Three free tools. Each takes about two minutes and follows the published rules.',
    blocks: [
      { type: 'links', items: [
        { title: 'Immigration eligibility calculator', meta: 'All countries', text: 'Answer six questions about your profession, age, qualification and languages, and see which routes are worth discussing.', href: '/tools/immigration-eligibility-checker/' },
        { title: 'Australia PR points calculator', meta: 'Pass mark 65', text: 'Score yourself on the Australian points test for the 189, 190 and 491 visas.', href: '/tools/australia-pr-points-calculator/' },
        { title: 'Germany Opportunity Card points calculator', meta: '6 points needed', text: 'Check the basic requirements and count your Chancenkarte points.', href: '/tools/opportunity-card-points-calculator/' },
      ] },
      { type: 'note', text: 'These tools give an indication only. They are not legal advice, and the decision always rests with the government concerned. Have your result checked in a <a href="/free-immigration-assessment/">free consultation</a> before you spend on exams or assessments.' },
    ],
    related: ['/countries/', '/services/pr-visa/'],
    cta: false, // the consultation pop-up is the one form on this page
  },
  {
    path: '/resources/', crumb: 'Resources', wide: true,
    title: 'Immigration Guides for Indians | Mount Bell Resources',
    description: 'Immigration guides for Indians planning to work or settle abroad: how to avoid visa fraud, answers to common questions, and guides to each route.',
    h1: 'Immigration Guides for Indians',
    lede: 'Plain-language guides to read before you choose a country, an agent or a visa.',
    blocks: [
      { type: 'links', h2: 'Start with these', items: [
        { title: 'How to identify fake immigration agents', meta: 'Guide', text: 'Eight checks to run before you pay anyone, starting with the eMigrate licence search.', href: '/resources/avoid-visa-fraud/' },
        { title: 'Immigration FAQs', meta: 'Answers', text: 'Short answers to common questions, with links to the full guides.', href: '/resources/faqs/' },
      ] },
      { type: 'links', h2: 'Guides by route', items: [
        { title: 'Australia PR and skilled migration', meta: 'PR', text: 'The 189, 190 and 491 visas, the points test and the skills assessment.', href: '/countries/australia/' },
        { title: 'Germany Opportunity Card', meta: 'Germany', text: 'Who qualifies, how the six points are scored and what the card allows.', href: '/countries/germany/opportunity-card/' },
        { title: 'Ausbildung in Germany', meta: 'Germany', text: 'Paid vocational training: language, contract and visa.', href: '/countries/germany/ausbildung/' },
        { title: 'Nursing careers abroad', meta: 'Healthcare', text: 'Five countries and their registration systems compared.', href: '/nursing-careers/' },
        { title: 'The Malta bridging programme', meta: 'Healthcare', text: 'The route to registration for nurses trained outside the EU.', href: '/nursing-careers/malta/' },
        { title: 'The immigration process, step by step', meta: 'Process', text: 'Six stages from assessment to departure.', href: '/how-it-works/' },
      ] },
      { type: 'links', h2: 'Free calculators', items: toolPages.map((t) => ({ title: t.crumb, text: t.description, href: t.path })) },
    ],
  },
  {
    path: '/resources/faqs/', crumb: 'FAQs',
    title: 'Immigration FAQs | Questions on PR, Work Visas and Fees',
    description: 'Immigration FAQs from Kerala applicants on PR, work visas, nursing abroad, fees and fraud. Each question links to the page that answers it in full.',
    h1: 'Immigration FAQs',
    lede: 'Short answers to the questions we are asked most, with links to the full guides.',
    blocks: [
      { type: 'faq', h2: 'Choosing a country and a route', items: [
        { q: 'Which country is best for me to migrate to?', a: 'It depends on your occupation, age, language level and whether you want permanent residence or a work contract. Australia and Canada suit points-tested PR, Germany suits people ready to learn German, and Malta works in English. <a href="/countries/">Compare countries</a>.' },
        { q: 'Should I apply for PR or a work visa?', a: 'Points-tested PR needs no employer but is competitive and takes longer. A work visa needs a job offer first and is tied to that job. <a href="/services/pr-visa/">PR visa</a> and <a href="/services/work-visa/">work visa</a> explain both.' },
        { q: 'Which routes am I eligible for?', a: 'The <a href="/tools/immigration-eligibility-checker/">eligibility calculator</a> asks six questions and lists the routes matching your profile. It gives an indication only, so have the result checked in a free consultation.' },
      ] },
      { type: 'faq', h2: 'Australia and Germany', items: [
        { q: 'How many points do I need for Australia PR?', a: 'The pass mark is 65 points. Invitations go to the highest-ranked candidates, so the score needed in practice is often higher. <a href="/tools/australia-pr-points-calculator/">Count your points</a>.' },
        { q: 'What is the difference between the 189, 190 and 491 visas?', a: 'The 189 is permanent residence with no sponsor. The 190 is permanent residence with state nomination and adds 5 points. The 491 is a five-year regional visa that adds 15 points and can lead to PR. <a href="/countries/australia/">Australia guide</a>.' },
        { q: 'Can I go to Germany without a job offer?', a: 'Yes, with the Opportunity Card, which lets you look for work there for up to a year. You need a fully recognised qualification or at least six points. <a href="/countries/germany/opportunity-card/">Opportunity Card</a>.' },
        { q: 'How much German do I need?', a: 'Usually B2 for full recognition in healthcare, B1 for Ausbildung, and A1 German or B2 English for the Opportunity Card. Our German classes are online, from A1 to B2, at 45 days per module. <a href="/training/#german">German classes</a>.' },
        { q: 'Is Ausbildung in Germany free?', a: 'There is no tuition fee and you are paid a training allowance. You still pay for German classes and exams, the visa, travel and your first living costs. <a href="/countries/germany/ausbildung/">Ausbildung guide</a>.' },
      ] },
      { type: 'faq', h2: 'Nurses', items: [
        { q: 'Which countries can nurses from Kerala work in?', a: 'We guide nurses towards Australia, Germany, Malta, the Maldives and the UK. New applications to Denmark from nurses trained outside the EU are paused until 31 December 2026. <a href="/nursing-careers/">Nursing careers abroad</a>.' },
        { q: 'Can GNM nurses work abroad?', a: 'Yes, in several countries, though some regulators ask for extra experience or an adaptation course. BSc nurses are accepted more widely. <a href="/nursing-careers/">Compare countries for nurses</a>.' },
        { q: 'What is the Malta bridging programme?', a: 'A short adaptation programme for nurses trained outside the EU. It covers local law, patient safety and supervised clinical work, and leads to full registration. <a href="/nursing-careers/malta/">Nurses in Malta</a>.' },
        { q: 'Can I work as a nurse in Germany with English only?', a: 'No. Nurses need German, usually B1 to apply and B2 for full recognition. Malta and the Maldives work in English. <a href="/nursing-careers/germany/">Nurses in Germany</a>.' },
      ] },
      { type: 'faq', h2: 'Fees, documents and offices', items: [
        { q: 'How much does immigration consulting cost?', a: 'It depends on the country and the programme. Fees are explained and given in writing during your consultation. The first consultation is free.' },
        { q: 'What documents do I need for a visa?', a: 'Usually your passport, education certificates, experience letters, language test result and police clearance, plus anything the embassy asks for. <a href="/services/visa-documentation/">Visa documentation</a>.' },
        { q: 'How long does the process take?', a: 'It depends on the route, because employers, regulators and visa offices each set their own pace. You receive a written estimate for your route after your assessment. <a href="/how-it-works/">How it works</a>.' },
        { q: 'How do I know an agent is genuine and licensed?', a: 'Search the recruiting agent licence number on the government’s eMigrate portal and check that the name and address match. <a href="/resources/avoid-visa-fraud/">Eight checks before you pay</a>.' },
        { q: 'Is Mount Bell licensed?', a: `Yes. ${site.legalName} holds licence No. ${site.licence.number} from the ${site.licence.authority}. <a href="/about-us/licences/">Verify it on eMigrate</a>.` },
        { q: 'Where are your offices and when are they open?', a: `Kochi is our main branch (head office) and Thrissur is a branch. Both are open ${site.hours}. <a href="/contact-us/">Addresses and phone numbers</a>.` },
        { q: 'Are your language classes online?', a: 'Yes. All classes are online with flexible timing: German from A1 to B2 at 45 days per module, and a 1 month IELTS course. <a href="/training/">Language training</a>.' },
        { q: 'Is the first consultation free?', a: 'Yes, in Kochi, in Thrissur, by phone or by video call. <a href="/free-immigration-assessment/">Book a free consultation</a>.' },
      ] },
    ],
  },
  {
    path: '/resources/avoid-visa-fraud/', crumb: 'Avoid visa fraud', img: 'kerala',
    title: 'How to Identify Fake Immigration Agents | Mount Bell',
    description: 'How to identify fake immigration agents and overseas job scams: eight checks to run before you pay, including the eMigrate recruiting agent licence search.',
    label: 'Guide',
    h1: 'How to Identify Fake Immigration Agents',
    lede: 'Every year people in Kerala lose savings to agents who promise jobs and visas that do not exist. These eight checks cost nothing and take less than an hour. Run them on every agent, including us.',
    wa: 'Hi Mount Bell, I would like to verify a job offer or an agent.',
    blocks: [
      { type: 'steps', h2: 'Eight checks before you pay', items: [
        { title: 'Search the licence on eMigrate', text: `Recruiting for overseas jobs requires a Recruiting Agent licence from the Ministry of External Affairs. Ask for the number and look it up on <a href="${site.licence.verifyUrl}" target="_blank" rel="noopener">emigrate.gov.in</a>. No licence, or a licence in someone else’s name, means stop.` },
        { title: 'Visit the office', text: 'A genuine agent has a registered office matching the address on the licence. Be wary of agents who only meet in hotels or work entirely over WhatsApp.' },
        { title: 'Ask for the employer’s name', text: 'You should be told who the employer is and be able to look them up independently. “A reputed company in Europe” is not an answer.' },
        { title: 'Read the contract first', text: 'Insist on a written offer stating role, salary, hours, contract length and who pays for flights and accommodation, before you pay a fee.' },
        { title: 'Check the visa type', text: 'A job requires a work visa or work permit. Anyone who suggests travelling on a visit or tourist visa and “converting it later” is putting you at risk of deportation.' },
        { title: 'Pay the company, get a receipt', text: 'Pay by bank transfer to the company’s account and get a receipt. Requests for cash, or for transfers to a personal account, are a warning sign.' },
        { title: 'Keep your passport', text: 'Hand over your original passport only when a visa office needs it, and get an acknowledgement. An agent has no reason to hold it for months.' },
        { title: 'Distrust guarantees', text: 'Visas are decided by foreign governments. An agent who guarantees a visa, a job or PR is promising something that is not theirs to give.' },
      ] },
      { type: 'checks', h2: 'Warning signs in nurse recruitment', items: [
        { title: 'No registration, no exam, no language test', text: 'Every country registers its nurses. An offer that skips the nursing council, the exam and the language requirement is not a nursing job.' },
        { title: 'A “carer” job sold as a route to nursing', text: 'Care assistant work can be legitimate, but it is a different job with different pay and does not convert into nurse registration by itself.' },
        { title: 'Large fees for an interview slot', text: 'Charges to “book” an interview or a seat, before any employer has seen your CV, are a common scam.' },
        { title: 'Pressure to decide today', text: '“Only two seats left” is a sales tactic. A real vacancy survives you taking a day to check the licence.' },
      ] },
      { type: 'prose', h2: 'If something has already gone wrong', body: ['Act quickly, keep every receipt and message, and report it.'], list: [
        'Complain to the Protector of Emigrants. Kerala has offices in Kochi and Trivandrum.',
        'Call the Pravasi Bharatiya Sahayata Kendra helpline of the Ministry of External Affairs on 1800 11 3090 (toll free in India).',
        'File a complaint at your local police station, with copies of payments and chats.',
        'If you are already abroad, contact the nearest Indian embassy or consulate.',
      ] },
      { type: 'cert', h2: 'Check Mount Bell the same way' },
      { type: 'faq', h2: 'Questions about fraud', items: [
        { q: 'Is it legal for an agent without an MEA licence to recruit for jobs abroad?', a: 'No. Under the Emigration Act, 1983, only a registered Recruiting Agent may recruit Indian citizens for overseas employment. Sub-agents working for a licensed agent have no licence of their own, so check whose licence is being used.' },
        { q: 'I received a job offer letter by email. How can I check it?', a: 'Look up the employer independently and contact them through the details on their own website, not those in the email. Check that the role and salary are realistic, and that the visa described is a work visa. Bring the letter to us and we will tell you what we see.' },
        { q: 'Does a licence guarantee I will get the job or the visa?', a: 'No. A licence means the agent is registered and accountable. The employer still decides whom to hire, and the foreign government decides on the visa.' },
      ] },
    ],
    related: ['/about-us/licences/', '/services/work-visa/', '/fees/'],
  },
  {
    path: '/blog/', crumb: 'Blog', wide: true,
    title: 'Immigration and Overseas Job Updates from Kerala | Mount Bell Blog',
    description: 'Dated updates from Mount Bell on visa rules, nursing registration and overseas jobs, written for applicants from Kerala.',
    h1: 'Visa, Migration and Overseas Job Updates',
    lede: 'Visa rules change often. Each post is dated, so you can see how recent the information is before you rely on it.',
    blocks: [
      { type: 'posts', empty: 'New posts are on the way. Until then, our <a href="/resources/">immigration guides</a> cover the main routes.' },
    ],
    related: ['/resources/', '/resources/faqs/', '/resources/avoid-visa-fraud/'],
  },
];
