// Storage Key
const STORAGE_KEY = 'complaints_data';

// Generate a random ID
function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// Get complaints from localStorage
function getComplaints() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// Save complaints to localStorage
function saveComplaints(complaints) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
}

// Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

async function generateAIQuestion(complaintText, apiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const prompt = `Based on this user complaint: '${complaintText}', ask ONE specific, short follow-up question to get more details. Only output the question text, no conversational filler.`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
        })
    });

    if (!response.ok) {
        throw new Error('Failed to generate question. Please check your API key.');
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text.trim();
}

// Setup form submission listener (used on add.html)
function setupFormListener() {
    const form = document.getElementById('complaint-form');
    if (!form) return;

    const btnGenerate = document.getElementById('btn-generate-ai');
    const aiSection = document.getElementById('ai-section');
    const aiQuestionText = document.getElementById('ai-question-text');
    const btnSubmit = document.getElementById('btn-submit');
    const apiKeyInput = document.getElementById('apiKey');

    // Load saved API key if exists
    const savedApiKey = localStorage.getItem('gemini_api_key');
    if (savedApiKey && apiKeyInput) apiKeyInput.value = savedApiKey;

    let currentAiQuestion = '';

    if (btnGenerate) {
        btnGenerate.addEventListener('click', async () => {
            const apiKey = apiKeyInput.value.trim();
            const complaintText = document.getElementById('complaint').value.trim();

            if (!apiKey) {
                alert('Please enter your Gemini API Key first.');
                return;
            }
            if (!complaintText) {
                alert('Please fill out the complaint details first.');
                return;
            }

            // Save key for convenience
            localStorage.setItem('gemini_api_key', apiKey);

            try {
                btnGenerate.innerText = 'Generating...';
                btnGenerate.disabled = true;

                currentAiQuestion = await generateAIQuestion(complaintText, apiKey);
                
                aiQuestionText.innerText = currentAiQuestion;
                btnGenerate.classList.add('hidden');
                aiSection.classList.remove('hidden');
                btnSubmit.classList.remove('hidden');
                
                // Set required on answer
                document.getElementById('ai-answer').setAttribute('required', 'true');
                
            } catch (error) {
                alert(error.message);
                btnGenerate.innerText = 'Generate Follow-up Question ✨';
                btnGenerate.disabled = false;
            }
        });
    }

    form.addEventListener('submit', function(e) {
        e.preventDefault();

        // Get values
        const name = document.getElementById('name').value.trim();
        const city = document.getElementById('city').value.trim();
        const mobile = document.getElementById('mobile').value.trim();
        const complaintText = document.getElementById('complaint').value.trim();
        const aiAnswer = document.getElementById('ai-answer') ? document.getElementById('ai-answer').value.trim() : '';

        if (!name || !city || !mobile || !complaintText || !aiAnswer) {
            alert('Please fill in all fields including the AI question.');
            return;
        }

        // Create complaint object
        const newComplaint = {
            id: generateId(),
            name: name,
            city: city,
            mobile: mobile,
            complaint: complaintText,
            aiQuestion: currentAiQuestion,
            aiAnswer: aiAnswer,
            timestamp: new Date().toISOString()
        };

        // Save
        const complaints = getComplaints();
        complaints.unshift(newComplaint); // Add to beginning
        saveComplaints(complaints);

        // Reset form and redirect
        form.reset();
        
        // Show subtle success then redirect
        const btn = document.querySelector('.btn-submit');
        const originalText = btn.innerText;
        btn.innerText = 'Submitted Successfully! Redirecting...';
        btn.style.backgroundColor = '#10b981'; // Green color
        
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    });
}

// Load and display complaints (used on index.html)
function loadComplaints() {
    const listContainer = document.getElementById('complaints-list');
    const emptyState = document.getElementById('empty-state');
    
    if (!listContainer || !emptyState) return;

    const complaints = getComplaints();

    if (complaints.length === 0) {
        listContainer.style.display = 'none';
        emptyState.classList.remove('hidden');
        return;
    }

    listContainer.style.display = 'grid';
    emptyState.classList.add('hidden');
    listContainer.innerHTML = '';

    complaints.forEach(complaint => {
        const card = document.createElement('div');
        card.className = 'complaint-card';
        
        // Sanitize input basic
        const escapeHTML = (str) => str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );

        card.innerHTML = `
            <div class="card-header">
                <div class="card-title">${escapeHTML(complaint.name)}</div>
                <div class="card-date">${formatDate(complaint.timestamp)}</div>
            </div>
            <div class="card-body">
                <div class="card-text">${escapeHTML(complaint.complaint)}</div>
                ${complaint.aiQuestion ? `
                <div style="background: rgba(139, 92, 246, 0.05); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem; border-left: 3px solid #8b5cf6;">
                    <div style="font-size: 0.85rem; color: #6d28d9; font-weight: 600; margin-bottom: 0.25rem;">AI: ${escapeHTML(complaint.aiQuestion)}</div>
                    <div style="font-size: 0.9rem; color: var(--text-main); font-style: italic;">User: ${escapeHTML(complaint.aiAnswer)}</div>
                </div>
                ` : ''}
            </div>
            <div class="card-footer">
                <div>
                    <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    ${escapeHTML(complaint.city)}
                </div>
                <div>
                    <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>
                    ${escapeHTML(complaint.mobile)}
                </div>
            </div>
        `;
        
        listContainer.appendChild(card);
    });
}
