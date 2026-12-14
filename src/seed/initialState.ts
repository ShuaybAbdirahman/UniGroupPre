import type { AppState, AssignmentQuestion, GroupCode, Student } from '../types/unigroup';
import { GROUP_CODES } from '../types/unigroup';

const DEFAULT_DEADLINE_ISO = '2026-12-20T18:00:00.000Z';

const RAW_ROSTER: Array<{ id: string; name: string; group: GroupCode }> = [
  // GROUP A (10 Students - ACTIVE)
  { id: 'B00021236', name: 'Cabduqaadir Yaxye Cabdullaahi', group: 'A' },
  { id: 'B00021235', name: 'Sakariye Abukar Ciise', group: 'A' },
  { id: 'B00021234', name: 'Maxamed Xasan Ibraahim', group: 'A' },
  { id: 'B00021233', name: 'Yuusuf Muxudiin Xasan', group: 'A' },
  { id: 'B00021232', name: 'Siciid Axmed Cali', group: 'A' },
  { id: 'B00021231', name: 'Liibaan Cali Cimi', group: 'A' },
  { id: 'B00021230', name: 'Cabdikariim Daahir Axmed', group: 'A' },
  { id: 'B00021229', name: 'Cabdiraxmaan Xasan Maxamed', group: 'A' },
  { id: 'B00021228', name: 'Jawaahir Axmed Aweys', group: 'A' },
  { id: 'B00021227', name: 'Shucayb Cabdiraxmaan Xuseen', group: 'A' },

  // GROUP B (10 Students)
  { id: 'B00021226', name: 'Axmed Cismaan Maxamed Kaarshee', group: 'B' },
  { id: 'B00021225', name: 'Faadumo Cali Maxamuud', group: 'B' },
  { id: 'B00021224', name: 'Zamzam Abdikadir Ahmed', group: 'B' },
  { id: 'B00021223', name: 'Ridwan Ali Abdullahi', group: 'B' },
  { id: 'B00021222', name: 'Saacid Axmed Cali', group: 'B' },
  { id: 'B00021218', name: 'Anas Xasan Wardhere', group: 'B' },
  { id: 'B00021216', name: 'Amino Cali Daahir', group: 'B' },
  { id: 'B00021215', name: 'Cabdullaahi Cali Daahir', group: 'B' },
  { id: 'B00021214', name: 'Ibrahim Cusman Maxamed', group: 'B' },
  { id: 'B00021213', name: 'Fahma Muuse Siyaad', group: 'B' },

  // GROUP C (10 Students)
  { id: 'B00021212', name: 'Nafiso Cabdiraxmaan Xasan', group: 'C' },
  { id: 'B00021210', name: 'Cabdicasiis Maxamed Aaden', group: 'C' },
  { id: 'B00021207', name: 'Xaliimo Mahad Mataan', group: 'C' },
  { id: 'B00021204', name: 'Cabdiraxmaan Cabdi Abuukar', group: 'C' },
  { id: 'B00021203', name: 'Maxamed Cabdulqaadir Muxidiin', group: 'C' },
  { id: 'B00021202', name: 'Aamin Xasan Cabdiraxiin', group: 'C' },
  { id: 'B00021201', name: 'Mohamed Suleiman Ibrahim', group: 'C' },
  { id: 'B00021199', name: 'Maxamed Mocow Xassan', group: 'C' },
  { id: 'B00021196', name: 'Nuurdiin Maxamuud Maxamed', group: 'C' },
  { id: 'B00021194', name: 'Faadumo Maxamd Abuukar', group: 'C' },

  // GROUP D (10 Students)
  { id: 'B00021193', name: 'Cabdikariin Maxamed Xuseen', group: 'D' },
  { id: 'B00021192', name: 'Nasra Abdirizak Axmed', group: 'D' },
  { id: 'B00021190', name: 'Xuseen Maxamed Xuseen', group: 'D' },
  { id: 'B00021189', name: 'Cadnaan Cabdiraxmaan Maxamuud', group: 'D' },
  { id: 'B00021188', name: 'Maxamed Idriis Cabdulqadir', group: 'D' },
  { id: 'B00021187', name: 'Maryan Ibraahim Maxamuud', group: 'D' },
  { id: 'B00021186', name: 'Khaalid Cumar Muuse', group: 'D' },
  { id: 'B00021185', name: 'Nuur Cali Maxamed', group: 'D' },
  { id: 'B00021184', name: 'Ciise Axmed Xassan', group: 'D' },
  { id: 'B00021182', name: 'Maxamed Yaasiin Axmed', group: 'D' },

  // GROUP E (10 Students)
  { id: 'B00021181', name: 'Cabdalla Bashiir Cumar', group: 'E' },
  { id: 'B00021180', name: 'Cisman Cali Cisman', group: 'E' },
  { id: 'B00021179', name: 'Yaxye Axmed Khaliif', group: 'E' },
  { id: 'B00021178', name: 'Shukri Cabduqaadir Axmed', group: 'E' },
  { id: 'B00021177', name: 'Maariya Cabdulaahi Maxamuud', group: 'E' },
  { id: 'B00021176', name: 'Anas Maxamuud Diiriye', group: 'E' },
  { id: 'B00021174', name: 'Cabdixakiin Barre Cabdullaahi', group: 'E' },
  { id: 'B00021165', name: 'Liibaan Axmed Cabdullaahi', group: 'E' },
  { id: 'B00021163', name: 'Cumar Muxudiin Maxamud', group: 'E' },
  { id: 'B00021161', name: 'Cabdlla cumar maxamuud', group: 'E' },

  // GROUP F (10 Students)
  { id: 'B00021159', name: 'Cabdalle Xasan Cali', group: 'F' },
  { id: 'B00021156', name: 'Sidcali Axmed Salaad', group: 'F' },
  { id: 'B00021153', name: 'Cabdifitaax Maxamed Cumar', group: 'F' },
  { id: 'B00021151', name: 'Nasro Xuseen Maxamud', group: 'F' },
  { id: 'B00021149', name: 'Maryama Mohamedkheyr Adan', group: 'F' },
  { id: 'B00021146', name: 'Axmed Khaliif Cabdi', group: 'F' },
  { id: 'B00021141', name: 'Cabdullaahi Maxamed Cismaan', group: 'F' },
  { id: 'B00021140', name: 'Maryan Cabdicasiis Xasan', group: 'F' },
  { id: 'B00021139', name: 'Mascuud Cabdi Gacal', group: 'F' },
  { id: 'B00021136', name: 'Salaad Xuseen Cali', group: 'F' },

  // GROUP G (10 Students)
  { id: 'B00021135', name: 'Cabdiwahaab Cabdulle Axmed', group: 'G' },
  { id: 'B00021134', name: 'Maxamed Aadan Mursal', group: 'G' },
  { id: 'B00021132', name: 'Cumar Cabdirisaaq Maxamed', group: 'G' },
  { id: 'B00021131', name: 'Cabdirashiid Xuseen Maxamuud', group: 'G' },
  { id: 'B00021123', name: 'Maryan Muuse Cali', group: 'G' },
  { id: 'B00021120', name: 'Suleymaan Faarax Maxamuud', group: 'G' },
  { id: 'B00021119', name: 'Yahye Axmad xasan', group: 'G' },
  { id: 'B00021116', name: 'Cabdifitaax Cumar Maxamed', group: 'G' },
  { id: 'B00021115', name: 'Cabdiqadar Ibraahim Jaamac', group: 'G' },
  { id: 'B00021114', name: 'Mucsab Cabdikarin Sacid', group: 'G' },

  // GROUP H (14 Students)
  { id: 'B00021112', name: 'Mohamed Abubakar Yakub', group: 'H' },
  { id: 'B00021110', name: 'Amin Nur Tohow', group: 'H' },
  { id: 'B00021108', name: 'Ayman Nuur Maxamed', group: 'H' },
  { id: 'B00021107', name: 'Cabdisalaam Cabdiraxmaan Maxamed', group: 'H' },
  { id: 'B00021105', name: 'Sumayo Maxamuud Xirsi', group: 'H' },
  { id: 'B00021104', name: 'Maxamed Faarax Cusmaan', group: 'H' },
  { id: 'B00021100', name: 'Sihaam Abuukar Maxamed', group: 'H' },
  { id: 'B00021098', name: 'Maxamed Nuur Cabdi', group: 'H' },
  { id: 'B00021095', name: 'Xafso Axmed Cusmaan', group: 'H' },
  { id: 'B00021094', name: "Raa'ido Qaasim Haaruun", group: 'H' },
  { id: 'B00021090', name: 'Ilyaas Cabdiraxmaan Sabriye', group: 'H' },
  { id: 'B00021088', name: 'Axmed Cali Aadan', group: 'H' },
  { id: 'B00021085', name: 'Sakariye Cabdullaahi Axmed', group: 'H' },
  { id: 'B00022764', name: 'Cabdulaahi Daahir Salaad', group: 'H' },
];

