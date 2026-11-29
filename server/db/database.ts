import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';

export interface IAdmin {
  _id: string;
  name: string;
  email: string;
  password: string; // hashed
  role: 'admin' | 'librarian';
  profileImage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IBook {
  _id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  publisher: string;
  publicationYear: number;
  description: string;
  coverImage: string;
  totalCopies: number;
  availableCopies: number;
  createdAt: string;
  updatedAt: string;
}

export interface IStudent {
  _id: string;
  fullName: string;
  studentId: string;
  email: string;
  phone: string;
  department: string;
  course: string;
  academicYear: string;
  address: string;
  profileImage: string;
  status: 'active' | 'inactive';
  registrationDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface IPaymentRecord {
  amount: number;
  paidAt: string;
  recordedBy: string;
  paymentMethod: string;
}

export interface ITransaction {
  _id: string;
  student: string | IStudent;
  book: string | IBook;
  issueDate: string;
  dueDate: string;
  returnDate: string | null;
  status: 'issued' | 'returned';
  overdueDays: number;
  fineAmount: number;
  finePaymentStatus: 'paid' | 'unpaid' | 'waived' | 'none';
  notes?: string;
  paymentHistory: IPaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface ICategory {
  _id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ISettings {
  finePerDay: number;
  borrowingPeriodDays: number;
  maxBorrowLimit: number;
  libraryName: string;
  contactEmail: string;
  contactPhone: string;
  updatedAt: string;
}

export interface IDatabaseSchema {
  admins: IAdmin[];
  books: IBook[];
  students: IStudent[];
  transactions: ITransaction[];
  categories: ICategory[];
  settings: ISettings;
}

function generateObjectId(): string {
  const timestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  const random = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return (timestamp + random).substring(0, 24);
}

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'library_db.json');

class DatabaseStore {
  private data: IDatabaseSchema = {
    admins: [],
    books: [],
    students: [],
    transactions: [],
    categories: [],
    settings: {
      finePerDay: 5,
      borrowingPeriodDays: 14,
      maxBorrowLimit: 3,
      libraryName: 'AbsonTech Central Academic Library',
      contactEmail: 'admin@library.com',
      contactPhone: '+91 98765 00112',
      updatedAt: new Date().toISOString(),
    },
  };

  constructor() {
    this.init();
  }

  private init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        if (this.data?.settings?.libraryName?.includes('BiblioTech')) {
          this.data.settings.libraryName = 'AbsonTech Central Academic Library';
          this.save();
        }
      } catch (err) {
        console.error('Error reading DB file, re-initializing database', err);
        this.seedInitialData();
      }
    } else {
      this.seedInitialData();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to persist database to file:', err);
    }
  }

