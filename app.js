// app.js - validated, defensive, per-user saved-texts & results (localStorage)
// Drop into the same folder as index.html. It expects the DOM structure you supplied
// earlier (elements with matching IDs). This file adds validation where required.

// -------------------- Utilities for local JSON-like storage --------------------
function getCurrentUserEmail() { return localStorage.getItem('tt_currentUser'); }

function requireAuth() {
  const email = getCurrentUserEmail();
  if (!email) {
    // try to redirect gracefully
    try { location.href = 'login.html'; } catch (e) {}
    throw new Error('Not authenticated');
  }
  return email;
}

function getJSON(key) {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); }
  catch(e) { return []; }
}
function setJSON(key, data) { localStorage.setItem(key, JSON.stringify(data)); }

// Per-user keys
function savedTextsKey(email){ return `saved_texts_${email}`; }
function resultsKey(email){ return `results_${email}`; }

// -------------------- CRUD for saved texts (with validation) --------------------
function readSavedTexts(){ const e = requireAuth(); return getJSON(savedTextsKey(e)); }

function validateSavedTextPayload(name, text) {
  if (!name || typeof name !== 'string' || name.trim().length < 3) {
    return { ok: false, msg: 'Saved text name must be at least 3 characters.' };
  }
  if (!text || typeof text !== 'string' || text.trim().length < 20) {
    return { ok: false, msg: 'Saved text content must be at least 20 characters.' };
  }
  // optional: reject content with only whitespace or dangerous tags (basic)
  if (/^\s*$/.test(text)) return { ok:false, msg:'Text cannot be empty or whitespace.' };
  return { ok: true };
}

function createSavedText(name, text){
  const e = requireAuth();
  const v = validateSavedTextPayload(name, text);
  if (!v.ok) throw new Error(v.msg);

  const list = getJSON(savedTextsKey(e));
  const newItem = { id: Date.now(), name: name.trim(), text: text.trim(), createdAt: new Date().toISOString() };
  list.unshift(newItem); // newest first
  setJSON(savedTextsKey(e), list);
  return newItem;
}

function updateSavedText(id, name, text){
  const e = requireAuth();
  const v = validateSavedTextPayload(name, text);
  if (!v.ok) throw new Error(v.msg);

  const list = getJSON(savedTextsKey(e));
  let found = false;
  const updated = list.map(it => {
    if (it.id === id) { found = true; return { ...it, name: name.trim(), text: text.trim(), updatedAt: new Date().toISOString() }; }
    return it;
  });
  if (!found) throw new Error('Saved text not found.');
  setJSON(savedTextsKey(e), updated);
  return updated;
}

function deleteSavedText(id){
  const e = requireAuth();
  const list = getJSON(savedTextsKey(e));
  const filtered = list.filter(it => it.id !== id);
  setJSON(savedTextsKey(e), filtered);
  return filtered;
}

// -------------------- CRUD for results (with validation) --------------------
function validateResultPayload(obj) {
  if (!obj || typeof obj !== 'object') return { ok:false, msg:'Invalid result object.' };
  const wpm = Number(String(obj.wpm || '').replace(/[^\d.-]/g, '')) || 0;
  const time = Number(obj.time) || 0;
  const accuracy = Number(String(obj.accuracy || '').replace(/[^\d.-]/g, '')) || 0;
  if (time <= 0) return { ok:false, msg:'Invalid time value.' };
  if (wpm < 0) return { ok:false, msg:'Invalid WPM value.' };
  if (accuracy < 0 || accuracy > 100) return { ok:false, msg:'Accuracy must be 0-100.' };
  return { ok:true, payload: { wpm: Math.round(wpm), time: Math.round(time), accuracy: Math.round(accuracy), mode: String(obj.mode || 'unknown') } };
}

