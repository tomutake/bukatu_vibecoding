document.addEventListener('DOMContentLoaded', () => {
    const chatHistory = document.getElementById('chat-history');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const saveButton = document.getElementById('save-button');
    const suggestionsContainer = document.getElementById('suggestions');
    const themeToggle = document.getElementById('theme-toggle');
    const loadingIndicator = document.getElementById('loading-indicator');

    let conversationHistory = [];

    // --- Theme Switcher Logic ---
    const applyTheme = (theme) => {
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        themeToggle.checked = theme === 'dark';
    };

    themeToggle.addEventListener('change', (e) => {
        applyTheme(e.target.checked ? 'dark' : 'light');
    });

    // Apply saved theme on load
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);
    // --------------------------

    const showLoading = () => {
        loadingIndicator.innerHTML = '';
        loadingIndicator.classList.remove('loading-hidden');
        const spinner = document.createElement('div');
        spinner.classList.add('loading-spinner');
        const text = document.createElement('span');
        text.classList.add('loading-text');
        text.textContent = '返信を作成中...';
        loadingIndicator.appendChild(spinner);
        loadingIndicator.appendChild(text);
    };

    const hideLoading = () => {
        loadingIndicator.classList.add('loading-hidden');
        loadingIndicator.innerHTML = '';
    };

    const sendMessage = async () => {
        const message = messageInput.value.trim();
        if (!message) return;

        addMessageToHistory('user', message);
        messageInput.value = '';
        showLoading();
        sendButton.disabled = true;
        
        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: message,
                    history: conversationHistory
                })
            });

            if (!res.ok) throw new Error('Network response was not ok');

            const data = await res.json();
            addMessageToHistory('assistant', data.reply);
            fetchSuggestions();

        } catch (error) {
            console.error('Error sending message:', error);
            addMessageToHistory('assistant', '申し訳ありませんが、エラーが発生しました。');
        } finally {
            hideLoading();
            sendButton.disabled = false;
        }
    };

    const fetchSuggestions = async () => {
        try {
            const res = await fetch('/api/suggest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ history: conversationHistory })
            });
            if (!res.ok) throw new Error('Network response was not ok');

            const data = await res.json();
            renderSuggestions(data.suggestions);

        } catch (error) {
            console.error('Error fetching suggestions:', error);
        }
    };

    const saveConversation = async () => {
        const filename = prompt('ファイル名を入力してください（.mdなしで入力可）:', '');
        
        // キャンセルされた場合は処理を中止
        if (filename === null) return;
        
        // 空文字列の場合はデフォルト名を使用
        if (filename.trim() === '') {
            saveWithFilename(null);
        } else {
            saveWithFilename(filename.trim());
        }
    };

    const saveWithFilename = async (filename) => {
        try {
            const res = await fetch('/api/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    history: conversationHistory,
                    filename: filename
                })
            });

            if (!res.ok) throw new Error('Network response was not ok');
            
            const data = await res.json();
            
            if (data.status === 'success') {
                // File System Access APIを使用して保存先を選択
                if (window.showSaveFilePicker) {
                    try {
                        const fileHandle = await window.showSaveFilePicker({
                            suggestedName: data.filename,
                            types: [
                                {
                                    description: 'Markdown Files',
                                    accept: { 'text/markdown': ['.md'] }
                                }
                            ]
                        });
                        
                        const writable = await fileHandle.createWritable();
                        const blob = new Blob([data.content], { type: 'text/markdown' });
                        await writable.write(blob);
                        await writable.close();
                        
                        alert(`会話が ${data.filename} として保存されました。`);
                    } catch (err) {
                        if (err.name !== 'AbortError') {
                            console.error('File System API error:', err);
                            // フォールバック: ブラウザのダウンロード機能を使用
                            downloadFile(data.content, data.filename);
                        }
                    }
                } else {
                    // File System APIが利用できない場合はダウンロード機能を使用
                    downloadFile(data.content, data.filename);
                }
            } else {
                alert(`エラー: ${data.message}`);
            }

        } catch (error) {
            console.error('Error saving conversation:', error);
            alert('会話の保存中にエラーが発生しました。');
        }
    };

    const downloadFile = (content, filename) => {
        const blob = new Blob([content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        alert(`会話が ${filename} としてダウンロードされました。`);
    };

    const addMessageToHistory = (role, content) => {
        conversationHistory.push({ role, content });
        renderChatHistory();
    };

    const renderChatHistory = () => {
        chatHistory.innerHTML = '';
        conversationHistory.forEach(item => {
            const messageElement = document.createElement('div');
            messageElement.classList.add('message', `${item.role}-message`);
            messageElement.textContent = item.content;
            chatHistory.appendChild(messageElement);
        });
        chatHistory.scrollTop = chatHistory.scrollHeight;
    };

    const renderSuggestions = (suggestions) => {
        suggestionsContainer.innerHTML = '';
        if (!suggestions) return;
        suggestions.forEach(suggestion => {
            const button = document.createElement('button');
            button.classList.add('suggestion-btn');
            button.textContent = suggestion;
            button.addEventListener('click', () => {
                messageInput.value = suggestion;
                sendMessage();
            });
            suggestionsContainer.appendChild(button);
        });
    };

    sendButton.addEventListener('click', sendMessage);
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    saveButton.addEventListener('click', saveConversation);
});
