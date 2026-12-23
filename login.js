// =========================
//  USERS STORAGE HELPERS
// =========================
function getUsers() {
  return JSON.parse(localStorage.getItem('tt_users') || '[]');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function setMsg(text) {
  const el = document.getElementById('msg');
  if (!el) return alert(text);
  el.textContent = text;
}

// =========================
//  LOGIN LOGIC
// =========================
document.getElementById('loginBtn').addEventListener('click', () => {
  const email = (document.getElementById('email')?.value || '').trim().toLowerCase();
  const pass = document.getElementById('password')?.value || '';

  setMsg('');

  if (!email || !pass) {
    setMsg('Fill both fields.');
    return;
  }

  if (!isValidEmail(email)) {
    setMsg('Enter a valid email.');
    return;
  }

  // =====================
  //   ADMIN LOGIN
  // =====================
  if (email === 'admin@typing.com' && pass === 'admin123') {
    localStorage.setItem('tt_currentAdmin', '1');
    location.href = 'admin.html';
    return;
  }

  // =====================
  //   USER LOGIN
  // =====================
  const users = getUsers();
  const user = users.find(u => u.email === email && u.password === pass);

  if (!user) {
    setMsg('Invalid email or password.');
    return;
  }

  localStorage.setItem('tt_currentUser', user.email);
  location.href = 'index.html';
});

// If already logged in
if (localStorage.getItem('tt_currentUser')) {
  location.href = 'index.html';
}
if (localStorage.getItem('tt_currentAdmin')) {
  location.href = 'admin.html';
}

// Enter key as Submit
document.getElementById('password').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    document.getElementById('loginBtn').click();
  }
});