function saveResult(resultObj){
  const e = requireAuth();
  const v = validateResultPayload(resultObj);
  if (!v.ok) throw new Error(v.msg);
  const list = getJSON(resultsKey(e));
  const item = Object.assign({ id: Date.now(), savedAt: new Date().toISOString() }, v.payload);
  list.unshift(item);
  setJSON(resultsKey(e), list);
  return item;
}
function readResults(){ const e = requireAuth(); return getJSON(resultsKey(e)); }

// -------------------- Auth UI & defensive DOM hooks --------------------
(function authUI(){
  try {
    const currentEmail = getCurrentUserEmail();
    if (!currentEmail) return; // no user on some pages (login/register)
    const users = JSON.parse(localStorage.getItem('tt_users')||'[]');
    const me = users.find(u=>u.email===currentEmail);
    const nameEl = document.getElementById('usernameDisplay');
    if (nameEl) nameEl.textContent = me ? me.name : currentEmail;

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('tt_currentUser');
      location.href = 'login.html';
    });
  } catch (err) {
    // ignore on pages that don't have the DOM nodes
  }
})();

// -------------------- Typing test adapted from your script (defensive) --------------------
const COMMON_WORDS = [
  'the','be','to','of','and','a','in','that','have','I','it','for','not','on','with','he','as','you','do','at','this','but','his','by','from','they','we','say','her','she','or','an','will','my','one','all','would','there','their','what','so','up',

  'out','if','about','who','get','which','go','me','when','make','can','like','time','no','just','him','know','take','people','into','year','your','good','some','could','them','see','other','than','then','now','look','only',

  'come','its','over','think','also','back','after','use','two','how','our','work','first','well','way','even','new','want','because','any','these','give','day','most','us',

  // added batch 2
  'man','woman','child','life','world','school','state','family','student','group','country','problem','hand','part','place','case','week','system','program','question','work','night','point','home','water','room',

  // added batch 3
  'mother','area','money','story','issue','side','kind','head','house','service','friend','father','power','hour','game','line','end','member','law','car','city','community','name','president',

  // added batch 4
  'team','minute','idea','kid','body','information','back','parent','face','others','level','office','door','health','person','art','war','history','party','result','change','morning','reason','research',

  // added batch 5
  'girl','guy','moment','air','teacher','force','education','foot','boy','age','policy','everything','process','music','market','sense','nation','plan','college','interest','death','experience','effect',

  // added batch 6
  'use','class','control','care','field','road','role','effort','light','voice','police','mind','price','report','decision','son','view','relationship','town','value','building','action','model','season',

  // added batch 7
  'society','tax','director','position','player','record','paper','space','ground','form','event','official','matter','center','couple','site','project','activity','star','table','need','court','oil',

  // added batch 8
  'church','company','story','industry','security','step','baby','computer','type','attention','film','tree','source','hair','look','window','difference','food','culture','chance','brother','energy',

  // added batch 9
  'period','course','summer','plant','opportunity','term','letter','condition','choice','rule','daughter','administration','south','floor','campaign','material','population','economy','conference','unit','series',

  // added batch 10
  'top','project','test','amount','right','region','training','knowledge','growth','language','design','item','pressure','environment','resource','meeting','goal','hospital','movement','science','nature',

  // added batch 11 (50 words)
  'industry','animal','simple','street','hard','listen','language','river','mountain',
  'coast','machine','future','statement','wrong','correct','moment','chapter','fresh',
  'attention','style','task','notice','silent','mission','danger',
  'strong','clear','noise','planet','surface','pattern','memory','bottle',
  'respect','courage','purpose','ability','leader','chance','victory','weather',
  'behavior','result','meaning'
];

const WPM_STANDARD_WORD_LENGTH = 5;

