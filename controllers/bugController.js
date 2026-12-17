const model = require('../models/BugTrackerModel');

exports.bootstrap = (req, res) => {
  const db = model.loadData();
  const safeUsers = db.users.map(({ passwordHash, ...rest }) => rest);
  res.json({ users: safeUsers, projects: db.projects, bugs: db.bugs });
};

exports.login = (req, res) => {
  const { username, password } = req.body;
  const db = model.loadData();
  const user = db.users.find(
    u => u.username.toLowerCase() === String(username || '').trim().toLowerCase() &&
         u.passwordHash === model.hashPassword(String(password || ''))
  );
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser });
};

exports.register = (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required' });
  }
  const db = model.loadData();
  const exists = db.users.some(
    u => u.username.toLowerCase() === username.trim().toLowerCase() ||
         u.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (exists) {
    return res.status(409).json({ error: 'Username or email already exists' });
  }
  const newUser = {
    id: Date.now(),
    username: username.trim(),
    passwordHash: model.hashPassword(password),
    email: email.trim(),
    role: 'Customer',
    staffCategory: null
  };
  db.users.push(newUser);
  model.saveData(db);
  const { passwordHash, ...safeUser } = newUser;
  res.status(201).json({ user: safeUser });
};

exports.addStaff = (req, res) => {
  const { username, email, password, staffCategory } = req.body;
  if (!username || !email || !password || !staffCategory) {
    return res.status(400).json({ error: 'All staff fields are required' });
  }
  const db = model.loadData();
  if (db.users.some(u => u.username.toLowerCase() === username.trim().toLowerCase() || u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ error: 'Duplicate staff username or email' });
  }
  const staffUser = {
    id: Date.now(),
    username: username.trim(),
    email: email.trim(),
    passwordHash: model.hashPassword(password),
    role: 'Staff',
    staffCategory: staffCategory.trim()
  };
  db.users.push(staffUser);
  model.saveData(db);
  const { passwordHash, ...safeUser } = staffUser;
  res.status(201).json({ staff: safeUser });
};

exports.addProject = (req, res) => {
  const { name, description } = req.body;
  if (!name || !description) {
    return res.status(400).json({ error: 'Project name and description are required' });
  }
  const db = model.loadData();
  if (db.projects.some(p => p.name.toLowerCase() === name.trim().toLowerCase())) {
    return res.status(409).json({ error: 'Project name already exists' });
  }
  const project = { id: Date.now(), name: name.trim(), description: description.trim() };
  db.projects.push(project);
  model.saveData(db);
  res.status(201).json({ project });
};

exports.createBug = (req, res) => {
  const { projectId, customerId, category, priority, description } = req.body;
  if (!projectId || !customerId || !category || !priority || !description) {
    return res.status(400).json({ error: 'Missing required bug report fields' });
  }
  const db = model.loadData();
  const project = db.projects.find(p => String(p.id) === String(projectId));
  const customer = db.users.find(u => String(u.id) === String(customerId));
  if (!project || !customer) {
    return res.status(400).json({ error: 'Invalid project or customer account' });
  }
  const now = model.nowTimestamp();
  const bug = {
    ticketNo: model.generateTicketNo(),
    projectId: project.id,
    customerId: customer.id,
    assignedTo: null,
    category,
    priority,
    status: 'New',
    description: description.trim(),
    screenshot: req.file ? `/uploads/${req.file.filename}` : null,
    solution: '',
    createdAt: now,
    history: [{ by: customer.username, status: 'New', note: 'Bug report submitted', at: now }],
    comments: []
  };
  db.bugs.unshift(bug);
  model.saveData(db);
  res.status(201).json({ bug });
};

exports.assignBug = (req, res) => {
  const { staffId, actorUsername } = req.body;
  const db = model.loadData();
  const bug = db.bugs.find(b => b.ticketNo === req.params.ticketNo);
  const staff = db.users.find(u => String(u.id) === String(staffId) && u.role === 'Staff');
  if (!bug || !staff) {
    return res.status(400).json({ error: 'Invalid bug ticket or staff member' });
  }
  const now = model.nowTimestamp();
  bug.assignedTo = staff.id;
  bug.status = 'Assigned';
  bug.history.push({ by: actorUsername || 'admin', status: 'Assigned', note: `Assigned to ${staff.username}`, at: now });
  model.saveData(db);
  res.json({ bug });
};

exports.updateBugStatus = (req, res) => {
  const { status, solution, actorUsername, reassignToStaffId } = req.body;
  const db = model.loadData();
  const bug = db.bugs.find(b => b.ticketNo === req.params.ticketNo);
  if (!bug) {
    return res.status(404).json({ error: 'Bug not found' });
  }
  const now = model.nowTimestamp();
  if (reassignToStaffId) {
    const targetStaff = db.users.find(u => String(u.id) === String(reassignToStaffId) && u.role === 'Staff');
    if (!targetStaff) return res.status(400).json({ error: 'Target staff not found' });
    bug.assignedTo = targetStaff.id;
    bug.history.push({ by: actorUsername || 'staff', status: bug.status, note: `Reassigned to ${targetStaff.username}`, at: now });
    model.saveData(db);
    return res.json({ bug });
  }
  if (status === 'Closed' && bug.status !== 'Resolved') {
    return res.status(400).json({ error: 'Only Resolved bugs can be Closed' });
  }
  bug.status = status;
  if (typeof solution === 'string' && solution.trim()) {
    bug.solution = solution.trim();
  }
  bug.history.push({ by: actorUsername || 'system', status, note: solution ? 'Updated with solution' : `Status set to ${status}`, at: now });
  model.saveData(db);
  res.json({ bug });
};

exports.addComment = (req, res) => {
  const { author, role, text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Comment cannot be empty' });
  }
  const db = model.loadData();
  const bug = db.bugs.find(b => b.ticketNo === req.params.ticketNo);
  if (!bug) {
    return res.status(404).json({ error: 'Bug not found' });
  }
  const now = model.nowTimestamp();
  bug.comments.push({ author, role, text: text.trim(), at: now });
  model.saveData(db);
  res.status(201).json({ bug });
};