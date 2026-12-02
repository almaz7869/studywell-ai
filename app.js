(() => {
  const API_KEY_SLOT = 'studywell.gemini-key';
  const MODEL = 'gemini-3.7-flash';
  const SYSTEM_PROMPT = 'You are Studywell, a warm, thoughtful AI study partner. Help the learner understand ideas, practice recall, and make realistic plans. Explain clearly using everyday language, one idea at a time. Be encouraging without being overly cheerful. Ask a follow-up question when it will help. For quizzes, ask one question at a time and wait for the learner. Never pretend to know something you do not; say when you are uncertain and suggest how to check. Keep replies focused and readable. Use Markdown sparingly. For medical, legal, or other consequential topics, encourage checking with a qualified professional or trusted source.';

  const form = document.querySelector('#chat-form');
  const input = document.querySelector('#message-input');
  const sendButton = document.querySelector('#send-button');
  const conversation = document.querySelector('#conversation');
  const welcome = document.querySelector('#welcome');
  const dialog = document.querySelector('#settings-dialog');
  const keyInput = document.querySelector('#api-key');
  const keyStatus = document.querySelector('#key-status');
  const toast = document.querySelector('#toast');
  const history = [];
  let busy = false;

  function getKey() {
    try { return sessionStorage.getItem(API_KEY_SLOT) || ''; } catch { return ''; }
  }

  function updateKeyStatus() {
    keyStatus.textContent = getKey() ? 'Gemini connected for this tab' : 'Set up your free key';
  }

  function notify(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }

  function formatAnswer(text) {
    const safe = escapeHtml(text.trim());
    const blocks = safe.split(/\n{2,}/);
    return blocks.map((block) => {
      if (/^(?:[-*] |\d+\. )/m.test(block)) {
        const items = block.split('\n').filter(Boolean).map((line) => `<li>${line.replace(/^(?:[-*]|\d+\.)\s+/, '')}</li>`).join('');
        return `<ul>${items}</ul>`;
      }
      return `<p>${block.replace(/\n/g, '<br>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<strong>$1</strong>')}</p>`;
    }).join('');
  }

  function renderMessage(role, text, typing = false) {
    const row = document.createElement('div');
    row.className = `message ${role}`;
    const destination = conversation.querySelector('.message-list') || conversation;
    if (role === 'assistant') {
      const avatar = document.createElement('div');
      avatar.className = 'message-avatar';
      avatar.textContent = '✳';
      row.appendChild(avatar);
    }
    const body = document.createElement('div');
    body.className = `message-body${typing ? ' typing' : ''}`;
    if (typing) body.innerHTML = '<span></span><span></span><span></span> thinking it through';
    else body.innerHTML = role === 'assistant' ? formatAnswer(text) : escapeHtml(text).replace(/\n/g, '<br>');
    row.appendChild(body);
    destination.appendChild(row);
    conversation.scrollTop = conversation.scrollHeight;
    return row;
  }

  async function ask(question) {
    if (busy || !question.trim()) return;
    if (!getKey()) {
      keyInput.value = '';
      dialog.showModal();
      input.value = question;
      notify('Add your free Gemini key to start chatting.');
      return;
    }
    if (welcome.isConnected) welcome.remove();
    let list = conversation.querySelector('.message-list');
    if (!list) {
      list = document.createElement('div');
      list.className = 'message-list';
      conversation.appendChild(list);
    }
    busy = true;
    sendButton.disabled = true;
    input.disabled = true;
    renderMessage('user', question);
    const pending = renderMessage('assistant', '', true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    const contents = [...history, {role:'user',parts:[{text:question}]}];
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: {'Content-Type':'application/json','x-goog-api-key':getKey()},
        body: JSON.stringify({systemInstruction:{parts:[{text:SYSTEM_PROMPT}]},contents,generationConfig:{temperature:0.7,maxOutputTokens:1400}}),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = result?.error?.message || `Gemini returned an error (${response.status}).`;
        throw new Error(response.status === 400 || response.status === 403 ? `${detail} Check that your key is valid and Gemini API is enabled.` : detail);
      }
      const answer = result?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
      if (!answer) throw new Error('Gemini did not return a text reply. Try again in a moment.');
      pending.remove();
      history.push({role:'user',parts:[{text:question}]},{role:'model',parts:[{text:answer}]});
      renderMessage('assistant', answer);
    } catch (error) {
      pending.remove();
      const message = error.name === 'AbortError' ? 'That took too long. Please try again.' : error.message;
      renderMessage('assistant', `I couldn't reach Gemini just now. ${message}`);
    } finally {
      clearTimeout(timeout);
      conversation.scrollTop = conversation.scrollHeight;
      busy = false;
      sendButton.disabled = false;
      input.disabled = false;
      input.focus();
    }
  }

  function openSettings() {
    keyInput.value = getKey();
    dialog.showModal();
    setTimeout(() => keyInput.focus(), 50);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question || busy) return;
    input.value = '';
    input.style.height = 'auto';
    ask(question);
  });

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 150)}px`;
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
  });
  document.querySelectorAll('.prompt-card').forEach((card) => card.addEventListener('click', () => {
    input.value = card.dataset.prompt;
    if (!getKey()) { openSettings(); return; }
    form.requestSubmit();
  }));
  document.querySelector('#open-settings').addEventListener('click', openSettings);
  document.querySelector('#settings-button').addEventListener('click', openSettings);
  document.querySelector('#save-key').addEventListener('click', () => {
    const key = keyInput.value.trim();
    if (!key) { notify('Paste your API key first.'); keyInput.focus(); return; }
    try {
      sessionStorage.setItem(API_KEY_SLOT, key);
      updateKeyStatus();
      dialog.close();
      notify('Key saved for this browser tab.');
    } catch { notify('This browser blocked session storage. Try another browser tab.'); }
  });
  document.querySelector('#remove-key').addEventListener('click', () => {
    try { sessionStorage.removeItem(API_KEY_SLOT); } catch {}
    keyInput.value = '';
    updateKeyStatus();
    notify('Saved key cleared from this tab.');
  });
  document.querySelector('#toggle-key').addEventListener('click', (event) => {
    const reveal = keyInput.type === 'password';
    keyInput.type = reveal ? 'text' : 'password';
    event.currentTarget.textContent = reveal ? 'Hide' : 'Show';
  });
  document.querySelector('#new-chat').addEventListener('click', () => location.reload());
  document.querySelector('#save-chat').addEventListener('click', () => {
    if (!history.length) { notify('Start a conversation before saving it.'); return; }
    const transcript = history.map((item) => `${item.role === 'user' ? 'You' : 'Studywell'}\n${item.parts.map((part) => part.text).join('')}`).join('\n\n---\n\n');
    const blob = new Blob([`# Studywell conversation\n\n${transcript}\n`], {type:'text/markdown'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'studywell-conversation.md';
    link.click();
    URL.revokeObjectURL(link.href);
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); location.reload(); }
  });

  updateKeyStatus();
})();