const getEl = id => document.getElementById(id);
const elements = {
  typingArea: getEl('typing-area'),
  wordsContainer: getEl('words-container'),
  wordWrapper: getEl('word-wrapper'),
  typingInput: getEl('typing-input'),
  timerEl: getEl('timer'),
  wpmEl: getEl('wpm'),
  resultsEl: getEl('results'),
  restartBtn: getEl('restart-btn'),
  cursor: getEl('cursor'),
  timeSettings: getEl('time-settings'),
  modeSettings: getEl('mode-settings'),
  themeSelector: getEl('theme-selector'),
  customTextContainer: getEl('custom-text-container'),
  customTextInput: getEl('custom-text-input'),
  resultWpm: getEl('result-wpm'),
  resultInfo: getEl('result-info'),
  resultAccuracy: getEl('result-accuracy'),
  resultRawWpm: getEl('result-raw-wpm'),
  resultChars: getEl('result-chars'),
  saveTextBtn: getEl('saveTextBtn'),
  loadSavedBtn: getEl('loadSavedBtn'),
  savedList: getEl('saved-list'),
  savedTextItems: getEl('savedTextItems'),
  goSavedBtn: getEl('goSaved'),
  closeSaved: getEl('closeSaved'),
  saveResultBtn: getEl('saveResultBtn')
};

// ensure required elements present before binding logic
function domExists(...els) {
  return els.every(id => elements[id] !== null && elements[id] !== undefined);
}

let state = {
  timeLimit: 60,
  timeLeft: 60,
  testMode: 'words',
  charIndex: 0,
  correctChars: 0,
  incorrectChars: 0,
  isTestActive: false,
  timerInterval: null,
  currentText: '',
  currentLine: 0,
};

function init() {
  try { loadTheme(); } catch(e) {}
  setupEventListeners();
  startGame();
}

function setupEventListeners(){
  if (elements.typingInput) {
    // document.addEventListener('keydown', ()=> elements.typingInput.focus());
    document.addEventListener('keydown', (ev) => {
  try {
    // If user is typing into an editable element, don't steal focus.
    const active = document.activeElement;
    if (active) {
      const tag = active.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || active.isContentEditable) return;
    }
    // Defensive: only focus if typingInput exists
    if (elements.typingInput) elements.typingInput.focus();
  } catch (err) {
    // swallow — don't break app due to focus issues
  }
});

    elements.typingInput.addEventListener('input', handleTyping);
    elements.typingInput.addEventListener('keydown', handleBackspace);
    elements.typingInput.addEventListener('focus', ()=> elements.wordsContainer?.classList?.remove('unfocused'));
    elements.typingInput.addEventListener('blur', ()=> elements.wordsContainer?.classList?.add('unfocused'));
    // allow Enter to restart at end
    elements.typingInput.addEventListener('keydown', (e)=> {
      if (e.key === 'Enter' && state.timeLeft === 0) {
        startGame();
      }
    });
  }

  if (elements.wordsContainer) elements.wordsContainer.addEventListener('click', ()=> elements.typingInput?.focus());
  if (elements.restartBtn) elements.restartBtn.addEventListener('click', startGame);

  if (elements.timeSettings) {
    elements.timeSettings.addEventListener('click', (e)=>{
      if(e.target && e.target.tagName === 'BUTTON') {
        const prev = document.querySelector('#time-settings .active');
        if (prev) prev.classList.remove('active');
        e.target.classList.add('active');
        const t = parseInt(e.target.dataset.time,10);
        if (!isNaN(t) && t > 0) state.timeLimit = t;
        startGame();
      }
    });
  }

  if (elements.modeSettings) {
    elements.modeSettings.addEventListener('click', (e)=>{
      if(e.target && e.target.tagName === 'BUTTON'){
        const prev = document.querySelector('#mode-settings .active');
        if (prev) prev.classList.remove('active');
        e.target.classList.add('active');
        state.testMode = e.target.dataset.mode || 'words';
        if (elements.customTextContainer) elements.customTextContainer.style.display = state.testMode === 'custom' ? 'block' : 'none';
        startGame();
      }
    });
  }

  if (elements.themeSelector) elements.themeSelector.addEventListener('change', (e)=> setTheme(e.target.value));

  if (elements.saveTextBtn) elements.saveTextBtn.addEventListener('click', ()=>{
    try {
      const name = prompt('Name this text (short title):') || '';
      const text = (elements.customTextInput?.value || '').trim();
      if (!text) return alert('No text to save.');
      // validate before saving
      const v = validateSavedTextPayload(name || 'Text ' + Date.now(), text);
      if (!v.ok) return alert(v.msg);
      createSavedText(name || ('Text ' + Date.now()), text);
      alert('Saved');
    } catch (err) {
      alert('Unable to save text: ' + (err.message || err));
    }
  });

  if (elements.loadSavedBtn) elements.loadSavedBtn.addEventListener('click', openSavedList);
  if (elements.goSavedBtn) elements.goSavedBtn.addEventListener('click', openSavedList);
  if (elements.closeSaved) elements.closeSaved.addEventListener('click', ()=> { if(elements.savedList) elements.savedList.style.display='none'; });

  if (elements.saveResultBtn) elements.saveResultBtn.addEventListener('click', ()=>{
    try {
      const email = getCurrentUserEmail();
      if(!email) return alert('You must be logged in to save results.');
      // prepare result object from DOM, but validate numbers
      const wpmText = (elements.resultWpm?.textContent || '').replace('WPM','').trim();
      const wpm = Number(wpmText) || 0;
      const time = Number(state.timeLimit) || 0;
      const accuracyRaw = (elements.resultAccuracy?.textContent || '').replace('%','').trim();
      const accuracy = Number(accuracyRaw) || 0;
      const mode = state.testMode || 'words';
      const v = validateResultPayload({ wpm, time, accuracy, mode });
      if (!v.ok) return alert(v.msg);
      saveResult({ wpm, time, accuracy, mode });
      alert('Result saved.');
    } catch (err) {
      alert('Unable to save result: ' + (err.message || err));
    }
  });
}

