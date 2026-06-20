/* ==========================================================================
   BigQuery Release Hub Client Application Code (Vanilla JS)
   ========================================================================== */

// Application State
let releaseNotes = [];
let selectedUpdate = null;
let currentFilter = 'all';

// DOM Elements
const feedContainer = document.getElementById('feed-container');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const btnRefresh = document.getElementById('btn-refresh');
const btnRetry = document.getElementById('btn-retry');
const refreshIcon = document.getElementById('refresh-icon');
const counterValue = document.getElementById('counter-value');
const filterContainer = document.getElementById('filter-container');

// Floating Share Bar Elements
const floatingShareBar = document.getElementById('floating-share-bar');
const barUpdateType = document.getElementById('bar-update-type');
const barUpdateDate = document.getElementById('bar-update-date');
const barUpdateText = document.getElementById('bar-update-text');
const barUpdateSnippet = document.getElementById('bar-update-text'); // Fallback identifier
const barSnippet = document.getElementById('bar-update-text'); // For preview element
const barSnippetSpan = document.getElementById('bar-update-text'); 
const barSnippetDisplay = document.getElementById('bar-update-text');
const btnDeselect = document.getElementById('btn-deselect');
const btnTweet = document.getElementById('btn-tweet');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Listeners
function setupEventListeners() {
    btnRefresh.addEventListener('click', fetchReleaseNotes);
    btnRetry.addEventListener('click', fetchReleaseNotes);
    btnDeselect.addEventListener('click', deselectUpdate);
    btnTweet.addEventListener('click', shareOnTwitter);
    
    // Filter click handler
    filterContainer.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.filter-btn');
        if (!targetBtn) return;
        
        // Update active class
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        targetBtn.classList.add('active');
        
        currentFilter = targetBtn.dataset.filter;
        renderFeed();
    });
}

// Fetch from API
async function fetchReleaseNotes() {
    // Show loading state
    setLoading(true);
    deselectUpdate();
    
    try {
        const response = await fetch('/api/release-notes');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.status === 'success') {
            releaseNotes = result.data;
            renderFeed();
            setError(false);
        } else {
            throw new Error(result.message || 'Failed to fetch release notes from XML feed');
        }
    } catch (err) {
        console.error('Error fetching release notes:', err);
        errorMessage.textContent = err.message || 'Failed to connect to backend server.';
        setError(true);
    } finally {
        setLoading(false);
    }
}

// Set UI States
function setLoading(isLoading) {
    if (isLoading) {
        loadingState.classList.remove('hidden');
        feedContainer.classList.add('hidden');
        refreshIcon.classList.add('icon-spinning');
        btnRefresh.disabled = true;
    } else {
        loadingState.classList.add('hidden');
        feedContainer.classList.remove('hidden');
        refreshIcon.classList.remove('icon-spinning');
        btnRefresh.disabled = false;
    }
}

function setError(hasError) {
    if (hasError) {
        errorState.classList.remove('hidden');
        feedContainer.classList.add('hidden');
        loadingState.classList.add('hidden');
    } else {
        errorState.classList.add('hidden');
    }
}

// Render release notes
function renderFeed() {
    feedContainer.innerHTML = '';
    
    let totalUpdatesCounter = 0;
    
    releaseNotes.forEach(entry => {
        // Filter updates in this entry
        const filteredUpdates = entry.updates.filter(update => {
            if (currentFilter === 'all') return true;
            return update.type.toLowerCase() === currentFilter.toLowerCase();
        });
        
        // Only render the day card if there are matching updates
        if (filteredUpdates.length > 0) {
            totalUpdatesCounter += filteredUpdates.length;
            
            const dayCard = document.createElement('article');
            dayCard.className = 'day-card';
            
            // Day Header
            const headerHtml = `
                <div class="day-header">
                    <h3 class="day-title">${entry.title}</h3>
                    <a href="${entry.link}" target="_blank" rel="noopener noreferrer" class="day-link" aria-label="View original release notes for ${entry.title}">
                        <span>Source</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
                        </svg>
                    </a>
                </div>
            `;
            
            // Day Updates container
            const updatesContainer = document.createElement('div');
            updatesContainer.className = 'day-updates-container';
            
            filteredUpdates.forEach(update => {
                const updateItem = document.createElement('div');
                updateItem.className = 'update-item';
                
                // Track update attributes for easy access on click
                updateItem.dataset.id = entry.id;
                updateItem.dataset.date = entry.title;
                updateItem.dataset.type = update.type;
                updateItem.dataset.link = entry.link;
                
                // Determine badge class
                const badgeClass = `badge-${update.type.toLowerCase()}`;
                
                updateItem.innerHTML = `
                    <div class="update-meta">
                        <span class="update-type-badge ${badgeClass}">${update.type}</span>
                        <div class="select-indicator" aria-label="Select update to Tweet">
                            <svg viewBox="0 0 24 24">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </div>
                    </div>
                    <div class="update-body">
                        ${update.body}
                    </div>
                `;
                
                // Clicking an update selects it
                updateItem.addEventListener('click', (e) => {
                    // Prevent text selection click
                    if (e.target.tagName === 'A') return; // Don't interrupt link clicks
                    handleSelect(updateItem, update, entry);
                });
                
                updatesContainer.appendChild(updateItem);
            });
            
            dayCard.innerHTML = headerHtml;
            dayCard.appendChild(updatesContainer);
            feedContainer.appendChild(dayCard);
        }
    });
    
    // Update counter
    counterValue.textContent = `${totalUpdatesCounter} Update${totalUpdatesCounter !== 1 ? 's' : ''} Loaded`;
    
    if (totalUpdatesCounter === 0) {
        renderEmptyState();
    }
}

