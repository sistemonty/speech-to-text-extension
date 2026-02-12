// Speech Recognition Setup
let recognition = null;
let isRecording = false;
let lastTranscript = '';

// DOM Elements
const startBtn = document.getElementById('startBtn');
const clearBtn = document.getElementById('clearBtn');
const copyBtn = document.getElementById('copyBtn');
const copyLastBtn = document.getElementById('copyLastBtn');
const copyLiveBtn = document.getElementById('copyLiveBtn');
const copyLivePlusLastBtn = document.getElementById('copyLivePlusLastBtn');
const transcription = document.getElementById('transcription');
const liveTranscription = document.getElementById('liveTranscription');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const charCount = document.getElementById('charCount');
const autoCopyToggle = document.getElementById('autoCopy');
const saveHistoryToggle = document.getElementById('saveHistory');
const autoTranslateToggle = document.getElementById('autoTranslate');
const historyList = document.getElementById('historyList');
const toast = document.getElementById('toast');
const errorMsg = document.getElementById('errorMsg');

// AI Elements
const aiStyleBtn = document.getElementById('aiStyleBtn');
const aiSummarizeBtn = document.getElementById('aiSummarizeBtn');
const aiFixBtn = document.getElementById('aiFixBtn');
const aiTranslateBtn = document.getElementById('aiTranslateBtn');
const aiTranslateHeBtn = document.getElementById('aiTranslateHeBtn');
const aiCustomBtn = document.getElementById('aiCustomBtn');
const aiCustomPrompt = document.getElementById('aiCustomPrompt');
const aiResult = document.getElementById('aiResult');
const copyAiResultBtn = document.getElementById('copyAiResultBtn');
const groqApiKey = document.getElementById('groqApiKey');
const aiModel = document.getElementById('aiModel');
const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
const aiSettingsToggle = document.getElementById('aiSettingsToggle');
const aiSettingsContent = document.getElementById('aiSettingsContent');

// Initialize
document.addEventListener('DOMContentLoaded', init);

function init() {
    loadSettings();
    loadHistory();
    loadAISettings();
    setupSpeechRecognition();
    setupEventListeners();
    setupAIEventListeners();
    updateCharCount();
}

function showError(message) {
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
}

function hideError() {
    errorMsg.style.display = 'none';
}

function setupSpeechRecognition() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showError('הדפדפן לא תומך בזיהוי דיבור. נסה להשתמש ב-Chrome.');
        startBtn.disabled = true;
        statusText.textContent = 'לא נתמך בדפדפן זה';
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'he-IL';

    recognition.onstart = () => {
        console.log('Speech recognition started');
        isRecording = true;
        hideError();
        updateUI();
    };

    recognition.onend = () => {
        console.log('Speech recognition ended, isRecording:', isRecording);
        if (isRecording) {
            try {
                recognition.start();
            } catch (e) {
                console.error('Error restarting recognition:', e);
            }
        } else {
            updateUI();
        }
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        liveTranscription.textContent = interimTranscript;

        if (finalTranscript) {
            transcription.value += finalTranscript + ' ';
            lastTranscript = finalTranscript;
            updateCharCount();

            if (autoTranslateToggle.checked) {
                autoTranslateAndCopy(finalTranscript);
            } else if (autoCopyToggle.checked) {
                copyToClipboard(finalTranscript);
            }

            if (saveHistoryToggle.checked) {
                saveToHistory(finalTranscript);
            }
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);

        if (event.error === 'no-speech') {
            return;
        }

        if (event.error === 'not-allowed') {
            showError('אין הרשאה למיקרופון. לחץ על האייקון בשורת הכתובת כדי לאשר.');
            isRecording = false;
            updateUI();
            return;
        }

        if (event.error === 'network') {
            showError('שגיאת רשת. בדוק את החיבור לאינטרנט.');
            return;
        }

        showToast('שגיאה: ' + event.error);
    };
}

function setupEventListeners() {
    startBtn.addEventListener('click', toggleRecording);
    clearBtn.addEventListener('click', clearTranscription);
    copyBtn.addEventListener('click', () => copyToClipboard(transcription.value));
    copyLastBtn.addEventListener('click', () => copyToClipboard(lastTranscript));
    copyLiveBtn.addEventListener('click', () => copyToClipboard(liveTranscription.textContent));
    copyLivePlusLastBtn.addEventListener('click', () => {
        const liveText = liveTranscription.textContent;
        const combined = lastTranscript + ' ' + liveText;
        copyToClipboard(combined.trim());
    });
    transcription.addEventListener('input', updateCharCount);
    autoCopyToggle.addEventListener('change', saveSettings);
    saveHistoryToggle.addEventListener('change', saveSettings);
    autoTranslateToggle.addEventListener('change', saveSettings);
}