function startGame(){
  clearInterval(state.timerInterval);
  Object.assign(state, {
    timeLeft: state.timeLimit,
    charIndex: 0, correctChars: 0, incorrectChars: 0,
    isTestActive: false,
    currentLine: 0
  });
  if (elements.timerEl) elements.timerEl.textContent = state.timeLeft;
  if (elements.wpmEl) elements.wpmEl.textContent = 'WPM: 0';
  if (elements.resultsEl) elements.resultsEl.style.display='none';
  if (elements.typingArea) elements.typingArea.style.display='block';
  if (elements.typingInput) elements.typingInput.value='';
  if (elements.wordWrapper) elements.wordWrapper.style.transform='translateY(0px)';
  generateText();
  renderText();
  updateCursorPosition();
  elements.typingInput?.focus();
}

function shuffleArray(array){ for(let i=array.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [array[i],array[j]]=[array[j],array[i]];} return array; }

function generateText(){
  if (state.testMode === 'custom') {
    const custom = (elements.customTextInput?.value || '').trim().replace(/\s+/g,' ');
    if (!custom) {
      // No custom text provided — don't set a fallback test string.
      // state.currentText = '';
      // return false; // indicate "not ready"
    }
    state.currentText = custom;
    return true;
  } else {
    state.currentText = shuffleArray([...COMMON_WORDS]).slice(0,200).join(' ');
    return true;
  }
}


function renderText(){
  if (!elements.wordWrapper) return;
  elements.wordWrapper.innerHTML = '';
  state.currentText.split('').forEach(char => {
    const charSpan = document.createElement('span');
    charSpan.innerText = char;
    elements.wordWrapper.appendChild(charSpan);
  });
}

