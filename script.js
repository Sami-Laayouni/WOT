// Cost rates per minute
const COST_RATES = {
    pstnInbound: 0.0085,      // Twilio PSTN inbound
    recording: 0.0025,         // Twilio recording
    stt: 0.0060,              // OpenAI Whisper STT
    llmAnalysis: 0.045,       // GPT-4.1 analysis (200 in / 300 out tokens)
    tts: 0.07,                // ElevenLabs TTS
    redundancyBase: 0.03,     // Base redundancy + Analytics
    maxPerMinute: 0.15        // Maximum cost per minute (redundancy adjusted to meet this)
};

// Calculate base cost without redundancy
const BASE_COST_PER_MINUTE = COST_RATES.pstnInbound + COST_RATES.recording + COST_RATES.stt + 
                             COST_RATES.llmAnalysis + COST_RATES.tts;
// Redundancy adjusted to ensure total is exactly $0.15/min
COST_RATES.redundancy = COST_RATES.maxPerMinute - BASE_COST_PER_MINUTE;

// Fixed monthly costs
const FIXED_COSTS = {
    phoneNumber: 1.15,        // Phone number cost
    s3Storage: 0.12,          // S3 storage (approximate for 10k min)
    analyticsIntegration: 20.00  // Analytics integration for AI voice
};

// Conversion rate: website visits to calls
// Assuming 5% conversion rate (adjustable)
const CONVERSION_RATE = 0.05;

// Chat cost rates (LLM only, no TTS/STT)
const CHAT_COST_RATES = {
    llmAnalysis: 0.045,       // GPT-4.1 analysis (same as calls)
    avgTokensPerMessage: 500  // Average tokens per chat message (200 in + 300 out)
};

// Chat fixed costs
const CHAT_FIXED_COSTS = {
    pinecone: 10.00,         // Pinecone vector DB for conversation memory/context
    analyticsIntegration: 10.00  // Analytics integration for AI chat
};

// DOM elements
const websiteVisitsInput = document.getElementById('websiteVisits');
const monthlyCallsInput = document.getElementById('monthlyCallsInput');
const avgCallLengthInput = document.getElementById('avgCallLength');
const chatMessagesInput = document.getElementById('chatMessages');
const monthlyCallsSpan = document.getElementById('monthlyCalls');
const callMinutesSpan = document.getElementById('callMinutes');
const calculateBtn = document.getElementById('calculateBtn');
const resultsSection = document.getElementById('resultsSection');
const chatResultsSection = document.getElementById('chatResultsSection');
const totalCostSpan = document.getElementById('totalCost');
const chatTotalCostSpan = document.getElementById('chatTotalCost');
const perMinuteCostsDiv = document.getElementById('perMinuteCosts');
const fixedCostsDiv = document.getElementById('fixedCosts');
const chatCostsDiv = document.getElementById('chatCosts');
const chatFixedCostsDiv = document.getElementById('chatFixedCosts');
const costPerMinuteSpan = document.getElementById('costPerMinute');
const costPerCallSpan = document.getElementById('costPerCall');
const costPerMessageSpan = document.getElementById('costPerMessage');

// Update conversion info as user types
websiteVisitsInput.addEventListener('input', function() {
    // Clear monthly calls input when website visits is entered
    if (this.value) {
        monthlyCallsInput.value = '';
    }
    updateConversionInfo();
});

monthlyCallsInput.addEventListener('input', function() {
    // Clear website visits input when monthly calls is entered
    if (this.value) {
        websiteVisitsInput.value = '';
    }
    updateConversionInfo();
});

avgCallLengthInput.addEventListener('input', updateConversionInfo);

// Calculate button click
calculateBtn.addEventListener('click', calculateCosts);

// Calculate on Enter key
websiteVisitsInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        calculateCosts();
    }
});

monthlyCallsInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        calculateCosts();
    }
});

avgCallLengthInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        calculateCosts();
    }
});

chatMessagesInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        calculateCosts();
    }
});

function updateConversionInfo() {
    const visits = parseFloat(websiteVisitsInput.value) || 0;
    const directCalls = parseFloat(monthlyCallsInput.value) || 0;
    const avgCallLength = parseFloat(avgCallLengthInput.value) || 3;
    
    // Use direct calls if provided, otherwise calculate from visits
    const calls = directCalls > 0 ? directCalls : Math.round(visits * CONVERSION_RATE);
    const minutes = calls * avgCallLength;
    
    monthlyCallsSpan.textContent = calls.toLocaleString();
    callMinutesSpan.textContent = minutes.toLocaleString();
}

