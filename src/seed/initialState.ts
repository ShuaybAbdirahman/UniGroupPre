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
    modelAnswer?: string;
  }>
> = {
  A: [
    {
      prompt: 'What is a computer?',
      rubricPrompt:
        'Define a computer, explain its four core operations (input, processing, output, storage), and give one clear example.',
      checklistItems: [
        'States that a computer is an electronic device operating under instructions stored in its own memory',
        'Explains the four core operations: input, processing, output, and storage',
        'Includes one clear everyday example of raw data becoming useful information',
      ],
      modelAnswer:
        'A computer is an electronic device, operating under the control of instructions stored in its own memory, that accepts raw data, processes it according to specified rules, produces meaningful information, and stores the results for future use.\n\n' +
        'Every computer performs four essential operations:\n' +
        '1. Input (Accepting Data): A computer takes in raw, unprocessed facts such as numbers, text, images, or sound through input devices like a keyboard, mouse, touchpad, microphone, webcam, or scanner.\n' +
        '2. Processing: Guided by software instructions held in its memory, the computer organizes, calculates, and transforms raw data into useful results.\n' +
        '3. Output (Producing Information): The computer delivers processed, meaningful information to people through output devices such as a display screen, printer, or speakers.\n' +
        '4. Storage: The computer saves data, software instructions, and finished information on storage devices such as a solid-state drive (SSD), hard disk, USB flash drive, or cloud storage so they can be used again later.\n\n' +
        'Example: When a cashier scans items at a store register (2 sodas at $1.49, 1 sandwich at $3.49, and $20.00 paid), those numbers are raw data. The computer multiplies each quantity by its price, adds the total due ($6.47), subtracts it from the payment to calculate the change ($13.53), stores the transaction, and prints a clear receipt as information.',
    },
    {
      prompt: 'What is the Internet?',
      rubricPrompt:
        'Define the Internet, explain how devices connect to it, and describe what people use it for.',
      checklistItems: [
        'Defines the Internet as a worldwide collection of interconnected computer networks',
        'Explains how devices connect using modems, routers, cables, Wi-Fi, or cellular networks',
        'Gives clear everyday uses including the Web, email, messaging, and file sharing',
      ],
      modelAnswer:
        'The Internet is a worldwide collection of interconnected computer networks that links millions of businesses, government agencies, educational institutions, and individuals around the globe.\n\n' +
        'Rather than being a single machine, the Internet works as a global network of networks. Computers, smartphones, and tablets connect to it through communications devices such as modems, routers, and wireless access points using either wired cables or wireless technologies like Wi-Fi and cellular networks. Once connected, any device can exchange data, messages, and digital resources with another device anywhere in the world.\n\n' +
        'People use the Internet every day for communication, learning, and work through core services such as:\n' +
        '- The World Wide Web: Accessing websites and webpages through a web browser and finding information with search engines.\n' +
        '- Online Communication: Sending and receiving email, instant messages, voice calls (VoIP), and live video conferences.\n' +
        '- Sharing and Cloud Services: Sharing files, streaming audio and video, joining online social networks, and collaborating on school or business projects.',
    },
    {
      prompt: 'Name one type of computer and say what people use it for?',
      rubricPrompt:
        'Name one type of computer, describe its main features briefly, and explain what people use it for.',
      checklistItems: [
        'Names one specific computer type clearly (Laptop)',
        'Describes its portable hardware setup',
        'Explains real uses for students, home users, and office work',
      ],
      modelAnswer:
        'Type of Computer: Laptop (Portable Personal Computer)\n\n' +
        'A laptop is a thin, lightweight personal computer designed for portability. It combines a folding display screen, physical keyboard, built-in touchpad, memory, internal storage (such as a solid-state drive or hard disk), speakers, microphone, webcam, and wireless Wi-Fi and Bluetooth connectivity into one compact unit that runs on battery or AC power.\n\n' +
        'What People Use a Laptop For:\n' +
        '- University and Learning: Students and instructors carry laptops between classes, libraries, and home to research topics online, write essays and group assignments, build presentations, and run study software.\n' +
        '- Everyday Communication and Media: Home users manage personal tasks, browse websites, watch videos, listen to music, and stay in touch through email, instant messaging, and video calls.\n' +
        '- Work and Business: Office staff, engineers, and mobile workers use laptops to connect to company networks, share printers and documents, access files stored on servers or in the cloud, and work from any location.',
    },
    {
      prompt: 'Name wearable devices?',
      rubricPrompt:
        'Briefly define wearable devices and name clear examples with what each one does.',
      checklistItems: [
        'Explains wearable devices as small mobile devices worn on the body',
        'Names multiple clear wearable examples (smartwatch, fitness tracker, smart glasses, wireless earbuds/headsets)',
      ],
      modelAnswer:
        'Wearable devices (wearables) are small, lightweight mobile computing devices designed to be worn directly on the body, using built-in sensors and wireless connections such as Bluetooth or Wi-Fi to interact with the user or a paired smartphone.\n\n' +
        'Common Examples of Wearable Devices:\n' +
        '1. Smartwatches: Wrist-worn devices with a small screen that display the time, show incoming calls, emails, and instant messages, give calendar reminders, and run compact mobile apps.\n' +
        '2. Fitness and Activity Trackers: Wristbands or clip-on wearables that use motion and heart-rate sensors to track daily steps, distance walked, workouts, calories burned, and sleep patterns.\n' +
        '3. Smart Glasses and Head-Mounted Displays: Eyewear or head-worn devices that show hands-free information right in front of the user, such as GPS navigation directions, notifications, or camera capture.\n' +
        '4. Wireless Earbuds, Headphones, and Headsets: Audio wearables worn in or over the ears that connect wirelessly via Bluetooth so users can listen to audio clearly or speak hands-free during phone and video calls.',
    },
  ],
  B: [
    {
      prompt: 'What is data? Give one example?',
      rubricPrompt: 'Define raw data vs. processed information and provide one clear example.',
      checklistItems: [
        'Defines data as raw, unprocessed items (text, numbers, images, audio, video)',
        'Provides a clear concrete example of raw data',
      ],
    },
    {
      prompt: 'What is a web browser? Name one?',
      rubricPrompt: 'Explain what a browser does and name at least one real web browser.',
      checklistItems: [
        'Explains that a browser retrieves and displays webpages from web servers',
        'Names a real browser (Chrome, Firefox, Edge, or Safari)',
      ],
    },
    {
      prompt: 'What is a server used for?',
      rubricPrompt: 'Explain how a server controls access to shared network resources.',
      checklistItems: [
        'Explains that a server manages hardware, software, and data on a network',
        'Mentions client computers requesting resources or webpages',
      ],
    },
    {
      prompt: 'List input devices?',
      rubricPrompt: 'List multiple input devices that enter data and instructions into a computer.',
      checklistItems: [
        'Lists keyboards and pointing devices (mouse, touchpad)',
        'Includes voice, video, or scanning devices (microphone, webcam, scanner)',
      ],
    },
  ],
  C: [
    {
      prompt: 'Name one mobile device. What can it do?',
      rubricPrompt: 'Name a mobile device (smartphone, tablet, digital camera, e-book reader) and describe its functions.',
      checklistItems: [
        'Names a concrete mobile device',
        'Explains multiple tasks it performs (calls, apps, messaging, internet, media)',
      ],
    },
    {
      prompt: 'What is the Web?',
      rubricPrompt: 'Define the World Wide Web and distinguish websites, webpages, and web servers.',
      checklistItems: [
        'Defines the Web as a global library of information available via the Internet',
        'Explains webpages, websites, and web servers',
      ],
    },
    {
      prompt: 'What is a point-of-sale (POS) terminal used for?',
      rubricPrompt: 'Explain how retail stores use POS terminals for sales and receipts.',
      checklistItems: [
        'Explains scanning purchases and calculating totals/change',
        'Notes updating inventory and printing receipts',
      ],
    },
    {
      prompt: 'Who is software developer?',
      rubricPrompt: 'Define a software developer (programmer) and their role in creating software.',
      checklistItems: [
        'States that a developer writes instructions (code) to build and test programs or apps',
        'Notes creating user interfaces and fixing errors',
      ],
    },
  ],
  D: [
    {
      prompt: 'What is information? Give one example?',
      rubricPrompt: 'Define information as processed data with meaning and give one clear example.',
      checklistItems: [
        'Explains information conveys meaning and is useful to people',
        'Gives a concrete example such as a cash register receipt or grade report',
      ],
    },
    {
      prompt: 'What does a search engine help you find?',
      rubricPrompt: 'List the types of online content a search engine locates.',
      checklistItems: [
        'Explains finding websites and webpages by keywords',
        'Mentions images, videos, news, and maps',
      ],
    },
    {
      prompt: 'What does cloud computing let people do with files?',
      rubricPrompt: 'Explain storing, accessing, and sharing files on remote Internet servers.',
      checklistItems: [
        'Explains storing and backing up files on remote servers via the Internet',
        'Mentions accessing files from multiple devices and sharing them',
      ],
    },
    {
      prompt: 'What is scanner?',
      rubricPrompt: 'Define scanner as a light-sensing input device converting printed items to digital form.',
      checklistItems: [
        'Identifies scanner as a light-sensing input device',
        'Explains converting printed text and images into digital files',
      ],
    },
  ],
  E: [
    {
      prompt: 'Differentiate Desktop and All in One Computers?',
      rubricPrompt: 'Compare physical design and components of Desktop vs. All-in-One computers.',
      checklistItems: [
        'Desktop uses a separate system unit/tower and separate monitor',
        'All-in-One integrates the system unit inside the same case as the screen',
      ],
    },
    {
      prompt: 'Define each Software and Operating system?',
      rubricPrompt: 'Define software broadly and distinguish the operating system.',
      checklistItems: [
        'Software is a series of related instructions telling hardware how to perform tasks',
        'Operating system coordinates all activities among computer hardware resources',
      ],
    },
    {
      prompt: 'Name one mobile device and one thing it is used for?',
      rubricPrompt: 'Name a mobile device and state one clear practical use.',
      checklistItems: [
        'Names a mobile device (smartphone, e-book reader, media player, or camera)',
        'States one clear everyday use',
      ],
    },
    {
      prompt: 'List the productivity software?',
      rubricPrompt: 'List common productivity applications used for documents, data, and presentations.',
      checklistItems: [
        'Lists word processing, spreadsheet, and presentation software',
        'Includes database or note-taking applications',
      ],
    },
  ],
  F: [
    {
      prompt: 'What is an app? Name one you have used?',
      rubricPrompt: 'Define application software (app) and name one real app you have used.',
      checklistItems: [
        'Defines an app as programs designed to make users more productive or assist with personal tasks',
        'Names one specific app and its purpose',
      ],
    },
    {
      prompt: 'What is a web app? Give an example?',
      rubricPrompt: 'Define a web app running in a browser and give a real example.',
      checklistItems: [
        'Explains that a web app is accessed through a browser over the Internet without local installation',
        'Gives a concrete example (Google Docs, Gmail, or web portal)',
      ],
    },
    {
      prompt: 'What is Handheld Computer?',
      rubricPrompt: 'Define a handheld computer as a small mobile device that fits in one hand.',
      checklistItems: [
        'Explains small portable size designed for one-hand operation',
        'Notes field uses such as barcode scanning, deliveries, or inventory',
      ],
    },
    {
      prompt: 'What is online communication and media?',
      rubricPrompt: 'Explain sharing text, audio, video, and interactive messages over the Internet.',
      checklistItems: [
        'Covers online communication (email, instant messaging, chat, VoIP, video calls)',
        'Covers digital media (streaming audio, video, photos, and social networks)',
      ],
    },
  ],
  G: [
    {
      prompt: 'What is a computer network?',
      rubricPrompt: 'Define a computer network as connected computers/devices sharing resources.',
      checklistItems: [
        'Defines a network as computers and devices connected via communications devices and media',
        'Explains sharing hardware, software, data, and an Internet connection',
      ],
    },
    {
      prompt: 'What is an instant message used for?',
      rubricPrompt: 'Explain real-time text/media messaging between connected users.',
      checklistItems: [
        'Explains exchanging typed messages, files, and media in real time',
        'Notes quick coordination with teammates or contacts',
      ],
    },
    {
      prompt: 'What is Mainframe computer?',
      rubricPrompt: 'Define a large, powerful, expensive enterprise server handling thousands of users.',
      checklistItems: [
        'Describes large scale, high reliability, and concurrent processing for hundreds/thousands of users',
        'Notes bank, airline, or government enterprise transactions',
      ],
    },
    {
      prompt: 'What is webpage?',
      rubricPrompt: 'Define a webpage as an electronic document on the Web.',
      checklistItems: [
        'Defines a webpage as an electronic document containing text, graphics, audio, video, and hyperlinks',
        'Notes viewing webpages inside a browser',
      ],
    },
  ],
  H: [
    {
      prompt: 'What is a computer port used for?',
      rubricPrompt: 'Explain how a port connects external peripheral devices to a computer.',
      checklistItems: [
        'Defines a port as the connection point where peripheral devices attach or communicate',
        'Gives examples (USB, HDMI, audio jack, or Ethernet)',
      ],
    },
    {
      prompt: 'What can Bluetooth connect?',
      rubricPrompt: 'Explain short-range wireless pairing with headphones, keyboards, speakers, and phones.',
      checklistItems: [
        'Explains short-range radio wave wireless technology',
        'Lists connected devices (wireless headsets, earbuds, speakers, mice, keyboards, smartphones)',
      ],
    },
    {
      prompt: 'What are terminals?',
      rubricPrompt: 'Define terminals as computers/devices transmitting data to or receiving from a host/server.',
      checklistItems: [
        'Explains specialized devices with input/output for a specific purpose (ATM, POS, self-service kiosk)',
        'Notes communication with a central server',
      ],
    },
    {
      prompt: 'Name lists of networks?',
      rubricPrompt: 'List standard network types and classifications (LAN, WAN, MAN, PAN, Home/Business).',
      checklistItems: [
        'Names PAN, LAN, MAN, and WAN',
        'Distinguishes wired, wireless (WLAN), home, and enterprise networks',
      ],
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
    ...(item.modelAnswer ? { modelAnswer: item.modelAnswer } : {}),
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
      electionLocked: code !== 'A',
      groupAccessLocked: code !== 'A',
    };
  }

  return {
    courseInfo: {
      title: 'Batch 11-A · Faculty Engineering · Foundation Year One',
      assignmentTitle: 'Group Assignment: Chapters 1-3',
      instructions: '',
    },
    deadlineIso: DEFAULT_DEADLINE_ISO,
    roster,
    groups,
    practiceProgress: {},
  };
}