function setupAIEventListeners() {
    // AI Buttons
    aiStyleBtn.addEventListener('click', () => processWithAI('style'));
    aiSummarizeBtn.addEventListener('click', () => processWithAI('summarize'));
    aiFixBtn.addEventListener('click', () => processWithAI('fix'));
    aiTranslateBtn.addEventListener('click', () => processWithAI('translate'));
    aiTranslateHeBtn.addEventListener('click', () => processWithAI('translateHe'));
    aiCustomBtn.addEventListener('click', () => processWithAI('custom'));

    // Copy AI Result
    copyAiResultBtn.addEventListener('click', () => copyToClipboard(aiResult.textContent));

    // Save API Key
    saveApiKeyBtn.addEventListener('click', saveAISettings);

    // Collapsible settings
    aiSettingsToggle.addEventListener('click', () => {
        aiSettingsToggle.classList.toggle('collapsed');
        aiSettingsContent.classList.toggle('collapsed');
    });
}

function toggleRecording() {
    if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
}

function startRecording() {
    if (recognition) {
        try {
            recognition.start();
            isRecording = true;
            updateUI();
        } catch (e) {
            console.error('Error starting recognition:', e);
            showError('שגיאה בהפעלת ההקלטה: ' + e.message);
        }
    }
}

function stopRecording() {
    if (recognition) {
        isRecording = false;
        recognition.stop();
        updateUI();
    }
}

function updateUI() {
    if (isRecording) {
        startBtn.textContent = 'עצור הקלטה';
        startBtn.classList.remove('primary');
        startBtn.classList.add('recording');
        statusIndicator.classList.add('recording');
        statusText.textContent = 'מקליט...';
    } else {
        startBtn.textContent = 'התחל הקלטה';
        startBtn.classList.remove('recording');
        startBtn.classList.add('primary');
        statusIndicator.classList.remove('recording');
        statusText.textContent = 'מוכן להתחיל הקלטה';
        liveTranscription.textContent = '';
    }
}

function clearTranscription() {
    transcription.value = '';
    liveTranscription.textContent = '';
    lastTranscript = '';
    updateCharCount();
    showToast('התמלול נוקה');
}

async function copyToClipboard(text) {
    if (!text) {
        showToast('אין טקסט להעתיק');
        return;
    }

    try {
        await navigator.clipboard.writeText(text);
        showToast('הועתק ללוח');
    } catch (err) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('הועתק ללוח');
    }
}

function updateCharCount() {
    charCount.textContent = transcription.value.length;
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2000);
}

// Settings
function loadSettings() {
    chrome.storage.local.get(['autoCopy', 'saveHistory', 'autoTranslate'], (result) => {
        autoCopyToggle.checked = result.autoCopy || false;
        saveHistoryToggle.checked = result.saveHistory !== false;
        autoTranslateToggle.checked = result.autoTranslate || false;
    });
}

function saveSettings() {
    chrome.storage.local.set({
        autoCopy: autoCopyToggle.checked,
        saveHistory: saveHistoryToggle.checked,
        autoTranslate: autoTranslateToggle.checked
    });
}

// AI Settings
function loadAISettings() {
    chrome.storage.local.get(['groqApiKey', 'aiModel'], (result) => {
        if (result.groqApiKey) {
            groqApiKey.value = result.groqApiKey;
        }
        if (result.aiModel) {
            aiModel.value = result.aiModel;
        }
    });
}

function saveAISettings() {
    chrome.storage.local.set({
        groqApiKey: groqApiKey.value,
        aiModel: aiModel.value
    }, () => {
        showToast('הגדרות AI נשמרו');
    });
}

