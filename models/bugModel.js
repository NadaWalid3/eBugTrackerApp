const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = path.join(__dirname, '..', 'data.json');
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

class BugTrackerModel {
  constructor() {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
  }

  hashPassword(password) {
    return crypto.createHash('sha256').update(String(password)).digest('hex');
  }

  nowTimestamp() {
    return new Date().toISOString().slice(0, 16).replace('T', ' ');
  }

  generateTicketNo() {
    return `BUG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  getInitialData() {
    return {
      users: [
        { id: 1, username: 'admin', passwordHash: this.hashPassword('admin123'), email: 'admin@ebugtracker.io', role: 'Admin', staffCategory: null },
        { id: 2, username: 'omar_dev', passwordHash: this.hashPassword('staff123'), email: 'omar.dev@ebugtracker.io', role: 'Staff', staffCategory: 'Backend Engineer' },
        { id: 3, username: 'salma_qa', passwordHash: this.hashPassword('staff123'), email: 'salma.qa@ebugtracker.io', role: 'Staff', staffCategory: 'QA & Frontend Specialist' },
        { id: 4, username: 'youssef_client', passwordHash: this.hashPassword('cust123'), email: 'youssef@clientcorp.com', role: 'Customer', staffCategory: null }
      ],
      projects: [
        { id: 1, name: 'FinPay Mobile Gateway', description: 'Payment processing and wallet settlement service' },
        { id: 2, name: 'MediCare Hospital ERP', description: 'Patient records, appointments, and pharmacy module' },
        { id: 3, name: 'EduSphere LMS Portal', description: 'Online courses, quizzes, and grading dashboard' }
      ],
      bugs: [
        {
          ticketNo: 'BUG-2026-1001',
          projectId: 1,
          customerId: 4,
          assignedTo: 2,
          category: 'API & Integration',
          priority: 'Critical',
          status: 'In Progress',
          description: 'Checkout webhook times out on high-volume card authorizations.',
          screenshot: null,
          solution: '',
          createdAt: '2026-12-10 10:15',
          history: [
            { by: 'System', status: 'New', note: 'Ticket submitted by customer', at: '2026-12-10 10:15' },
            { by: 'admin', status: 'Assigned', note: 'Assigned to omar_dev', at: '2026-12-10 11:00' },
            { by: 'omar_dev', status: 'In Progress', note: 'Investigating gateway timeout threshold', at: '2026-12-10 13:20' }
          ],
          comments: [
            { author: 'youssef_client', role: 'Customer', text: 'Happens mostly during peak evening traffic.', at: '2026-12-10 11:15' },
            { author: 'omar_dev', role: 'Staff', text: 'Reproduced in staging; tuning retry backoff now.', at: '2026-12-10 13:25' }
          ]
        }
      ]
    };
  }

  loadData() {
    if (!fs.existsSync(DATA_FILE)) {
      const initial = this.getInitialData();
      this.saveData(initial);
      return initial;
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }

  saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  }
}

module.exports = new BugTrackerModel();