// Render empty state
function renderEmptyState() {
    feedContainer.innerHTML = `
        <div class="state-container">
            <div class="error-icon">📭</div>
            <h3>No release notes match the active filter</h3>
            <p>Try selecting a different filter category from the sidebar or refresh the feed.</p>
        </div>
    `;
}

// Handle Selection
function handleSelect(updateItem, update, entry) {
    const isAlreadySelected = updateItem.classList.contains('selected');
    
    // Deselect all
    document.querySelectorAll('.update-item').forEach(item => {
        item.classList.remove('selected');
    });
    
    if (isAlreadySelected) {
        deselectUpdate();
    } else {
        updateItem.classList.add('selected');
        selectedUpdate = {
            date: entry.title,
            type: update.type,
            body: update.body,
            link: entry.link
        };
        
        // Show Floating Bar
        showFloatingBar(true);
    }
}

// Deselect
function deselectUpdate() {
    document.querySelectorAll('.update-item').forEach(item => {
        item.classList.remove('selected');
    });
    selectedUpdate = null;
    showFloatingBar(false);
}

// Show/Hide Floating Action Bar
function showFloatingBar(show) {
    if (show && selectedUpdate) {
        barUpdateType.className = 'bar-tag';
        barUpdateType.classList.add(`badge-${selectedUpdate.type.toLowerCase()}`);
        barUpdateType.textContent = selectedUpdate.type;
        
        barUpdateDate.textContent = selectedUpdate.date;
        
        // Generate snippet by stripping HTML
        const cleanText = stripHtml(selectedUpdate.body);
        const snippetText = document.getElementById('bar-update-text');
        if (snippetText) {
            snippetText.textContent = cleanText;
        }
        
        floatingShareBar.classList.remove('hidden');
        // Trigger transition
        setTimeout(() => {
            floatingShareBar.classList.add('active');
        }, 10);
    } else {
        floatingShareBar.classList.remove('active');
        // Hide after transition completes
        setTimeout(() => {
            if (!selectedUpdate) {
                floatingShareBar.classList.add('hidden');
            }
        }, 400);
    }
}

// Strip HTML tags helper
function stripHtml(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    
    // Replace list items with bullet points for readability
    const listItems = tempDiv.querySelectorAll('li');
    listItems.forEach(li => {
        li.textContent = `• ${li.textContent}\n`;
    });
    
    let text = tempDiv.textContent || tempDiv.innerText || '';
    
    // Clean up excessive whitespace
    text = text.replace(/\n\s*\n/g, '\n').trim();
    return text;
}

// Share on Twitter
function shareOnTwitter() {
    if (!selectedUpdate) return;
    
    const date = selectedUpdate.date;
    const type = selectedUpdate.type;
    const cleanText = stripHtml(selectedUpdate.body);
    const link = selectedUpdate.link;
    
    const header = `BigQuery Release [${date}] (${type.toUpperCase()}):\n`;
    const footer = `\n\nRead more: ${link}\n#BigQuery #GoogleCloud`;
    
    // Character limit calculation (Twitter allows 280)
    // URLs count as 23 characters on Twitter
    const twitterUrlLength = 23;
    const estimateFooterLength = 25 + twitterUrlLength; // including hash tags + spaces
    const maxTextLen = 280 - header.length - estimateFooterLength;
    
    let bodyText = cleanText;
    if (cleanText.length > maxTextLen) {
        bodyText = cleanText.substring(0, maxTextLen - 3) + '...';
    }
    
    const tweetText = `${header}${bodyText}${footer}`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    
    window.open(twitterUrl, '_blank', 'noopener,noreferrer,width=550,height=420');
}