// AI Processing
async function processWithAI(action) {
    const text = transcription.value.trim();

    if (!text) {
        showToast('אין טקסט לעיבוד');
        return;
    }

    const apiKey = groqApiKey.value.trim();
    if (!apiKey) {
        showToast('נא להזין Groq API Key בהגדרות');
        aiSettingsToggle.classList.remove('collapsed');
        aiSettingsContent.classList.remove('collapsed');
        return;
    }

    const model = aiModel.value;
    let prompt = '';

    switch (action) {
        case 'style':
            prompt = `סגנן ונסח מחדש את הטקסט הבא בצורה ברורה ומקצועית. שמור על המשמעות המקורית:\n\n${text}`;
            break;
        case 'summarize':
            prompt = `סכם את הטקסט הבא בצורה תמציתית:\n\n${text}`;
            break;
        case 'fix':
            prompt = `תקן שגיאות כתיב ודקדוק בטקסט הבא. החזר רק את הטקסט המתוקן:\n\n${text}`;
            break;
        case 'translate':
            prompt = `תרגם את הטקסט הבא לאנגלית:\n\n${text}`;
            break;
        case 'translateHe':
            prompt = `Translate the following text to Hebrew:\n\n${text}`;
            break;
        case 'custom':
            const customInstruction = aiCustomPrompt.value.trim();
            if (!customInstruction) {
                showToast('נא להזין הוראה מותאמת');
                return;
            }
            prompt = `${customInstruction}\n\nטקסט:\n${text}`;
            break;
    }

    // Set loading state
    const buttons = [aiStyleBtn, aiSummarizeBtn, aiFixBtn, aiTranslateBtn, aiTranslateHeBtn, aiCustomBtn];
    buttons.forEach(btn => {
        btn.disabled = true;
        btn.classList.add('loading');
    });
    aiResult.textContent = '';

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model,
                messages: [
                    {
                        role: 'system',
                        content: 'אתה עוזר כתיבה מקצועי. ענה בעברית אלא אם התבקשת לתרגם לשפה אחרת. היה תמציתי וענייני.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 2048
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'שגיאה בבקשה');
        }

        const data = await response.json();
        const result = data.choices[0]?.message?.content || 'לא התקבלה תשובה';

        aiResult.textContent = result;
        showToast('העיבוד הושלם');

    } catch (error) {
        console.error('AI Error:', error);
        aiResult.textContent = `שגיאה: ${error.message}`;
        showToast('שגיאה בעיבוד AI');
    } finally {
        // Remove loading state
        buttons.forEach(btn => {
            btn.disabled = false;
            btn.classList.remove('loading');
        });
    }
}

// Auto Translate
async function autoTranslateAndCopy(text) {
    const apiKey = groqApiKey.value.trim();
    if (!apiKey) {
        showToast('תרגום אוטומטי דורש Groq API Key');
        return;
    }

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: aiModel.value,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a translator. Translate the given Hebrew text to English. Return ONLY the translation, nothing else.'
                    },
                    {
                        role: 'user',
                        content: text
                    }
                ],
                temperature: 0.3,
                max_tokens: 1024
            })
        });

        if (!response.ok) {
            throw new Error('Translation API error');
        }

        const data = await response.json();
        const translated = data.choices[0]?.message?.content?.trim();

        if (translated) {
            await copyToClipboard(translated);
            showToast('תורגם והועתק: ' + translated.substring(0, 40) + (translated.length > 40 ? '...' : ''));
        }
    } catch (error) {
        console.error('Auto-translate error:', error);
        showToast('שגיאה בתרגום אוטומטי');
        if (autoCopyToggle.checked) {
            copyToClipboard(text);
        }
    }
}

// History
function loadHistory() {
    chrome.storage.local.get(['history'], (result) => {
        const history = result.history || [];
        renderHistory(history);
    });
}

function saveToHistory(text) {
    chrome.storage.local.get(['history'], (result) => {
        let history = result.history || [];
        history.unshift({
            text: text.substring(0, 100),
            time: new Date().toLocaleTimeString('he-IL'),
            full: text
        });
        history = history.slice(0, 20);
        chrome.storage.local.set({ history }, () => {
            renderHistory(history);
        });
    });
}

function renderHistory(history) {
    historyList.innerHTML = '';

    if (history.length === 0) {
        historyList.innerHTML = '<div style="color: #666; font-size: 12px;">אין היסטוריה עדיין</div>';
        return;
    }

    history.forEach((item) => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div>${item.text}${item.full && item.full.length > 100 ? '...' : ''}</div>
            <div class="time">${item.time}</div>
        `;
        div.addEventListener('click', () => {
            copyToClipboard(item.full || item.text);
        });
        historyList.appendChild(div);
    });
}