  public seedInitialData() {
    console.log('🌱 Seeding Library Database with realistic demo data...');

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync('admin123', salt);

    const adminId = generateObjectId();
    const admin: IAdmin = {
      _id: adminId,
      name: 'Dr. Rajesh Sharma',
      email: 'admin@library.com',
      password: hashedPassword,
      role: 'admin',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      createdAt: new Date('2024-01-01').toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const categoriesData = [
      { name: 'Computer Science', description: 'Core algorithms, architectures, operating systems, and computation' },
      { name: 'Software Engineering', description: 'Software design patterns, clean code, architecture, and testing' },
      { name: 'Artificial Intelligence', description: 'Machine learning, deep learning, NLP, and neural networks' },
      { name: 'Database Systems', description: 'Relational databases, SQL, NoSQL, data modeling, and distributed storage' },
      { name: 'Web Development', description: 'Modern frontend, backend frameworks, APIs, and cloud microservices' },
      { name: 'Mathematics & Statistics', description: 'Discrete mathematics, linear algebra, probability, and optimization' },
      { name: 'Business & Management', description: 'Technology entrepreneurship, management science, and leadership' },
      { name: 'Literature & Fiction', description: 'Classic and modern world literature, humanities, and philosophy' },
    ];

    const categories: ICategory[] = categoriesData.map(c => ({
      _id: generateObjectId(),
      name: c.name,
      description: c.description,
      createdAt: new Date('2024-01-10').toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const booksData = [
      {
        title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
        author: 'Robert C. Martin',
        isbn: '978-0132350884',
        category: 'Software Engineering',
        publisher: 'Prentice Hall',
        publicationYear: 2008,
        description: 'Even bad code can function. But if code isn’t clean, it can bring a development organization to its knees.',
        coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
        totalCopies: 6,
        availableCopies: 4,
      },
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
        isbn: '978-0201633610',
        category: 'Software Engineering',
        publisher: 'Addison-Wesley Professional',
        publicationYear: 1994,
        description: 'Capturing a wealth of experience about the design of object-oriented software, four top-notch designers present a catalog of simple solutions.',
        coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 3,
      },
      {
        title: 'Introduction to Algorithms (CLRS)',
        author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
        isbn: '978-0262033848',
        category: 'Computer Science',
        publisher: 'MIT Press',
        publicationYear: 2009,
        description: 'Comprehensive update of the leading algorithms text, with new chapters on van Emde Boas trees and multithreaded algorithms.',
        coverImage: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
        totalCopies: 8,
        availableCopies: 5,
      },
      {
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        isbn: '978-1449373320',
        category: 'Database Systems',
        publisher: "O'Reilly Media",
        publicationYear: 2017,
        description: 'The big ideas behind reliable, scalable, and maintainable systems for data processing and storage.',
        coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
        totalCopies: 7,
        availableCopies: 4,
      },
      {
        title: 'Deep Learning',
        author: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville',
        isbn: '978-0262035613',
        category: 'Artificial Intelligence',
        publisher: 'MIT Press',
        publicationYear: 2016,
        description: 'An introduction to a broad range of topics for deep learning, covering mathematical foundations and practical neural networks.',
        coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
        totalCopies: 6,
        availableCopies: 3,
      },
      {
        title: 'Full-Stack React, TypeScript, and Node',
        author: 'David Choi',
        isbn: '978-1800200845',
        category: 'Web Development',
        publisher: 'Packt Publishing',
        publicationYear: 2021,
        description: 'A complete developer guide to building scalable, enterprise-grade full-stack web applications with modern TypeScript.',
        coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 3,
      },
      {
        title: 'Database System Concepts (7th Edition)',
        author: 'Abraham Silberschatz, Henry F. Korth, S. Sudarshan',
        isbn: '978-0078022159',
        category: 'Database Systems',
        publisher: 'McGraw-Hill Education',
        publicationYear: 2019,
        description: 'Presents the fundamental concepts of database management in an intuitive manner geared toward student mastery.',
        coverImage: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80',
        totalCopies: 7,
        availableCopies: 5,
      },
      {
        title: 'Artificial Intelligence: A Modern Approach',
        author: 'Stuart Russell, Peter Norvig',
        isbn: '978-0134610993',
        category: 'Artificial Intelligence',
        publisher: 'Pearson',
        publicationYear: 2020,
        description: 'The most comprehensive, up-to-date introduction to the theory and practice of artificial intelligence.',
        coverImage: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=600&q=80',
        totalCopies: 8,
        availableCopies: 6,
      },
      {
        title: 'Computer Networking: A Top-Down Approach',
        author: 'James Kurose, Keith Ross',
        isbn: '978-0133594140',
        category: 'Computer Science',
        publisher: 'Pearson',
        publicationYear: 2020,
        description: 'Focuses on the internet and the important issues of networking, with early emphasis on application-layer paradigms.',
        coverImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80',
        totalCopies: 6,
        availableCopies: 5,
      },
      {
        title: 'Modern Operating Systems (4th Edition)',
        author: 'Andrew S. Tanenbaum, Herbert Bos',
        isbn: '978-0133591620',
        category: 'Computer Science',
        publisher: 'Pearson',
        publicationYear: 2014,
        description: 'Widely praised for its clear explanations and balanced treatment of operating systems theory and modern practical implementations.',
        coverImage: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 4,
      },
      {
        title: 'Refactoring: Improving the Design of Existing Code',
        author: 'Martin Fowler',
        isbn: '978-0134757599',
        category: 'Software Engineering',
        publisher: 'Addison-Wesley Professional',
        publicationYear: 2018,
        description: 'Explains the principles and best practices of refactoring, showing how to make software easier to understand and cheaper to modify.',
        coverImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=600&q=80',
        totalCopies: 4,
        availableCopies: 3,
      },
      {
        title: 'The Pragmatic Programmer: Your Journey To Mastery',
        author: 'David Thomas, Andrew Hunt',
        isbn: '978-0135957059',
        category: 'Software Engineering',
        publisher: 'Addison-Wesley Professional',
        publicationYear: 2019,
        description: 'One of the most significant books in modern software craft, examining the core tenets of pragmatic development.',
        coverImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=600&q=80',
        totalCopies: 6,
        availableCopies: 4,
      },
      {
        title: 'Linear Algebra and Its Applications',
        author: 'Gilbert Strang',
        isbn: '978-0030105678',
        category: 'Mathematics & Statistics',
        publisher: 'Cengage Learning',
        publicationYear: 2016,
        description: 'Clear, concise introductions to matrix operations, eigenvalues, eigenvectors, and applied linear transformations.',
        coverImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 4,
      },
      {
        title: 'Probability and Statistics for Engineers and Scientists',
        author: 'Ronald E. Walpole, Raymond H. Myers',
        isbn: '978-0321629111',
        category: 'Mathematics & Statistics',
        publisher: 'Pearson',
        publicationYear: 2016,
        description: 'Classic text giving a thorough, rigorous treatment of statistical methods, hypothesis testing, and regression analysis.',
        coverImage: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 3,
      },
      {
        title: 'Zero to One: Notes on Startups, or How to Build the Future',
        author: 'Peter Thiel, Blake Masters',
        isbn: '978-0804139298',
        category: 'Business & Management',
        publisher: 'Crown Business',
        publicationYear: 2014,
        description: 'The great secret of our time is that there are still uncharted frontiers to explore and new inventions to create.',
        coverImage: 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=600&q=80',
        totalCopies: 6,
        availableCopies: 5,
      },
      {
        title: 'The Lean Startup: How Constant Innovation Creates Radically Successful Businesses',
        author: 'Eric Ries',
        isbn: '978-0307887894',
        category: 'Business & Management',
        publisher: 'Crown Business',
        publicationYear: 2011,
        description: 'Most startups fail. But many of those failures are preventable through validated learning and agile business cycles.',
        coverImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 4,
      },
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '978-0060935467',
        category: 'Literature & Fiction',
        publisher: 'Harper Perennial',
        publicationYear: 1960,
        description: 'The unforgettable novel of a childhood in a sleepy Southern town and the crisis of conscience that rocked it.',
        coverImage: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&q=80',
        totalCopies: 4,
        availableCopies: 3,
      },
      {
        title: '1984',
        author: 'George Orwell',
        isbn: '978-0451524935',
        category: 'Literature & Fiction',
        publisher: 'Signet Classic',
        publicationYear: 1949,
        description: 'A startling and haunting vision of the world, so vividly imagined from its first page to its chilling end.',
        coverImage: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=600&q=80',
        totalCopies: 6,
        availableCopies: 5,
      },
      {
        title: 'Node.js Design Patterns (3rd Edition)',
        author: 'Mario Casciaro, Luciano Mammino',
        isbn: '978-1839214110',
        category: 'Web Development',
        publisher: 'Packt Publishing',
        publicationYear: 2020,
        description: 'Master best practices, asynchronous patterns, streams, microservices, and reactive programming with Node.js.',
        coverImage: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=600&q=80',
        totalCopies: 5,
        availableCopies: 3,
      },
      {
        title: 'Cracking the Coding Interview',
        author: 'Gayle Laakmann McDowell',
        isbn: '978-0984782857',
        category: 'Computer Science',
        publisher: 'CareerCup',
        publicationYear: 2015,
        description: '189 programming questions and solutions covering big-O, data structures, algorithm problem solving, and soft skills.',
        coverImage: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=600&q=80',
        totalCopies: 8,
        availableCopies: 6,
      },
    ];

    const books: IBook[] = booksData.map(b => ({
      _id: generateObjectId(),
      ...b,
      createdAt: new Date('2024-01-15').toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const studentsData = [
      {
        fullName: 'Aarav Sharma',
        studentId: 'STU2024001',
        email: 'aarav.sharma@campus.edu.in',
        phone: '+91 98201 12345',
        department: 'Computer Science & Engineering',
        course: 'B.Tech CSE',
        academicYear: '3rd Year',
        address: 'Flat 402, Nilgiri Towers, Bandra West, Mumbai, MH',
        profileImage: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-01-20',
      },
      {
        fullName: 'Priya Patel',
        studentId: 'STU2024002',
        email: 'priya.patel@campus.edu.in',
        phone: '+91 97123 45678',
        department: 'Information Technology',
        course: 'B.Tech IT',
        academicYear: '2nd Year',
        address: 'B-14, Shanti Nagar, Navrangpura, Ahmedabad, GJ',
        profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-01-22',
      },
      {
        fullName: 'Rohan Iyer',
        studentId: 'STU2024003',
        email: 'rohan.iyer@campus.edu.in',
        phone: '+91 98450 67890',
        department: 'Data Science & AI',
        course: 'M.Tech AI',
        academicYear: '1st Year',
        address: '77, 4th Cross, Indiranagar, Bengaluru, KA',
        profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-02-01',
      },
      {
        fullName: 'Ananya Gupta',
        studentId: 'STU2024004',
        email: 'ananya.gupta@campus.edu.in',
        phone: '+91 99100 23456',
        department: 'Computer Science & Engineering',
        course: 'B.Tech CSE',
        academicYear: '4th Year',
        address: 'C-22, Hauz Khas Enclave, New Delhi, DL',
        profileImage: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-02-05',
      },
      {
        fullName: 'Vikram Malhotra',
        studentId: 'STU2024005',
        email: 'vikram.malhotra@campus.edu.in',
        phone: '+91 98300 78901',
        department: 'Electronics & Communication',
        course: 'B.Tech ECE',
        academicYear: '3rd Year',
        address: '15/2, Ballygunge Circular Rd, Kolkata, WB',
        profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-02-10',
      },
      {
        fullName: 'Sneha Reddy',
        studentId: 'STU2024006',
        email: 'sneha.reddy@campus.edu.in',
        phone: '+91 94401 56789',
        department: 'Business Administration',
        course: 'MBA Tech',
        academicYear: '2nd Year',
        address: 'Road No. 36, Jubilee Hills, Hyderabad, TS',
        profileImage: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-02-14',
      },
      {
        fullName: 'Rahul Verma',
        studentId: 'STU2024007',
        email: 'rahul.verma@campus.edu.in',
        phone: '+91 98930 11223',
        department: 'Mechanical Engineering',
        course: 'B.Tech ME',
        academicYear: '2nd Year',
        address: 'Plot 88, MP Nagar Zone 2, Bhopal, MP',
        profileImage: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-02-18',
      },
      {
        fullName: 'Kavya Nair',
        studentId: 'STU2024008',
        email: 'kavya.nair@campus.edu.in',
        phone: '+91 94470 33445',
        department: 'Mathematics & Computing',
        course: 'M.Sc Computing',
        academicYear: '1st Year',
        address: 'Panampilly Nagar, Kochi, KL',
        profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-03-01',
      },
      {
        fullName: 'Aditya Joshi',
        studentId: 'STU2024009',
        email: 'aditya.joshi@campus.edu.in',
        phone: '+91 98220 99887',
        department: 'Computer Science & Engineering',
        course: 'B.Tech CSE',
        academicYear: '3rd Year',
        address: '14, Prabhat Road, Erandwane, Pune, MH',
        profileImage: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=300&q=80',
        status: 'active' as const,
        registrationDate: '2024-03-05',
      },
      {
        fullName: 'Tanvi Deshmukh',
        studentId: 'STU2024010',
        email: 'tanvi.deshmukh@campus.edu.in',
        phone: '+91 97654 11223',
        department: 'Information Technology',
        course: 'B.Tech IT',
        academicYear: '4th Year',
        address: 'Sector 17, Vashi, Navi Mumbai, MH',
        profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
        status: 'inactive' as const,
        registrationDate: '2024-03-10',
      },
    ];

    const students: IStudent[] = studentsData.map(s => ({
      _id: generateObjectId(),
      ...s,
      createdAt: new Date('2024-02-01').toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    // Generate Transactions:
    // Some currently issued (within due date)
    // At least 2 overdue (due date in past, returnDate null)
    // Some returned with no fine
    // Some returned with paid fines
    const transactions: ITransaction[] = [
      // 1. Overdue transaction 1: Aarav Sharma borrowed CLRS, due 10 days ago!
      {
        _id: generateObjectId(),
        student: students[0]._id, // Aarav
        book: books[2]._id, // CLRS
        issueDate: '2026-10-08',
        dueDate: '2026-10-22',
        returnDate: null,
        status: 'issued',
        overdueDays: 10,
        fineAmount: 50,
        finePaymentStatus: 'unpaid',
        notes: 'Final exam study borrow. 1st overdue warning sent via email.',
        paymentHistory: [],
        createdAt: new Date('2026-10-08').toISOString(),
        updatedAt: new Date().toISOString(),
      },
      // 2. Overdue transaction 2: Rohan Iyer borrowed Deep Learning, due 6 days ago!
      {
        _id: generateObjectId(),
        student: students[2]._id, // Rohan
        book: books[4]._id, // Deep Learning
        issueDate: '2026-10-12',
        dueDate: '2026-10-26',
        returnDate: null,
        status: 'issued',
        overdueDays: 6,
        fineAmount: 30,
        finePaymentStatus: 'unpaid',
        notes: 'Thesis research project.',
        paymentHistory: [],
        createdAt: new Date('2026-10-12').toISOString(),
        updatedAt: new Date().toISOString(),
      },
      // 3. Currently Active Issue (on time): Priya Patel borrowed Clean Code
      {
        _id: generateObjectId(),
        student: students[1]._id, // Priya
        book: books[0]._id, // Clean Code
        issueDate: '2026-10-25',
        dueDate: '2026-11-08',
        returnDate: null,
        status: 'issued',
        overdueDays: 0,
        fineAmount: 0,
        finePaymentStatus: 'none',
        notes: 'Lab assignment reading.',
        paymentHistory: [],
        createdAt: new Date('2026-10-25').toISOString(),
        updatedAt: new Date().toISOString(),
      },
      // 4. Currently Active Issue (on time): Ananya Gupta borrowed Designing Data-Intensive Applications
      {
        _id: generateObjectId(),
        student: students[3]._id, // Ananya
        book: books[3]._id, // DDIA
        issueDate: '2026-10-28',
        dueDate: '2026-11-11',
        returnDate: null,
        status: 'issued',
        overdueDays: 0,
        fineAmount: 0,
        finePaymentStatus: 'none',
        notes: 'Distributed systems capstone.',
        paymentHistory: [],
        createdAt: new Date('2026-10-28').toISOString(),
        updatedAt: new Date().toISOString(),
      },
      // 5. Currently Active Issue (on time): Vikram Malhotra borrowed Modern Operating Systems
      {
        _id: generateObjectId(),
        student: students[4]._id, // Vikram
        book: books[9]._id, // MOS
        issueDate: '2026-10-26',
        dueDate: '2026-11-09',
        returnDate: null,
        status: 'issued',
        overdueDays: 0,
        fineAmount: 0,
        finePaymentStatus: 'none',
        notes: 'Semester preparation.',
        paymentHistory: [],
        createdAt: new Date('2026-10-26').toISOString(),
        updatedAt: new Date().toISOString(),
      },
      // 6. Returned book with 4 days overdue fine PAID: Sneha Reddy borrowed Lean Startup
      {
        _id: generateObjectId(),
        student: students[5]._id, // Sneha
        book: books[15]._id, // Lean Startup
        issueDate: '2026-09-10',
        dueDate: '2026-09-24',
        returnDate: '2026-09-28',
        status: 'returned',
        overdueDays: 4,
        fineAmount: 20,
        finePaymentStatus: 'paid',
        notes: 'Returned in good condition. Fine paid in cash at counter.',
        paymentHistory: [
          {
            amount: 20,
            paidAt: '2026-09-28T14:30:00Z',
            recordedBy: 'Dr. Rajesh Sharma',
            paymentMethod: 'Cash',
          },
        ],
        createdAt: new Date('2026-09-10').toISOString(),
        updatedAt: new Date('2026-09-28').toISOString(),
      },
      // 7. Returned book on time (zero fine): Rahul Verma borrowed Design Patterns
      {
        _id: generateObjectId(),
        student: students[6]._id, // Rahul
        book: books[1]._id, // Design Patterns
        issueDate: '2026-09-15',
        dueDate: '2026-09-29',
        returnDate: '2026-09-27',
        status: 'returned',
        overdueDays: 0,
        fineAmount: 0,
        finePaymentStatus: 'none',
        notes: 'Returned 2 days early.',
        paymentHistory: [],
        createdAt: new Date('2026-09-15').toISOString(),
        updatedAt: new Date('2026-09-27').toISOString(),
      },
      // 8. Returned book with 7 days overdue fine PAID: Aditya Joshi borrowed Clean Code
      {
        _id: generateObjectId(),
        student: students[8]._id, // Aditya
        book: books[0]._id, // Clean Code
        issueDate: '2026-09-01',
        dueDate: '2026-09-15',
        returnDate: '2026-09-22',
        status: 'returned',
        overdueDays: 7,
        fineAmount: 35,
        finePaymentStatus: 'paid',
        notes: 'Paid via UPI QR code.',
        paymentHistory: [
          {
            amount: 35,
            paidAt: '2026-09-22T11:15:00Z',
            recordedBy: 'Dr. Rajesh Sharma',
            paymentMethod: 'UPI',
          },
        ],
        createdAt: new Date('2026-09-01').toISOString(),
        updatedAt: new Date('2026-09-22').toISOString(),
      },
      // 9. Returned book on time: Priya Patel borrowed Cracking the Coding Interview
      {
        _id: generateObjectId(),
        student: students[1]._id,
        book: books[19]._id,
        issueDate: '2026-10-01',
        dueDate: '2026-10-15',
        returnDate: '2026-10-14',
        status: 'returned',
        overdueDays: 0,
        fineAmount: 0,
        finePaymentStatus: 'none',
        notes: 'Placement preparation done.',
        paymentHistory: [],
        createdAt: new Date('2026-10-01').toISOString(),
        updatedAt: new Date('2026-10-14').toISOString(),
      },
    ];

    this.data = {
      admins: [admin],
      books,
      students,
      transactions,
      categories,
      settings: {
        finePerDay: 5,
        borrowingPeriodDays: 14,
        maxBorrowLimit: 3,
        libraryName: 'AbsonTech Central Academic Library',
        contactEmail: 'admin@library.com',
        contactPhone: '+91 98765 00112',
        updatedAt: new Date().toISOString(),
      },
    };

    this.save();
    console.log(`✅ Seeded: 1 Admin, ${books.length} Books, ${students.length} Students, ${transactions.length} Transactions, ${categories.length} Categories.`);
  }

  // Generic and specific database accessors
  public getAdmins(): IAdmin[] {
    return this.data.admins;
  }

  public getBooks(): IBook[] {
    return this.data.books;
  }

  public getStudents(): IStudent[] {
    return this.data.students;
  }

  public getTransactions(): ITransaction[] {
    return this.data.transactions;
  }

  public getCategories(): ICategory[] {
    return this.data.categories;
  }

  public getSettings(): ISettings {
    return this.data.settings;
  }

  public updateSettings(newSettings: Partial<ISettings>): ISettings {
    this.data.settings = {
      ...this.data.settings,
      ...newSettings,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.data.settings;
  }

  // Model-like helper methods
  public findAdminByEmail(email: string): IAdmin | undefined {
    return this.data.admins.find(a => a.email.toLowerCase() === email.toLowerCase());
  }

  public findAdminById(id: string): IAdmin | undefined {
    return this.data.admins.find(a => a._id === id);
  }

  public updateAdmin(id: string, updates: Partial<IAdmin>): IAdmin | null {
    const admin = this.data.admins.find(a => a._id === id);
    if (!admin) return null;
    Object.assign(admin, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return admin;
  }

  // Books CRUD
  public findBookById(id: string): IBook | undefined {
    return this.data.books.find(b => b._id === id);
  }

  public findBookByISBN(isbn: string): IBook | undefined {
    return this.data.books.find(b => b.isbn.trim() === isbn.trim());
  }

  public createBook(bookData: Omit<IBook, '_id' | 'createdAt' | 'updatedAt'>): IBook {
    const newBook: IBook = {
      _id: generateObjectId(),
      ...bookData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.books.unshift(newBook);
    this.save();
    return newBook;
  }

  public updateBook(id: string, updates: Partial<IBook>): IBook | null {
    const book = this.data.books.find(b => b._id === id);
    if (!book) return null;
    Object.assign(book, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return book;
  }

  public deleteBook(id: string): boolean {
    const index = this.data.books.findIndex(b => b._id === id);
    if (index === -1) return false;
    this.data.books.splice(index, 1);
    this.save();
    return true;
  }

  // Students CRUD
  public findStudentById(id: string): IStudent | undefined {
    return this.data.students.find(s => s._id === id);
  }

  public findStudentByStudentId(studentId: string): IStudent | undefined {
    return this.data.students.find(s => s.studentId.trim().toUpperCase() === studentId.trim().toUpperCase());
  }

  public findStudentByEmail(email: string): IStudent | undefined {
    return this.data.students.find(s => s.email.trim().toLowerCase() === email.trim().toLowerCase());
  }

  public createStudent(studentData: Omit<IStudent, '_id' | 'createdAt' | 'updatedAt'>): IStudent {
    const newStudent: IStudent = {
      _id: generateObjectId(),
      ...studentData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.students.unshift(newStudent);
    this.save();
    return newStudent;
  }

  public updateStudent(id: string, updates: Partial<IStudent>): IStudent | null {
    const student = this.data.students.find(s => s._id === id);
    if (!student) return null;
    Object.assign(student, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return student;
  }

  public deleteStudent(id: string): boolean {
    const index = this.data.students.findIndex(s => s._id === id);
    if (index === -1) return false;
    this.data.students.splice(index, 1);
    this.save();
    return true;
  }

  // Transactions CRUD
  public findTransactionById(id: string): ITransaction | undefined {
    return this.data.transactions.find(t => t._id === id);
  }

  public createTransaction(tData: Omit<ITransaction, '_id' | 'createdAt' | 'updatedAt'>): ITransaction {
    const newTx: ITransaction = {
      _id: generateObjectId(),
      ...tData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.transactions.unshift(newTx);
    this.save();
    return newTx;
  }

  public updateTransaction(id: string, updates: Partial<ITransaction>): ITransaction | null {
    const tx = this.data.transactions.find(t => t._id === id);
    if (!tx) return null;
    Object.assign(tx, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return tx;
  }

  public getPopulatedTransactions(): (Omit<ITransaction, 'student' | 'book'> & { student: IStudent; book: IBook })[] {
    return this.data.transactions.map(tx => {
      const student = typeof tx.student === 'string'
        ? (this.findStudentById(tx.student) || {
            _id: tx.student,
            fullName: 'Unknown Student',
            studentId: 'N/A',
            email: '',
            phone: '',
            department: '',
            course: '',
            academicYear: '',
            address: '',
            profileImage: '',
            status: 'inactive' as const,
            registrationDate: '',
            createdAt: '',
            updatedAt: '',
          })
        : tx.student;

      const book = typeof tx.book === 'string'
        ? (this.findBookById(tx.book) || {
            _id: tx.book,
            title: 'Unknown Book',
            author: 'Unknown Author',
            isbn: 'N/A',
            category: 'General',
            publisher: '',
            publicationYear: 2020,
            description: '',
            coverImage: '',
            totalCopies: 1,
            availableCopies: 0,
            createdAt: '',
            updatedAt: '',
          })
        : tx.book;

      return {
        ...tx,
        student,
        book,
      };
    });
  }

  // Categories CRUD
  public findCategoryById(id: string): ICategory | undefined {
    return this.data.categories.find(c => c._id === id);
  }

  public createCategory(name: string, description: string): ICategory {
    const newCat: ICategory = {
      _id: generateObjectId(),
      name,
      description,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.categories.push(newCat);
    this.save();
    return newCat;
  }

  public updateCategory(id: string, updates: Partial<ICategory>): ICategory | null {
    const cat = this.data.categories.find(c => c._id === id);
    if (!cat) return null;
    Object.assign(cat, updates, { updatedAt: new Date().toISOString() });
    this.save();
    return cat;
  }

  public deleteCategory(id: string): boolean {
    const index = this.data.categories.findIndex(c => c._id === id);
    if (index === -1) return false;
    this.data.categories.splice(index, 1);
    this.save();
    return true;
  }

  public exportBackup(): { version: string; exportedAt: string; stats: any; data: IDatabaseSchema } {
    return {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      stats: {
        totalBooks: this.data.books.length,
        totalCopies: this.data.books.reduce((acc, b) => acc + b.totalCopies, 0),
        totalStudents: this.data.students.length,
        totalTransactions: this.data.transactions.length,
        totalCategories: this.data.categories.length,
      },
      data: JSON.parse(JSON.stringify(this.data)),
    };
  }

  public restoreBackup(payload: any): { success: boolean; message: string; stats: any } {
    const targetData: IDatabaseSchema = payload.data && typeof payload.data === 'object' ? payload.data : payload;

    const adminsToKeep = Array.isArray(targetData.admins) && targetData.admins.length > 0
      ? targetData.admins
      : this.data.admins;

    const books = Array.isArray(targetData.books) ? targetData.books : [];
    const students = Array.isArray(targetData.students) ? targetData.students : [];
    const transactions = Array.isArray(targetData.transactions) ? targetData.transactions : [];
    const categories = Array.isArray(targetData.categories) ? targetData.categories : [];
    const settings = targetData.settings || this.data.settings;

    this.data = {
      admins: adminsToKeep,
      books,
      students,
      transactions,
      categories,
      settings,
    };

    this.save();

    return {
      success: true,
      message: `Database successfully restored. Loaded ${books.length} books, ${students.length} students, ${transactions.length} transactions, and ${categories.length} categories.`,
      stats: {
        booksCount: books.length,
        studentsCount: students.length,
        transactionsCount: transactions.length,
        categoriesCount: categories.length,
      },
    };
  }
}

export const db = new DatabaseStore();
