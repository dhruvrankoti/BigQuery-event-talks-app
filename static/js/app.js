document.addEventListener('DOMContentLoaded', () => {
    // App State
    let releaseUpdates = [];
    let activeFilter = 'all';
    let searchQuery = '';
    let sortOrder = 'desc'; // 'desc' = newest first, 'asc' = oldest first
    let activeTweetUpdate = null;
    let activeTone = 'standard';

    // Cache elements
    const themeToggle = document.getElementById('theme-toggle-chk');
    const btnExportCSV = document.getElementById('btn-export-csv');
    const btnRefresh = document.getElementById('btn-refresh');
    const iconRefresh = document.getElementById('icon-refresh');
    const searchInput = document.getElementById('search-input');
    const btnClearSearch = document.getElementById('btn-clear-search');
    const categoryFilters = document.getElementById('category-filters');
    const btnSort = document.getElementById('btn-sort');
    const iconSort = document.getElementById('icon-sort');
    const textSort = document.getElementById('text-sort');
    const notesFeed = document.getElementById('notes-feed');
    const loadingContainer = document.getElementById('loading-container');
    const emptyState = document.getElementById('empty-state');
    const btnResetFilters = document.getElementById('btn-reset-filters');
    
    // Stats elements
    const statTotal = document.getElementById('stat-total');
    const statFeature = document.getElementById('stat-feature');
    const statChange = document.getElementById('stat-change');
    const statFixed = document.getElementById('stat-fixed');
    const statIssue = document.getElementById('stat-issue');
    const statDeprecated = document.getElementById('stat-deprecated');
    const statCards = document.querySelectorAll('.stat-card');

    // Tweet Modal elements
    const tweetModal = document.getElementById('tweet-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelTweet = document.getElementById('btn-cancel-tweet');
    const btnPostTweet = document.getElementById('btn-post-tweet');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const toneSelector = document.getElementById('tone-selector');
    const previewBadge = document.getElementById('preview-badge');
    const previewDate = document.getElementById('preview-date');
    const previewText = document.getElementById('preview-text');

    // Toast element
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // Initialize application
    init();

    function init() {
        initializeTheme();
        fetchReleaseNotes();
        setupEventListeners();
    }

    function initializeTheme() {
        const currentTheme = localStorage.getItem('theme');
        if (currentTheme === 'light') {
            document.documentElement.classList.add('light-theme');
            if (themeToggle) themeToggle.checked = true;
        } else {
            document.documentElement.classList.remove('light-theme');
            if (themeToggle) themeToggle.checked = false;
        }
    }

    // ==========================================
    // DATA FETCHING
    // ==========================================
    async function fetchReleaseNotes(forceRefresh = false) {
        setLoading(true);
        try {
            const url = forceRefresh ? '/api/releases?refresh=true' : '/api/releases';
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error('Failed to fetch release notes from server');
            }
            
            const data = await response.json();
            releaseUpdates = data.updates || [];
            
            calculateStats();
            applyFiltersAndRender();
        } catch (error) {
            console.error('Error fetching release notes:', error);
            showToast('⚠️ Error: ' + error.message, true);
            renderErrorState(error.message);
        } finally {
            setLoading(false);
        }
    }

    function setLoading(isLoading) {
        if (isLoading) {
            iconRefresh.classList.add('spin');
            btnRefresh.disabled = true;
            loadingContainer.style.display = 'block';
            notesFeed.style.display = 'none';
            emptyState.style.display = 'none';
        } else {
            iconRefresh.classList.remove('spin');
            btnRefresh.disabled = false;
            loadingContainer.style.display = 'none';
            notesFeed.style.display = 'block';
        }
    }

    // ==========================================
    // STATS GENERATION
    // ==========================================
    function calculateStats() {
        const counts = {
            total: releaseUpdates.length,
            Feature: 0,
            Change: 0,
            Fixed: 0,
            Issue: 0,
            Deprecated: 0
        };

        releaseUpdates.forEach(update => {
            if (counts[update.category] !== undefined) {
                counts[update.category]++;
            }
        });

        statTotal.textContent = counts.total;
        statFeature.textContent = counts.Feature;
        statChange.textContent = counts.Change;
        statFixed.textContent = counts.Fixed;
        statIssue.textContent = counts.Issue;
        statDeprecated.textContent = counts.Deprecated;
    }

    // ==========================================
    // EVENT LISTENERS SETUP
    // ==========================================
    function setupEventListeners() {
        // Refresh Button
        btnRefresh.addEventListener('click', () => {
            fetchReleaseNotes(true);
        });

        // Export CSV Button
        btnExportCSV.addEventListener('click', () => {
            exportToCSV();
        });

        // Theme Toggle Switch
        if (themeToggle) {
            themeToggle.addEventListener('change', () => {
                if (themeToggle.checked) {
                    document.documentElement.classList.add('light-theme');
                    localStorage.setItem('theme', 'light');
                    showToast('☀️ Swapped to Light Mode!');
                } else {
                    document.documentElement.classList.remove('light-theme');
                    localStorage.setItem('theme', 'dark');
                    showToast('🌙 Swapped to Dark Mode!');
                }
            });
        }

        // Search Input
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            btnClearSearch.style.display = searchQuery ? 'block' : 'none';
            applyFiltersAndRender();
        });

        // Clear Search Button
        btnClearSearch.addEventListener('click', () => {
            searchInput.value = '';
            searchQuery = '';
            btnClearSearch.style.display = 'none';
            applyFiltersAndRender();
            searchInput.focus();
        });

        // Category Filter Pills
        categoryFilters.addEventListener('click', (e) => {
            const pill = e.target.closest('.pill');
            if (!pill || pill.classList.contains('sort-pill')) return;

            // Remove active class from all pills
            categoryFilters.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');

            activeFilter = pill.dataset.filter;
            
            // Sync with stats active states
            updateActiveStatCard(activeFilter);
            applyFiltersAndRender();
        });

        // Stats Card Click Filters (UX enhancement)
        statCards.forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                
                // Update active state in stat cards
                statCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');

                // Update active state in category pills
                categoryFilters.querySelectorAll('.pill').forEach(p => {
                    p.classList.remove('active');
                    if (p.dataset.filter === (category === 'All' ? 'all' : category)) {
                        p.classList.add('active');
                    }
                });

                activeFilter = category === 'All' ? 'all' : category;
                applyFiltersAndRender();
            });
        });

        // Sorting Toggle
        btnSort.addEventListener('click', () => {
            sortOrder = sortOrder === 'desc' ? 'asc' : 'desc';
            
            if (sortOrder === 'desc') {
                iconSort.setAttribute('data-lucide', 'sort-desc');
                textSort.textContent = 'Newest First';
            } else {
                iconSort.setAttribute('data-lucide', 'sort-asc');
                textSort.textContent = 'Oldest First';
            }
            
            // Re-render icons
            lucide.createIcons();
            applyFiltersAndRender();
        });

        // Reset Empty State button
        btnResetFilters.addEventListener('click', () => {
            resetAllFilters();
        });

        // Modal Close triggers
        btnCloseModal.addEventListener('click', closeModal);
        btnCancelTweet.addEventListener('click', closeModal);
        
        // Close modal on outside click
        tweetModal.addEventListener('click', (e) => {
            if (e.target === tweetModal) {
                closeModal();
            }
        });

        // Close modal on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && tweetModal.classList.contains('open')) {
                closeModal();
            }
        });

        // Tweet Tone Selector
        toneSelector.addEventListener('click', (e) => {
            const pill = e.target.closest('.tone-pill');
            if (!pill) return;

            toneSelector.querySelectorAll('.tone-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');

            activeTone = pill.dataset.tone;
            generateTweetContent();
        });

        // Character counter during typing
        tweetTextarea.addEventListener('input', updateCharacterCount);

        // Open Tweet Draft Button click
        btnPostTweet.addEventListener('click', () => {
            if (!activeTweetUpdate) return;
            const tweetText = tweetTextarea.value;
            const encodedText = encodeURIComponent(tweetText);
            const xUrl = `https://x.com/intent/tweet?text=${encodedText}`;
            
            window.open(xUrl, '_blank', 'noopener,noreferrer');
            closeModal();
            showToast('🐦 Opening draft in X (Twitter)!');
        });
    }

    function updateActiveStatCard(filter) {
        statCards.forEach(card => {
            card.classList.remove('active');
            const category = card.dataset.category;
            if (filter === 'all' && category === 'All') {
                card.classList.add('active');
            } else if (filter !== 'all' && category === filter) {
                card.classList.add('active');
            }
        });
    }

    function resetAllFilters() {
        searchInput.value = '';
        searchQuery = '';
        btnClearSearch.style.display = 'none';
        
        categoryFilters.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        categoryFilters.querySelector('[data-filter="all"]').classList.add('active');
        
        statCards.forEach(c => c.classList.remove('active'));
        statCards[0].classList.add('active');

        activeFilter = 'all';
        applyFiltersAndRender();
    }

    // ==========================================
    // RENDERING & FILTERING
    // ==========================================
    function applyFiltersAndRender() {
        // 1. Filter data
        let filtered = releaseUpdates.filter(update => {
            const matchesCategory = activeFilter === 'all' || update.category === activeFilter;
            
            const matchesSearch = !searchQuery || 
                update.category.toLowerCase().includes(searchQuery) ||
                update.date.toLowerCase().includes(searchQuery) ||
                update.text_content.toLowerCase().includes(searchQuery);
                
            return matchesCategory && matchesSearch;
        });

        // 2. Sort data
        filtered.sort((a, b) => {
            // Compare dates
            const dateA = new Date(a.raw_date || a.date);
            const dateB = new Date(b.raw_date || b.date);
            
            return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
        });

        // 3. Render HTML
        if (filtered.length === 0) {
            notesFeed.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        notesFeed.style.display = 'block';
        emptyState.style.display = 'none';

        // Group cards by date
        const grouped = {};
        filtered.forEach(update => {
            if (!grouped[update.date]) {
                grouped[update.date] = [];
            }
            grouped[update.date].push(update);
        });

        // Maintain list order of dates in rendering
        const datesInOrder = [];
        filtered.forEach(up => {
            if (!datesInOrder.includes(up.date)) {
                datesInOrder.push(up.date);
            }
        });

        let feedHtml = '';
        datesInOrder.forEach(date => {
            const updatesForDate = grouped[date];
            
            feedHtml += `
                <div class="date-group">
                    <div class="date-header">
                        <span class="date-title">${date}</span>
                        <div class="date-line"></div>
                    </div>
            `;

            updatesForDate.forEach(update => {
                feedHtml += renderCardHtml(update);
            });

            feedHtml += `</div>`;
        });

        notesFeed.innerHTML = feedHtml;
        
        // Render Lucide icons
        lucide.createIcons();

        // Attach action events to the rendered cards
        attachCardActionListeners();
    }

    function renderCardHtml(update) {
        const badgeClass = `badge-${update.category.toLowerCase()}`;
        
        // Search term highlighting
        let highlightedContent = update.html_content;
        if (searchQuery) {
            highlightedContent = highlightText(highlightedContent, searchQuery);
        }

        return `
            <div class="note-card" data-id="${update.id}" data-category="${update.category}">
                <div class="card-header">
                    <div class="card-meta">
                        <span class="badge ${badgeClass}">${update.category}</span>
                        <span class="card-date">
                            <i data-lucide="calendar" style="width: 14px; height: 14px;"></i>
                            ${update.date}
                        </span>
                    </div>
                </div>
                <div class="card-body">
                    ${highlightedContent}
                </div>
                <div class="card-actions">
                    <button class="btn-card-action btn-card-action-copy" data-link="${update.link}" title="Copy Release Notes Link">
                        <i data-lucide="link" style="width: 14px; height: 14px;"></i>
                        <span>Copy Link</span>
                    </button>
                    <button class="btn-card-action btn-card-action-copy-text" data-id="${update.id}" title="Copy Release Note Text">
                        <i data-lucide="copy" style="width: 14px; height: 14px;"></i>
                        <span>Copy Text</span>
                    </button>
                    <button class="btn-card-action btn-card-action-tweet" data-id="${update.id}" title="Compose Tweet about this update">
                        <i data-lucide="twitter" style="width: 14px; height: 14px;"></i>
                        <span>Tweet Update</span>
                    </button>
                </div>
            </div>
        `;
    }

    function highlightText(htmlContent, query) {
        // Safe highlight: Only replace text nodes, not within HTML tags themselves
        // A simple regex might replace parts of links or classes.
        // We can create a temporary DOM element, highlight text nodes inside it, and return its innerHTML.
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlContent;
        
        highlightNode(tempDiv, query);
        
        return tempDiv.innerHTML;
    }

    function highlightNode(node, query) {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.nodeValue;
            const index = text.toLowerCase().indexOf(query);
            
            if (index >= 0) {
                const span = document.createElement('span');
                span.innerHTML = text.replace(new RegExp(`(${escapeRegExp(query)})`, 'gi'), '<span class="highlight">$1</span>');
                node.parentNode.replaceChild(span, node);
            }
        } else if (node.nodeType === Node.ELEMENT_NODE && node.nodeName !== 'A' && node.nodeName !== 'SPAN') {
            // Recursively highlight children, avoiding tags like links if they might break,
            // but highlighting links is fine as long as we only touch text nodes.
            // Let's traverse children backwards to handle node replacements safely
            const children = Array.from(node.childNodes);
            for (let child of children) {
                highlightNode(child, query);
            }
        } else if (node.nodeType === Node.ELEMENT_NODE && (node.nodeName === 'A' || node.nodeName === 'SPAN')) {
            const children = Array.from(node.childNodes);
            for (let child of children) {
                highlightNode(child, query);
            }
        }
    }

    function escapeRegExp(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function renderErrorState(message) {
        notesFeed.innerHTML = `
            <div class="empty-state" style="border-color: rgba(239, 68, 68, 0.2)">
                <div class="empty-icon" style="color: var(--cat-issue); background: rgba(239, 68, 68, 0.05)">
                    <i data-lucide="alert-triangle"></i>
                </div>
                <h3 class="empty-title">Failed to load feed</h3>
                <p class="empty-subtitle">An error occurred while communicating with the server: <strong>${message}</strong>. Please ensure the server is running and try again.</p>
                <button id="btn-retry-fetch" class="btn btn-primary">
                    <i data-lucide="refresh-cw"></i>
                    <span>Retry Fetch</span>
                </button>
            </div>
        `;
        lucide.createIcons();
        document.getElementById('btn-retry-fetch').addEventListener('click', () => {
            fetchReleaseNotes(true);
        });
    }

    // ==========================================
    // CARD ACTIONS (COPY & TWEET)
    // ==========================================
    function attachCardActionListeners() {
        // Copy Link
        document.querySelectorAll('.btn-card-action-copy').forEach(button => {
            button.addEventListener('click', (e) => {
                const link = button.dataset.link;
                copyToClipboard(link, '📋 Link copied to clipboard!');
            });
        });

        // Copy Text
        document.querySelectorAll('.btn-card-action-copy-text').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = button.dataset.id;
                const update = releaseUpdates.find(up => up.id === id);
                if (update) {
                    copyToClipboard(update.text_content, '📋 Content copied to clipboard!');
                }
            });
        });

        // Open Tweet Modal
        document.querySelectorAll('.btn-card-action-tweet').forEach(button => {
            button.addEventListener('click', (e) => {
                const id = button.dataset.id;
                const update = releaseUpdates.find(up => up.id === id);
                if (update) {
                    openTweetModal(update);
                }
            });
        });
    }

    function copyToClipboard(text, successMessage = '📋 Copied to clipboard!') {
        navigator.clipboard.writeText(text).then(() => {
            showToast(successMessage);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            // Fallback for older browsers
            const textArea = document.createElement("textarea");
            textArea.value = text;
            textArea.style.position = "fixed";  // Avoid scrolling to bottom
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            try {
                document.execCommand('copy');
                showToast(successMessage);
            } catch (err) {
                showToast('⚠️ Copy failed, please copy manually.');
            }
            document.body.removeChild(textArea);
        });
    }

    function showToast(message, isError = false) {
        toastMessage.textContent = message;
        
        const icon = toast.querySelector('.toast-icon');
        if (isError) {
            icon.setAttribute('data-lucide', 'alert-triangle');
            icon.style.color = 'var(--cat-issue)';
            toast.style.borderColor = 'rgba(239, 68, 68, 0.3)';
        } else {
            icon.setAttribute('data-lucide', 'check-circle');
            icon.style.color = 'var(--cat-fixed)';
            toast.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        }
        lucide.createIcons();

        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // ==========================================
    // TWEET MODAL LOGIC
    // ==========================================
    function openTweetModal(update) {
        activeTweetUpdate = update;
        
        // Reset modal active tone to Standard
        activeTone = 'standard';
        toneSelector.querySelectorAll('.tone-pill').forEach(p => {
            p.classList.remove('active');
            if (p.dataset.tone === 'standard') p.classList.add('active');
        });

        // Populate preview panel
        previewBadge.className = `badge badge-${update.category.toLowerCase()}`;
        previewBadge.textContent = update.category;
        previewDate.textContent = update.date;
        previewText.textContent = update.text_content;

        // Generate default tweet text
        generateTweetContent();

        // Show modal
        tweetModal.classList.add('open');
        document.body.style.overflow = 'hidden'; // Lock background scrolling
        
        // Focus text area
        setTimeout(() => {
            tweetTextarea.focus();
            tweetTextarea.setSelectionRange(tweetTextarea.value.length, tweetTextarea.value.length);
        }, 100);
    }

    function closeModal() {
        tweetModal.classList.remove('open');
        document.body.style.overflow = ''; // Restore scroll
        activeTweetUpdate = null;
    }

    function generateTweetContent() {
        if (!activeTweetUpdate) return;
        
        const date = activeTweetUpdate.date;
        const category = activeTweetUpdate.category;
        const text = activeTweetUpdate.text_content;
        const link = activeTweetUpdate.link;

        let tweetText = '';
        
        // Define base tags and links
        const linkStr = `\n\nDetails: ${link}`;
        const tags = ` #BigQuery #GoogleCloud`;
        
        // Calculate max description length based on tone format overhead
        // 280 chars max. URLs take 23.
        // Let's create beautiful pre-composed options:
        switch (activeTone) {
            case 'excited':
                tweetText = `🚀 New BigQuery Update (${date})!\n\n[${category}] ${truncateText(text, 140)}\n\nDetails: ${link}${tags}`;
                break;
                
            case 'technical':
                tweetText = `BigQuery Release (${date}) | ${category.toUpperCase()}\n\n⚙️ ${truncateText(text, 140)}\n\nInfo: ${link} #DataOps`;
                break;
                
            case 'short':
                tweetText = `BigQuery [${category}]: ${truncateText(text, 170)} ${link} #BigQuery`;
                break;
                
            case 'standard':
            default:
                tweetText = `Google BigQuery Update (${date}):\n\n[${category}] ${truncateText(text, 145)}\n\nRead more: ${link}${tags}`;
                break;
        }

        tweetTextarea.value = tweetText;
        updateCharacterCount();
    }

    function truncateText(str, maxLength) {
        if (str.length <= maxLength) return str;
        // Try to truncate at a space
        const sub = str.slice(0, maxLength);
        const lastSpace = sub.lastIndexOf(' ');
        if (lastSpace > maxLength * 0.7) {
            return sub.slice(0, lastSpace) + '...';
        }
        return sub + '...';
    }

    function updateCharacterCount() {
        const text = tweetTextarea.value;
        
        // Twitter/X calculates URLs as exactly 23 characters.
        // Let's implement X's actual counting algorithm for a premium feel!
        // We find all http/https links in the text, subtract their characters, and add 23 per link.
        const urlRegex = /https?:\/\/[^\s]+/g;
        const urls = text.match(urlRegex) || [];
        
        let urlCharsCount = 0;
        urls.forEach(url => {
            urlCharsCount += url.length;
        });
        
        const lengthWithoutUrls = text.length - urlCharsCount;
        const totalXLength = lengthWithoutUrls + (urls.length * 23);
        
        charCounter.textContent = `${totalXLength} / 280`;

        // Style helper based on limits
        charCounter.classList.remove('warning', 'danger');
        btnPostTweet.disabled = false;

        if (totalXLength > 280) {
            charCounter.classList.add('danger');
            btnPostTweet.disabled = true;
        } else if (totalXLength > 255) {
            charCounter.classList.add('warning');
        }
    }

    function exportToCSV() {
        if (!releaseUpdates.length) {
            showToast('⚠️ No data to export.', true);
            return;
        }

        // We will export the currently filtered list to match what the user sees
        let filtered = releaseUpdates.filter(update => {
            const matchesCategory = activeFilter === 'all' || update.category === activeFilter;
            
            const matchesSearch = !searchQuery || 
                update.category.toLowerCase().includes(searchQuery) ||
                update.date.toLowerCase().includes(searchQuery) ||
                update.text_content.toLowerCase().includes(searchQuery);
                
            return matchesCategory && matchesSearch;
        });

        if (!filtered.length) {
            showToast('⚠️ No matching updates to export.', true);
            return;
        }

        // Construct CSV
        const headers = ['Date', 'Category', 'Release Note', 'Link'];
        const csvRows = [];
        
        // Add headers row
        csvRows.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','));
        
        // Add value rows
        filtered.forEach(row => {
            const values = [
                row.date,
                row.category,
                row.text_content,
                row.link
            ];
            csvRows.push(values.map(v => `"${(v || '').replace(/"/g, '""')}"`).join(','));
        });

        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.setAttribute('href', url);
        
        const filterSuffix = activeFilter !== 'all' ? `_${activeFilter.toLowerCase()}` : '';
        link.setAttribute('download', `bigquery_release_notes${filterSuffix}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast('📊 Exported to CSV successfully!');
    }
});
