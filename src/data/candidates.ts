// Candidate stories on /success-stories/, taken from the posters and page design the client supplied.
// Each photo is /public/img/candidates/<candidateId>.webp (216px square). `photo: false` shows initials instead.
export interface Candidate {
  name: string;
  role?: string;                    // only when the client has confirmed it
  date?: [label: string, month: string];  // ['Visa granted', '2026-11']
  photo?: false;
}
export interface CandidateCountry {
  slug: string;
  name: string;
  heading: string;
  text: string;                     // may contain inline HTML links
  groups: { heading?: string; people: Candidate[] }[];
}

const all = (role: string, names: string[]): Candidate[] => names.map((name) => ({ name, role }));

export const candidateCountries: CandidateCountry[] = [
  {
    slug: 'malta', name: 'Malta', heading: 'Malta work visa success stories',
    text: 'Radiographers, managers and allied assistants who took up jobs in Malta. A job offer comes first, because the permit is tied to one employer and role. See <a href="/countries/malta/">how the Malta work permit works</a>.',
    groups: [
      { heading: 'Radiographers in Malta', people: [
        ...all('Radiographer', ['Susmith Sanjayan', 'Neethu Jose', 'Tony Scaria', 'Abdhulla Minz', 'Jijo Joji']),
        { name: 'Aswin Panangavil and Sebin Joseph', role: 'Radiographers' },
        ...all('Radiographer', [
          'Vivek Takasi', 'Thomas Benny', 'Mrudhul', 'Joshwa Paul', 'Don Mathew', 'Shintomon', 'Robin Joseph', 'Sudin Thomas', 'Davis Jacob',
          'Chethan Parandala Sesappa', 'Nipin', 'Kiran', 'Jaiby Jacob', 'Santhosh Varghese', 'Anandhakrishnan', 'Raghunath Arunachalam',
        ]),
      ] },
      { heading: 'Managers in Malta', people: [
        { name: 'Angel Paul', role: 'Manager' },
        { name: 'Midhun Dinesan', role: 'Manager' },
        { name: 'Ankitha Radakrishnan', role: 'Assistant manager' },
        { name: 'Ajaydas', role: 'Manager' },
        { name: 'Akshay Boss', role: 'Assistant manager' },
        { name: 'Joshna George', role: 'Manager' },
      ] },
      { heading: 'Allied assistants in Malta', people: [
        { name: 'Leona Joseph', role: 'Allied assistant', date: ['Started work', '2026-12'] },
        { name: 'Roopa Unnikrishnan', role: 'Allied assistant', date: ['Visa granted', '2026-11'] },
        { name: 'Prakash Perumal', role: 'Allied assistant', date: ['Visa granted', '2026-11'], photo: false },
        { name: 'Jerin Saji', role: 'Allied assistant', date: ['Visa granted', '2026-11'], photo: false },
      ] },
    ],
  },
  {
    slug: 'latvia', name: 'Latvia', heading: 'Latvia success stories',
    text: 'Sarun, Sanu and Sreejith, all CNC machinists, were granted D-type employment visas for Latvia in December 2026. See <a href="/overseas-jobs/#trades">overseas jobs in skilled trades</a>.',
    groups: [
      { heading: 'CNC machinists in Latvia', people: [
        { name: 'Sreejith Sundar Sundaran', role: 'CNC machinist', date: ['Visa granted', '2026-12'] },
        { name: 'Sarun', role: 'CNC machinist', date: ['Visa granted', '2026-12'], photo: false },
        { name: 'Sanu', role: 'CNC machinist', date: ['Visa granted', '2026-12'], photo: false },
      ] },
    ],
  },
  {
    slug: 'maldives', name: 'Maldives', heading: 'Maldives success stories',
    text: 'Candidates who moved to the Maldives for work. If you are a nurse, start with our guide to <a href="/nursing-careers/maldives/">registered nurse jobs in the Maldives</a>.',
    groups: [
      { heading: 'Speech therapists in the Maldives', people: all('Speech therapist', ['Anumol', 'Santra Bessy']) },
      { heading: 'More candidates in the Maldives', people: [
        'Neethu and family', 'Shilpa Varghese', 'Jothish Chellan', 'Anu Mathew', 'Niranjana Renjith', 'Karthik', 'Asha Xavier',
        'Radhika Raveendran Sheeja', 'Bhaskar Kumara', 'Amurtha Shaji', 'Jemma Sunny', 'Jincy Babu', 'Albin Anil', 'Suvarna Subash',
        'Sethulakshmi', 'Roslin Chacko', 'Revathy', 'Teena Santhosh', 'Rajesh Rajendran', 'Reshma', 'Muhammed Aman',
      ].map((name) => ({ name })) },
    ],
  },
  {
    slug: 'denmark', name: 'Denmark', heading: 'Denmark success stories',
    text: 'A batch of Mount Bell nurses travelled to Denmark in January 2026. The rules have changed since: nurse authorisation is currently closed to most applicants from outside the EU. Read the <a href="/nursing-careers/denmark/">current rules for nurses in Denmark</a> before you plan.',
    groups: [
      { people: [
        'Ashin Joseph', 'Amala Francis', 'Bissymol Varghese', 'Nimisha Thomas', 'Jerin Mathew', 'Dhanya Kurian', 'Rincy John',
        'Lisha Shaji and Midhun', 'Virony and family', 'Tincy Thomas and Jince George', 'Arathi', 'Feona', 'Ramya', 'Arya Hariprasad',
        'Rosemol', 'Snisha K Pradeep', 'Jismy Varghese', 'Anu Mathew', 'Anna P Eapen', 'Jinta Rajan', 'Gopika Kannan',
        'Rincy Robert and Vineetha Varghese',
      ].map((name) => ({ name })) },
    ],
  },
];

/** Page anchor and photo file name: 'neethu-jose-radiographer-malta'. */
export const candidateId = (p: Candidate, country: CandidateCountry) =>
  [p.name, p.role, country.slug].filter(Boolean).join(' ').toLowerCase().replace(/\s+/g, '-');