function calculateCosts() {
    const visits = parseFloat(websiteVisitsInput.value) || 0;
    const directCalls = parseFloat(monthlyCallsInput.value) || 0;
    const avgCallLength = parseFloat(avgCallLengthInput.value) || 3;
    const chatMessages = parseFloat(chatMessagesInput.value) || 0;
    
    // Use direct calls if provided, otherwise calculate from visits
    const calls = directCalls > 0 ? directCalls : Math.round(visits * CONVERSION_RATE);
    
    // Check if at least one input is provided
    if (calls <= 0 && chatMessages <= 0) {
        alert('Please enter either monthly website visits/number of calls OR AI chat messages per month');
        return;
    }
    
    // Calculate call costs if calls are provided
    if (calls > 0) {
        if (avgCallLength <= 0) {
            alert('Please enter a valid average call length');
            return;
        }
        
        const minutes = calls * avgCallLength;
        calculateCallCosts(calls, minutes);
    } else {
        // Hide call results if no calls
        resultsSection.style.display = 'none';
    }
    
    // Calculate chat costs if chat messages are provided
    if (chatMessages > 0) {
        calculateChatCosts(chatMessages);
    } else {
        // Hide chat results if no chat messages
        chatResultsSection.style.display = 'none';
    }
}

function calculateCallCosts(calls, minutes) {
    
    // Calculate per-minute costs
    let perMinuteTotal = 0;
    const perMinuteBreakdown = [];
    
    // PSTN Inbound
    const pstnCost = minutes * COST_RATES.pstnInbound;
    perMinuteTotal += pstnCost;
    perMinuteBreakdown.push({
        name: 'PSTN Inbound (Twilio)',
        details: `${minutes.toLocaleString()} min × $${COST_RATES.pstnInbound.toFixed(4)}/min`,
        value: pstnCost
    });
    
    // Recording
    const recordingCost = minutes * COST_RATES.recording;
    perMinuteTotal += recordingCost;
    perMinuteBreakdown.push({
        name: 'Call Recording (Twilio)',
        details: `${minutes.toLocaleString()} min × $${COST_RATES.recording.toFixed(4)}/min`,
        value: recordingCost
    });
    
    // STT
    const sttCost = minutes * COST_RATES.stt;
    perMinuteTotal += sttCost;
    perMinuteBreakdown.push({
        name: 'Speech-to-Text (OpenAI Whisper)',
        details: `${minutes.toLocaleString()} min × $${COST_RATES.stt.toFixed(4)}/min`,
        value: sttCost
    });
    
    // LLM Analysis
    const llmCost = minutes * COST_RATES.llmAnalysis;
    perMinuteTotal += llmCost;
    perMinuteBreakdown.push({
        name: 'LLM Analysis (GPT-4.1)',
        details: `${minutes.toLocaleString()} min × $${COST_RATES.llmAnalysis.toFixed(3)}/min`,
        value: llmCost
    });
    
    // TTS (always enabled)
    const ttsCost = minutes * COST_RATES.tts;
    perMinuteTotal += ttsCost;
    perMinuteBreakdown.push({
        name: 'TTS (ElevenLabs)',
        details: `${minutes.toLocaleString()} min × $${COST_RATES.tts.toFixed(2)}/min`,
        value: ttsCost
    });
    
    // Redundancy + Analytics (adjusted to ensure max $0.15/min total)
    const redundancyCost = minutes * COST_RATES.redundancy;
    perMinuteTotal += redundancyCost;
    perMinuteBreakdown.push({
        name: 'Redundancy + Analytics',
        details: `${minutes.toLocaleString()} min × $${COST_RATES.redundancy.toFixed(4)}/min (adjusted to cap at $${COST_RATES.maxPerMinute.toFixed(2)}/min)`,
        value: redundancyCost
    });
    
    // Fixed costs
    const fixedBreakdown = [];
    let fixedTotal = 0;
    
    fixedTotal += FIXED_COSTS.phoneNumber;
    fixedBreakdown.push({
        name: 'Phone Number',
        details: 'Monthly subscription',
        value: FIXED_COSTS.phoneNumber
    });
    
    // S3 Storage (scaled by minutes)
    const s3Cost = (minutes / 10000) * FIXED_COSTS.s3Storage;
    fixedTotal += s3Cost;
    fixedBreakdown.push({
        name: 'S3 Storage (Compressed Audio)',
        details: `Scaled for ${minutes.toLocaleString()} minutes`,
        value: s3Cost
    });
    
    // Analytics Integration
    fixedTotal += FIXED_COSTS.analyticsIntegration;
    fixedBreakdown.push({
        name: 'Analytics Integration',
        details: 'Monthly subscription for AI voice analytics',
        value: FIXED_COSTS.analyticsIntegration
    });
    
    // Calculate totals
    const totalMonthly = perMinuteTotal + fixedTotal;
    const costPerMinute = minutes > 0 ? totalMonthly / minutes : 0;
    const costPerCall = calls > 0 ? totalMonthly / calls : 0;
    
    // Display results
    displayResults(
        totalMonthly,
        perMinuteBreakdown,
        fixedBreakdown,
        costPerMinute,
        costPerCall,
        minutes,
        calls
    );
}