const GROUP_QUESTIONS: Record<
  GroupCode,
  Array<{
    prompt: string;
    rubricPrompt: string;
    checklistItems: string[];
  }>
> = {
  A: [
    {
      prompt: 'What is a computer?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'Main steps explained', 'Own example'],
    },
    {
      prompt: 'What is the Internet?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'How it connects', 'Common uses'],
    },
    {
      prompt: 'Name one type of computer and say what people use it for?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Names one computer type', 'Explains what it is used for'],
    },
    {
      prompt: 'Name wearable devices?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Defines wearables briefly', 'Lists clear examples'],
    },
  ],
  B: [
    {
      prompt: 'What is data? Give one example?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'Own example'],
    },
    {
      prompt: 'What is a web browser? Name one?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Explains browser purpose', 'Names one browser'],
    },
    {
      prompt: 'What is a server used for?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear explanation', 'Own example'],
    },
    {
      prompt: 'List input devices?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Lists multiple input devices'],
    },
  ],
  C: [
    {
      prompt: 'Name one mobile device. What can it do?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Names a mobile device', 'Lists key functions'],
    },
    {
      prompt: 'What is the Web?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'Key components'],
    },
    {
      prompt: 'What is a point-of-sale (POS) terminal used for?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Explains retail use'],
    },
    {
      prompt: 'Who is software developer?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition'],
    },
  ],
  D: [
    {
      prompt: 'What is information? Give one example?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'Own example'],
    },
    {
      prompt: 'What does a search engine help you find?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Explains search results clearly'],
    },
    {
      prompt: 'What does cloud computing let people do with files?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Explains remote storage and access'],
    },
    {
      prompt: 'What is scanner?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition'],
    },
  ],
  E: [
    {
      prompt: 'Differentiate Desktop and All in One Computers?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Compares both designs clearly'],
    },
    {
      prompt: 'Define each Software and Operating system?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Defines software', 'Defines operating system'],
    },
    {
      prompt: 'Name one mobile device and one thing it is used for?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Names a mobile device', 'States one practical use'],
    },
    {
      prompt: 'List the productivity software?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Lists common productivity apps'],
    },
  ],
  F: [
    {
      prompt: 'What is an app? Name one you have used?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'Names one app'],
    },
    {
      prompt: 'What is a web app? Give an example?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition', 'Own example'],
    },
    {
      prompt: 'What is Handheld Computer?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear explanation'],
    },
    {
      prompt: 'What is online communication and media?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Covers communication', 'Covers digital media'],
    },
  ],
  G: [
    {
      prompt: 'What is a computer network?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition'],
    },
    {
      prompt: 'What is an instant message used for?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear explanation'],
    },
    {
      prompt: 'What is Mainframe computer?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition'],
    },
    {
      prompt: 'What is webpage?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition'],
    },
  ],
  H: [
    {
      prompt: 'What is a computer port used for?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear explanation', 'Examples included'],
    },
    {
      prompt: 'What can Bluetooth connect?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Lists compatible devices'],
    },
    {
      prompt: 'What are terminals?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Clear definition'],
    },
    {
      prompt: 'Name lists of networks?',
      rubricPrompt: 'Write your own answer.',
      checklistItems: ['Lists standard network types'],
    },
  ],
};

function buildQuestionsForGroup(groupCode: GroupCode): AssignmentQuestion[] {
  return GROUP_QUESTIONS[groupCode].map((item, idx) => ({
    id: `${groupCode}-Q${idx + 1}`,
    number: idx + 1,
    prompt: item.prompt,
    rubricPrompt: item.rubricPrompt,
    checklistItems: item.checklistItems,
  }));
}

export function createInitialState(): AppState {
  const roster: Student[] = RAW_ROSTER.map((item) => ({
    studentId: item.id,
    fullName: item.name,
    group: item.group,
    batch: 'B11-A',
  }));

  const groups = {} as AppState['groups'];
  for (const code of GROUP_CODES) {
    groups[code] = {
      code,
      questions: buildQuestionsForGroup(code),
      votes: {},
      manualLeaderId: null,
      electionLocked: true,
      groupAccessLocked: true,
    };
  }

  return {
    courseInfo: {
      title: 'Batch 11-A · Faculty Engineering · Foundation Year One',
      assignmentTitle: 'Group Assignment: Chapters 1-3',
      instructions: '',
    },
    deadlineIso: DEFAULT_DEADLINE_ISO,
    appClosed: true,
    roster,
    groups,
    practiceProgress: {},
    activityLog: [],
  };
}
