// ---- Utilities ----
function getUsers() {
  return JSON.parse(localStorage.getItem('tt_users') || '[]');
}

function saveUsers(u) {
  localStorage.setItem('tt_users', JSON.stringify(u));
}

// Validators
const validators = {
  name: (v) => /^[A-Za-z ]{3,}$/.test(v),
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  password: (v) => /^(?=.*[A-Za-z])(?=.*\d).{6,}$/.test(v)
};

// Set message helper
function setMsg(text, type = 'error') {
  const el = document.getElementById('msg');
  if (!el) return alert(text);
  el.className = 'small ' + (type === 'error' ? 'error' : 'success');
  el.textContent = text;
}


// ---- Registration handler ----
const btn = document.getElementById('registerBtn');
if (btn) {
  btn.addEventListener('click', () => {
    const name = (document.getElementById('name')?.value || '').trim();
    const email = (document.getElementById('email')?.value || '').trim().toLowerCase();
    const pass = document.getElementById('password')?.value || '';
    const pass2 = document.getElementById('password2')?.value || '';

    setMsg('', 'success');

    // Required fields
    if (!name) return setMsg('Name is required.');
    if (!email) return setMsg('Email is required.');
    if (!pass) return setMsg('Password is required.');

    // Field validation
    if (!validators.name(name))
      return setMsg('Invalid name. Use letters and spaces (min 3 chars).');

    if (!validators.email(email))
      return setMsg('Invalid email format.');

    if (!validators.password(pass))
      return setMsg('Password must be at least 6 characters and include letters + numbers.');

    if (pass !== pass2)
      return setMsg('Passwords do not match.');

    // Duplicate user
    const users = getUsers();
    if (users.some(u => u.email === email))
      return setMsg('Email already registered.');

    // Save user
    users.push({ id: Date.now(), name, email, password: pass });
    saveUsers(users);

    localStorage.setItem('tt_currentUser', email);
    setMsg('Registered. Redirecting...', 'success');

    setTimeout(() => location.href = 'index.html', 500);
  });

  // Submit with Enter
  document.getElementById('password2').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btn.click();
  });
}
