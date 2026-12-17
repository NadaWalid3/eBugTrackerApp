const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const defaultData = {
  users: [
    { id: 1, name: 'System Admin', email: 'admin@ebug.io', password: '123', role: 'Admin' },
    { id: 2, name: 'Omar Hassan', email: 'omar@ebug.io', password: '123', role: 'Staff', specialty: 'Senior Backend Dev' },
    { id: 3, name: 'Mona Adel', email: 'mona@ebug.io', password: '123', role: 'Staff', specialty: 'QA Automation Lead' },
    { id: 4, name: 'Youssef Samy', email: 'youssef@ebug.io', password: '123', role: 'Staff', specialty: 'Full-Stack Engineer' },
    { id: 5, name: 'Sara Mahmoud', email: 'sara@client.com', password: '123', role: 'Customer', company: 'FinTech Corp' }
  ],
  projects: [
    { id: 1, code: 'CBP', name: 'Core Banking Portal', description: 'Main enterprise web banking platform', status: 'Active' },
    { id: 2, code: 'MWA', name: 'Mobile Wallet App', description: 'iOS & Android instant payment wallet', status: 'Active' },
    { id: 3, code: 'MRD', name: 'Merchant Dashboard', description: 'B2B analytics and settlement portal', status: 'Active' },
    { id: 4, code: 'SSO', name: 'Auth & SSO Service', description: 'OAuth2 & identity management service', status: 'Active' }
  ],
  bugs: [
    {
      id: 'BUG-101',
      title: 'Session timeout drops unsaved draft',
      description: 'When composing a wire transfer for more than 10 minutes, the JWT expires silently without warning.',
      project: 'Core Banking Portal',
      status: 'New',
      priority: 'Critical',
      reporter: 'Sara Mahmoud',
      assignee: 'Unassigned',
      createdAt: '2026-12-14',
      comments: [
        { author: 'Sara Mahmoud', role: 'Customer', text: 'Happened twice today during bulk payroll entry.', time: '2026-12-14 10:30' }
      ]
    },
    {
      id: 'BUG-102',
      title: 'Duplicate webhook on retry',
      description: 'Payment gateway sends duplicate confirmation callbacks if response takes > 3s.',
      project: 'Mobile Wallet App',
      status: 'New',
      priority: 'High',
      reporter: 'Sara Mahmoud',
      assignee: 'Unassigned',
      createdAt: '2026-12-14',
      comments: []
    },
    {
      id: 'BUG-103',
      title: 'Export CSV fails above 5k rows',
      description: 'Memory spike causes 502 Bad Gateway when exporting monthly merchant statements.',
      project: 'Merchant Dashboard',
      status: 'Assigned',
      priority: 'Medium',
      reporter: 'System Admin',
      assignee: 'Omar Hassan',
      createdAt: '2026-12-15',
      comments: [
        { author: 'System Admin', role: 'Admin', text: 'Assigned to Omar for streaming export fix.', time: '2026-12-15 09:15' }
      ]
    },
    {
      id: 'BUG-104',
      title: 'Token refresh race condition',
      description: 'Concurrent API calls trigger multiple refresh requests invalidating the active token.',
      project: 'Auth & SSO Service',
      status: 'In Progress',
      priority: 'Critical',
      reporter: 'Omar Hassan',
      assignee: 'Youssef Samy',
      createdAt: '2026-12-15',
      comments: [
        { author: 'Youssef Samy', role: 'Staff', text: 'Implementing mutex lock on refresh interceptor.', time: '2026-12-15 14:20' }
      ]
    },
    {
      id: 'BUG-105',
      title: 'Push notification delay on Android',
      description: 'OTP push alerts arrive 40 seconds late on Android 14 devices in battery saver mode.',
      project: 'Mobile Wallet App',
      status: 'In Progress',
      priority: 'High',
      reporter: 'Sara Mahmoud',
      assignee: 'Omar Hassan',
      createdAt: '2026-12-15',
      comments: []
    },
    {
      id: 'BUG-106',
      title: 'Incorrect rounding in invoice tax',
      description: '14% VAT calculation rounds half-down instead of half-up on fractional cents.',
      project: 'Merchant Dashboard',
      status: 'Resolved',
      priority: 'Medium',
      reporter: 'Sara Mahmoud',
      assignee: 'Mona Adel',
      createdAt: '2026-12-16',
      comments: [
        { author: 'Mona Adel', role: 'Staff', text: 'Fixed decimal rounding logic and added unit tests.', time: '2026-12-16 11:00' }
      ]
    },
    {
      id: 'BUG-107',
      title: 'Filter chip alignment on tablet',
      description: 'Status filter pills wrap awkwardly on 768px viewport width.',
      project: 'Core Banking Portal',
      status: 'Resolved',
      priority: 'Low',
      reporter: 'Mona Adel',
      assignee: 'Mona Adel',
      createdAt: '2026-12-16',
      comments: []
    },
    {
      id: 'BUG-108',
      title: 'Footer copyright year mismatch',
      description: 'SSO login page footer still displays old year.',
      project: 'Auth & SSO Service',
      status: 'Closed',
      priority: 'Low',
      reporter: 'System Admin',
      assignee: 'Youssef Samy',
      createdAt: '2026-12-16',
      comments: [
        { author: 'System Admin', role: 'Admin', text: 'Verified in production and closed.', time: '2026-12-16 16:45' }
      ]
    }
  ]
};