function calculateChatCosts(chatMessages) {
    // For chat, we only have LLM costs (no TTS, STT, PSTN, recording)
    // Assume each message requires LLM processing equivalent to 1 minute of call analysis
    // Or calculate based on tokens: 500 tokens per message at $0.045/min rate
    
    // Using per-minute rate: assume 1 message = ~1 minute of LLM processing
    // This is a simplification - in reality, chat processing might be different
    const equivalentMinutes = chatMessages; // 1 message = 1 minute of LLM processing
    
    const llmCost = equivalentMinutes * CHAT_COST_RATES.llmAnalysis;
    
    const chatBreakdown = [{
        name: 'LLM Analysis (GPT-4.1)',
        details: `${chatMessages.toLocaleString()} messages × $${CHAT_COST_RATES.llmAnalysis.toFixed(3)}/message`,
        value: llmCost
    }];
    
    // Fixed costs for chat
    const chatFixedBreakdown = [{
        name: 'Vector DB (Pinecone)',
        details: 'For conversation memory and context retrieval',
        value: CHAT_FIXED_COSTS.pinecone
    }, {
        name: 'Analytics Integration',
        details: 'Monthly subscription for AI chat analytics',
        value: CHAT_FIXED_COSTS.analyticsIntegration
    }];
    
    const totalChatCost = llmCost + CHAT_FIXED_COSTS.pinecone + CHAT_FIXED_COSTS.analyticsIntegration;
    const costPerMessage = chatMessages > 0 ? totalChatCost / chatMessages : 0;
    
    // Display chat results
    displayChatResults(totalChatCost, chatBreakdown, chatFixedBreakdown, costPerMessage, chatMessages);
}

function displayResults(total, perMinute, fixed, costPerMin, costPerCall, minutes, calls) {
    // Show results section
    resultsSection.style.display = 'block';
    
    // Scroll to results
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Total cost
    totalCostSpan.textContent = `$${total.toFixed(2)}`;
    
    // Per-minute costs
    perMinuteCostsDiv.innerHTML = perMinute.map(item => `
        <div class="breakdown-item">
            <div class="breakdown-item-label">
                <span class="breakdown-item-name">${item.name}</span>
                <span class="breakdown-item-details">${item.details}</span>
            </div>
            <span class="breakdown-item-value">$${item.value.toFixed(2)}</span>
        </div>
    `).join('');
    
    // Fixed costs
    fixedCostsDiv.innerHTML = fixed.map(item => `
        <div class="breakdown-item">
            <div class="breakdown-item-label">
                <span class="breakdown-item-name">${item.name}</span>
                <span class="breakdown-item-details">${item.details}</span>
            </div>
            <span class="breakdown-item-value">$${item.value.toFixed(2)}</span>
        </div>
    `).join('');
    
    // Summary
    costPerMinuteSpan.textContent = `$${costPerMin.toFixed(4)}`;
    costPerCallSpan.textContent = `$${costPerCall.toFixed(2)}`;
}

function displayChatResults(total, chatBreakdown, chatFixedBreakdown, costPerMessage, messages) {
    // Show chat results section
    chatResultsSection.style.display = 'block';
    
    // Scroll to chat results
    chatResultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
    // Total chat cost
    chatTotalCostSpan.textContent = `$${total.toFixed(2)}`;
    
    // Chat costs breakdown
    chatCostsDiv.innerHTML = chatBreakdown.map(item => `
        <div class="breakdown-item">
            <div class="breakdown-item-label">
                <span class="breakdown-item-name">${item.name}</span>
                <span class="breakdown-item-details">${item.details}</span>
            </div>
            <span class="breakdown-item-value">$${item.value.toFixed(2)}</span>
        </div>
    `).join('');
    
    // Chat fixed costs breakdown
    chatFixedCostsDiv.innerHTML = chatFixedBreakdown.map(item => `
        <div class="breakdown-item">
            <div class="breakdown-item-label">
                <span class="breakdown-item-name">${item.name}</span>
                <span class="breakdown-item-details">${item.details}</span>
            </div>
            <span class="breakdown-item-value">$${item.value.toFixed(2)}</span>
        </div>
    `).join('');
    
    // Summary
    costPerMessageSpan.textContent = `$${costPerMessage.toFixed(4)}`;
}

// Initialize conversion info
updateConversionInfo();