function handleTyping(e){
  if(state.timeLeft===0) return;
  if(!state.isTestActive) startTimer();
  const typedValue = elements.typingInput?.value || '';
  const charSpans = elements.wordWrapper?.querySelectorAll('span') || [];
  const typedChar = typedValue.slice(-1);

  if(state.charIndex < charSpans.length){
    const expectedChar = charSpans[state.charIndex].innerText;
    if(typedChar === expectedChar){
      charSpans[state.charIndex].classList.add('correct');
      state.correctChars++;
    } else {
      charSpans[state.charIndex].classList.add('incorrect');
      state.incorrectChars++;
    }
    state.charIndex++;
  }

  updateCursorPosition();
  updateWPM();
  if(state.charIndex === charSpans.length) endGame();
}

function handleBackspace(e){
  if(e.key !== 'Backspace' || state.charIndex === 0) return;
  e.preventDefault();
  state.charIndex--;
  if (elements.typingInput) elements.typingInput.value = elements.typingInput.value.slice(0,-1);
  const span = elements.wordWrapper?.querySelectorAll('span')[state.charIndex];
  if(span){
    if(span.classList.contains('correct')) state.correctChars--;
    else if(span.classList.contains('incorrect')) state.incorrectChars--;
    span.classList.remove('correct','incorrect');
  }
  updateCursorPosition();
}

function startTimer(){
  state.isTestActive = true;
  state.timerInterval = setInterval(()=>{
    state.timeLeft--;
    if (elements.timerEl) elements.timerEl.textContent = state.timeLeft;
    updateWPM();
    if(state.timeLeft===0) endGame();
  }, 1000);
}

function updateWPM(){
  if(!state.isTestActive) return;
  const timeElapsed = (state.timeLimit - state.timeLeft)/60;
  if(timeElapsed>0){
    const netWPM = Math.round((state.correctChars / WPM_STANDARD_WORD_LENGTH) / timeElapsed);
    if (elements.wpmEl) elements.wpmEl.textContent = `WPM: ${netWPM}`;
  }
}

function updateCursorPosition(){
  const charSpans = elements.wordWrapper?.querySelectorAll('span') || [];
  if(state.charIndex >= charSpans.length) return;
  const span = charSpans[state.charIndex];
  if (!span || !elements.cursor || !elements.wordsContainer) return;
  elements.cursor.style.top = `${span.offsetTop}px`;
  elements.cursor.style.left = `${span.offsetLeft}px`;

  const computed = getComputedStyle(elements.wordsContainer);
  const fontSize = parseFloat(computed.fontSize || '16');
  const lineHeight = fontSize * 1.75;
  const currentLine = Math.floor(span.offsetTop / lineHeight);
  if(currentLine > state.currentLine && currentLine > 1){
    state.currentLine = currentLine;
    const scrollAmount = -(currentLine - 1) * lineHeight * 1.25;
    elements.wordWrapper.style.transform = `translateY(${scrollAmount}px)`;
  }
}

function endGame(){
  clearInterval(state.timerInterval);
  state.isTestActive = false;
  elements.typingInput?.blur();
  if (elements.typingArea) elements.typingArea.style.display='none';

  const timeTakenMin = (state.timeLimit - (state.timeLeft || 0)) / 60;
  const totalCharsTyped = state.correctChars + state.incorrectChars;
  const netWPM = timeTakenMin > 0 ? Math.round((state.correctChars / WPM_STANDARD_WORD_LENGTH) / timeTakenMin) : 0;
  const rawWPM = timeTakenMin > 0 ? Math.round((totalCharsTyped / WPM_STANDARD_WORD_LENGTH) / timeTakenMin) : 0;
  const accuracy = totalCharsTyped > 0 ? Math.round((state.correctChars / totalCharsTyped) * 100) : 0;

  if (elements.resultWpm) elements.resultWpm.innerHTML = `${netWPM}<span class="label">WPM</span>`;
  if (elements.resultInfo) elements.resultInfo.textContent = `${state.timeLimit}s | ${state.testMode}`;
  if (elements.resultAccuracy) elements.resultAccuracy.textContent = `${accuracy}%`;
  if (elements.resultRawWpm) elements.resultRawWpm.textContent = rawWPM;
  if (elements.resultChars) elements.resultChars.innerHTML = `Characters<span class="val">
                    <span class="correct">${state.correctChars}</span> / <span class="incorrect">${state.incorrectChars}</span>
                </span>`;
  if (elements.resultsEl) elements.resultsEl.style.display='flex';
}