function readDB() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf8');
    return defaultData;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// Login API
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === String(email || '').toLowerCase() && u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

// Full State & Analytics API
app.get('/api/state', (req, res) => {
  const db = readDB();
  const bugs = db.bugs || [];
  const total = bugs.length;
  const pct = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));

  const lifecycleStates = [
    { status: 'New', color: '#2563eb' },
    { status: 'Assigned', color: '#7c3aed' },
    { status: 'In Progress', color: '#d97706' },
    { status: 'Resolved', color: '#059669' },
    { status: 'Closed', color: '#4b5563' }
  ];

  const priorityLevels = [
    { priority: 'Critical', subtitle: 'System unusable / Data risk', color: '#dc2626' },
    { priority: 'High', subtitle: 'Major function broken', color: '#ea580c' },
    { priority: 'Medium', subtitle: 'Workaround available', color: '#d97706' },
    { priority: 'Low', subtitle: 'Minor / Cosmetic issue', color: '#4b5563' }
  ];

  res.json({
    kpis: {
      totalBugs: total,
      activeProjects: db.projects.length,
      pendingTriage: bugs.filter((b) => b.status === 'New').length,
      activeInvestigation: bugs.filter((b) => b.status === 'Assigned' || b.status === 'In Progress').length,
      resolvedAndClosed: bugs.filter((b) => b.status === 'Resolved' || b.status === 'Closed').length,
      awaitingClosure: bugs.filter((b) => b.status === 'Resolved').length
    },
    lifecycleBreakdown: lifecycleStates.map((s) => {
      const count = bugs.filter((b) => b.status === s.status).length;
      return { ...s, count, percent: pct(count) };
    }),
    priorityBreakdown: priorityLevels.map((p) => {
      const count = bugs.filter((b) => b.priority === p.priority).length;
      return { ...p, count, percent: pct(count) };
    }),
    bugs,
    staff: db.users.filter((u) => u.role === 'Staff').map(({ password, ...s }) => s),
    projects: db.projects
  });
});

// Create Bug
app.post('/api/bugs', (req, res) => {
  const { title, description, project, priority, reporter } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Bug title is required' });
  }
  const db = readDB();
  const nextId = 101 + db.bugs.length;
  const newBug = {
    id: `BUG-${nextId}`,
    title: title.trim(),
    description: (description || 'No additional description provided.').trim(),
    project: project || db.projects[0]?.name || 'Core Banking Portal',
    status: 'New',
    priority: priority || 'Medium',
    reporter: reporter || 'Sara Mahmoud',
    assignee: 'Unassigned',
    createdAt: new Date().toISOString().slice(0, 10),
    comments: []
  };
  db.bugs.unshift(newBug);
  writeDB(db);
  res.status(201).json(newBug);
});

// Update Bug
app.patch('/api/bugs/:id', (req, res) => {
  const db = readDB();
  const bug = db.bugs.find((b) => b.id === req.params.id);
  if (!bug) return res.status(404).json({ error: 'Bug not found' });

  const { status, priority, assignee } = req.body;
  if (status) bug.status = status;
  if (priority) bug.priority = priority;
  if (assignee !== undefined) {
    bug.assignee = assignee;
    if (assignee !== 'Unassigned' && bug.status === 'New') {
      bug.status = 'Assigned';
    }
  }
  writeDB(db);
  res.json(bug);
});

// Add Comment to Bug
app.post('/api/bugs/:id/comments', (req, res) => {
  const db = readDB();
  const bug = db.bugs.find((b) => b.id === req.params.id);
  if (!bug) return res.status(404).json({ error: 'Bug not found' });

  const { author, role, text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Comment text required' });

  bug.comments.push({
    author: author || 'User',
    role: role || 'Staff',
    text: text.trim(),
    time: new Date().toISOString().replace('T', ' ').slice(0, 16)
  });
  writeDB(db);
  res.status(201).json(bug);
});

// Add Staff Member
app.post('/api/staff', (req, res) => {
  const { name, email, specialty } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });
  const db = readDB();
  const newMember = {
    id: Date.now(),
    name: name.trim(),
    email: email.trim(),
    password: '123',
    role: 'Staff',
    specialty: specialty || 'Software Engineer'
  };
  db.users.push(newMember);
  writeDB(db);
  res.status(201).json(newMember);
});

// Add Project
app.post('/api/projects', (req, res) => {
  const { code, name, description } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'Code and name are required' });
  const db = readDB();
  const newProj = {
    id: Date.now(),
    code: code.trim().toUpperCase(),
    name: name.trim(),
    description: (description || 'Active software module').trim(),
    status: 'Active'
  };
  db.projects.push(newProj);
  writeDB(db);
  res.status(201).json(newProj);
});

// Express v5 safe fallback (no '*' wildcard)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`eBug Tracker running at http://localhost:${PORT}`);
});