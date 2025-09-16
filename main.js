// Element references
const chatContainer = document.getElementById('chat-container');
const introSection = document.getElementById('intro-section');
const toggleButton = document.getElementById('toggle-view');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const userPromptInput = document.getElementById('user-prompt');
const overflowButton = document.getElementById('overflow-button');
const overflowMenu = document.getElementById('overflow-menu');
const restartBtn = document.getElementById('restart-convo');
const downloadPdfBtn = document.getElementById('download-pdf');

// State variables
let isDesktopView = false;
let sessionId = localStorage.getItem('tapasSessionId');
if (!sessionId) {
    sessionId = 'user_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('tapasSessionId', sessionId);
}

// Function to show a modal with a message
const showModal = (text) => {
    document.getElementById('modal-text').innerText = text;
    document.getElementById('modal').classList.remove('hidden');
};

// Helper to add the default welcome message
const addWelcomeMessage = () => {
    const wrapper = document.createElement('div');
    wrapper.className = 'flex items-start';
    wrapper.innerHTML = `
        <div class="bg-white p-3 rounded-2xl shadow-sm max-w-[80%]">
            <p class="text-gray-800 text-sm">Hello! How can I help you plan your next trip today?</p>
        </div>`;
    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

// Restart conversation: clear messages and reset session id
const restartConversation = () => {
    chatMessages.innerHTML = '';
    sessionId = 'user_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('tapasSessionId', sessionId);
    addWelcomeMessage();
    userPromptInput.value = '';
};

// Download chat as PDF via print
const downloadChatPdf = async () => {
    try {
        if (!window.html2pdf) throw new Error('html2pdf not available');

        // Build printable content
        const wrapper = document.createElement('div');
        wrapper.className = 'print-transcript-wrapper';
        wrapper.style.background = '#ffffff';
        wrapper.style.padding = '24pt';
        wrapper.style.maxWidth = '800px';
        wrapper.style.margin = '0 auto';
        wrapper.innerHTML = `
          <style>
            .pt-header{display:flex;align-items:center;gap:12pt;margin-bottom:12pt}
            .pt-title{font-size:16pt;font-weight:700;color:#111827;margin:0}
            .pt-meta{font-size:9pt;color:#6b7280;margin:2pt 0 0}
            .pt-logo{height:36pt;width:auto}
            .pt-bubble{margin:10pt 0;padding:10pt 12pt;border-radius:12pt;box-shadow:0 1px 2px rgba(0,0,0,.05)}
            .pt-bot{background:#ffffff;border:1px solid #e5e7eb}
            .pt-user{background:#3b82f6;color:#ffffff}
            .pt-bubble img{max-width:100%;border-radius:8pt}
          </style>
          <div class="pt-header">
            <img class="pt-logo" src="https://cdn.builder.io/api/v1/image/assets%2F82c0001c5b3640cb80e6ddfae3607779%2Fc6120727ebef4118a2235d13cbf9dfcb?format=webp&width=400" crossorigin="anonymous"/>
            <div>
              <h1 class="pt-title">AI⚡Hutech – Chat Transcript</h1>
              <p class="pt-meta">Generated on ${new Date().toLocaleString()}</p>
            </div>
          </div>`;

        const content = document.createElement('div');
        content.className = 'pt-content';

        // Clone messages into styled bubbles
        Array.from(chatMessages.children).forEach((row) => {
            const bubble = row.querySelector('div');
            if (!bubble) return;
            const isUser = row.classList.contains('justify-end');
            const clone = bubble.cloneNode(true);
            // Unhide overflowing content and ensure images are CORS-enabled
            clone.style.overflow = 'visible';
            clone.querySelectorAll('*').forEach(el => { el.style.overflow = 'visible'; });
            clone.querySelectorAll('img').forEach(img => { img.setAttribute('crossorigin','anonymous'); img.style.maxWidth = '100%'; });

            const wrap = document.createElement('div');
            wrap.className = `pt-bubble ${isUser ? 'pt-user' : 'pt-bot'}`;
            wrap.appendChild(clone);
            content.appendChild(wrap);
        });

        wrapper.appendChild(content);
        document.body.appendChild(wrapper);

        const opt = {
            margin: [20, 15, 20, 15],
            filename: 'chat-transcript.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
            jsPDF: { unit: 'pt', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['css', 'legacy'] }
        };

        await html2pdf().from(wrapper).set(opt).save();
        document.body.removeChild(wrapper);
    } catch (e) {
        console.error('PDF generation failed', e);
        alert('Unable to generate PDF automatically in this browser.');
    }
};

// Function to convert markdown-like text to HTML
// Now uses the imported 'marked' library
const markdownToHtml = (markdown) => {
    return marked.parse(markdown);
};

// Function to create and append a chat message bubble
const createMessageBubble = (text, isUser) => {
    const bubbleDiv = document.createElement('div');
    bubbleDiv.className = `flex ${isUser ? 'justify-end' : 'justify-start'}`;
    const messageDiv = document.createElement('div');
    if (isUser) {
        messageDiv.className = 'bg-blue-500 text-white p-3 rounded-2xl shadow-md max-w-[80%]';
        messageDiv.textContent = text; // Use textContent for user input to prevent XSS
    } else {
        messageDiv.className = 'bg-white text-gray-800 p-3 rounded-2xl shadow-md max-w-[80%] markdown-body';
        messageDiv.innerHTML = markdownToHtml(text);
    }
    
    bubbleDiv.appendChild(messageDiv);
    chatMessages.appendChild(bubbleDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

// Function to show a loading spinner
const createLoadingIndicator = () => {
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'flex items-start';
    loaderDiv.innerHTML = `
        <div class="bg-white p-3 rounded-2xl shadow-md">
            <div class="loader"></div>
        </div>
    `;
    chatMessages.appendChild(loaderDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return loaderDiv;
};

// The imported rendering functions
// Assume these are imported from their respective files
import { renderFlights } from './flights.js';
import { renderHotels } from './hotels.js';
import { renderAttractions } from './attractions.js';
import { renderItinerary } from './itinerary.js';


// Function to process a JSON response and render the correct data
const processMessage = (jsonResponse) => {
    const data = JSON.parse(jsonResponse);

    // Regular expression to find and remove the placeholders
    const placeholderRegex = /\[(flightData|hotelData|attractionsData|itineraryData)\]/g;

    // Ensure text is a string before operating on it
    const text = typeof data.text === 'string' ? data.text : '';

    // Remove the placeholders from the text
    const cleanedText = text ? text.replace(placeholderRegex, '').trim() : '';

    // First, render the text part if it exists and is not empty after cleaning
    if (cleanedText) {
        createMessageBubble(cleanedText, false);
    }

    // Then, render the cards based on the presence of data
    if (data.dbData || data.itineraryData) {
        if (text.includes('[flightData]') && data.dbData) {
            renderFlights(data.dbData, !isDesktopView, chatMessages);
        } else if (text.includes('[hotelData]') && data.dbData) {
            renderHotels(data.dbData, !isDesktopView, chatMessages);
        } else if (text.includes('[attractionsData]') && data.dbData) {
            renderAttractions(data.dbData, !isDesktopView, chatMessages);
        } else if (data.itineraryData) {
            renderItinerary(data.itineraryData, !isDesktopView, chatMessages);
        }
    }
};

// Event listener for the chat form submission
// Close overflow menu helper
const closeOverflow = () => {
    if (overflowMenu) overflowMenu.classList.add('hidden');
    if (overflowButton) overflowButton.setAttribute('aria-expanded', 'false');
};

// Overflow button toggle
if (overflowButton && overflowMenu) {
    overflowButton.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = overflowMenu.classList.contains('hidden');
        if (isHidden) {
            overflowMenu.classList.remove('hidden');
            overflowButton.setAttribute('aria-expanded', 'true');
        } else {
            closeOverflow();
        }
    });

    document.addEventListener('click', (e) => {
        if (!overflowMenu.contains(e.target) && e.target !== overflowButton) {
            closeOverflow();
        }
    });
}

// Hook actions
if (restartBtn) restartBtn.addEventListener('click', () => { closeOverflow(); restartConversation(); });
if (downloadPdfBtn) downloadPdfBtn.addEventListener('click', () => { closeOverflow(); downloadChatPdf(); });

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userPrompt = userPromptInput.value.trim();
    if (userPrompt === '') return;

    createMessageBubble(userPrompt, true);
    userPromptInput.value = '';

    const loader = createLoadingIndicator();

    try {
        const response = await fetch('http://localhost:3000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sessionId: sessionId,
                userPrompt: userPrompt
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const responseData = await response.json();
        loader.remove();
        processMessage(JSON.stringify(responseData));
    } catch (error) {
        console.error('API call failed:', error);
        loader.remove();
        createMessageBubble('Oops! Something went wrong. Please try again later.', false);
    }
});

// Event listener for the toggle button
toggleButton.addEventListener('click', () => {
    if (window.innerWidth < 768 && !isDesktopView) {
        showModal("The desktop view is available on larger screens.");
        return;
    }

    isDesktopView = !isDesktopView;
    if (isDesktopView) {
        chatContainer.classList.add('desktop-view', 'chat-centered');
        chatContainer.classList.remove('phone-view', 'chat-right-align');
        introSection.classList.add('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-mobile-alt text-sm"></i>';
    } else {
        chatContainer.classList.remove('desktop-view', 'chat-centered');
        chatContainer.classList.add('phone-view', 'chat-right-align');
        introSection.classList.remove('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-desktop text-sm"></i>';
    }

    const messages = [...chatMessages.children];
    chatMessages.innerHTML = '';
    messages.forEach(msg => chatMessages.appendChild(msg));
    chatMessages.scrollTop = chatMessages.scrollHeight;
});

// Initialize state on page load based on screen size
window.addEventListener('load', () => {
    if (window.innerWidth >= 768) {
        chatContainer.classList.add('transition-width');
        introSection.classList.add('transition-all');
        isDesktopView = false;
        chatContainer.classList.add('phone-view', 'chat-right-align');
        chatContainer.classList.remove('desktop-view', 'chat-centered');
        introSection.classList.remove('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-desktop text-sm"></i>';
    } else {
        isDesktopView = false;
        chatContainer.classList.add('phone-view');
        introSection.classList.add('hide-intro');
        toggleButton.innerHTML = '<i class="fas fa-desktop text-sm"></i>';
    }
});