// -------------------- Theme persist --------------------
function setTheme(themeName){ try { document.body.dataset.theme = themeName; localStorage.setItem('typingTestTheme', themeName); } catch(e) {} }
function loadTheme(){ const savedTheme = localStorage.getItem('typingTestTheme') || 'dracula'; if (elements.themeSelector) elements.themeSelector.value = savedTheme; setTheme(savedTheme); }

// -------------------- Saved texts UI (with validation & safe handling) --------------------
function openSavedList(){
  try {
    const email = getCurrentUserEmail();
    if(!email) { alert('Login first'); return; }
    if (!elements.savedTextItems) return alert('Saved list area not found in DOM.');
    elements.savedTextItems.innerHTML = '';
    const list = readSavedTexts();
    if(list.length===0) elements.savedTextItems.innerHTML = '<div>No saved texts</div>';
    list.forEach(item => {
      const div = document.createElement('div');
      div.className = 'saved-item';
      div.style.display = 'flex';
      div.style.justifyContent = 'space-between'; 
      div.style.padding = '6px';
      div.style.border = '1px solid #ddd';
      div.style.margin = '6px 0';
      div.style.borderRadius = '6px';
      div.innerHTML = `<div style="flex:1;margin-right:8px"><strong>${escapeHtml(item.name)}</strong><div style="font-size:12px;color:White;max-width:520px;overflow:hidden">${escapeHtml(truncate(item.text,250))}</div></div>
        <div style="margin-left:8px;display:flex;flex-direction:column;gap:6px">
          <button data-id="${item.id}" data-act="load">Load</button>
          <button data-id="${item.id}" data-act="edit">Edit</button>
          <button data-id="${item.id}" data-act="del">Delete</button>
        </div>`;
      elements.savedTextItems.appendChild(div);
    });

    if (elements.savedList) elements.savedList.style.display='block';

    // delegated handlers are simpler: attach one listener to container
    elements.savedTextItems.querySelectorAll('button').forEach(btn=>{
      btn.addEventListener('click', (ev)=>{
        const id = Number(btn.dataset.id);
        const act = btn.dataset.act;
        if(act==='load'){
          const item = readSavedTexts().find(x=>x.id===id);
          if(item){
            if (elements.customTextInput) elements.customTextInput.value = item.text;
            // switch mode to custom (if UI present)
            const customBtn = document.querySelector('#mode-settings button[data-mode="custom"]');
            if (customBtn) customBtn.click();
            if (elements.savedList) elements.savedList.style.display='none';
            startGame();
          }
        } else if(act==='edit'){
          const item = readSavedTexts().find(x=>x.id===id);
          if(!item) return alert('Item not found');
          const newName = prompt('New name', item.name);
          const newText = prompt('Replace text', item.text);
          if (newText != null) {
            try { updateSavedText(id, newName || item.name, newText); openSavedList(); }
            catch(err){ alert('Unable to update: ' + (err.message || err)); }
          }
        } else if(act==='del'){
          if(confirm('Delete this saved text?')){ deleteSavedText(id); openSavedList(); }
        }
      });
    });
  } catch (err) {
    alert('Could not open saved list: ' + (err.message || err));
  }
}

// small helpers
function escapeHtml(str) {
  return String(str).replace(/[&<>"'`=\/]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;'}[s]));
}
function truncate(str, n) { return str.length > n ? str.slice(0,n) + '…' : str; }

// -------------------- Initialize --------------------
try { init(); } catch(e) { /* silent: page might be login/register which don't need app.js behavior */ }
