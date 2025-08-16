// DOM Elements
const videoUrlInput = document.getElementById('videoUrl');
const downloadBtn = document.getElementById('downloadBtn');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const videoInfoSection = document.getElementById('videoInfoSection');
const videoPlayerSection = document.getElementById('videoPlayerSection');

// Video info elements
const videoThumbnail = document.getElementById('videoThumbnail');
const videoTitle = document.getElementById('videoTitle');
const videoUploader = document.getElementById('videoUploader');
const videoDuration = document.getElementById('videoDuration');
const videoViews = document.getElementById('videoViews');
const formatSelect = document.getElementById('formatSelect');
const playBtn = document.getElementById('playBtn');
const confirmDownloadBtn = document.getElementById('confirmDownloadBtn');

// Video player elements
const videoPlayer = document.getElementById('videoPlayer');
const closePlayerBtn = document.getElementById('closePlayerBtn');

// Global variables
let currentVideoInfo = null;
let currentDownloadedFile = null;

// Event Listeners
downloadBtn.addEventListener('click', handleDownload);
playBtn.addEventListener('click', handlePlay);
confirmDownloadBtn.addEventListener('click', handleConfirmDownload);
closePlayerBtn.addEventListener('click', closeVideoPlayer);

// Handle Enter key in URL input
videoUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleDownload();
    }
});

// Main download handler
async function handleDownload() {
    const url = videoUrlInput.value.trim();
    
    if (!url) {
        showError('Please enter a video URL');
        return;
    }
    
    if (!isValidUrl(url)) {
        showError('Please enter a valid URL');
        return;
    }
    
    showLoading();
    hideError();
    hideVideoInfo();
    hideVideoPlayer();
    
    try {
        // Get video information
        const response = await fetch('/api/video/info', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url: url })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to get video information');
        }
        
        currentVideoInfo = data;
        displayVideoInfo(data);
        hideLoading();
        
    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'Failed to process video URL');
        hideLoading();
    }
}

// Handle video playback
async function handlePlay() {
    if (!currentVideoInfo) return;
    
    showLoading();
    
    try {
        // Download video for streaming
        const response = await fetch('/api/video/download', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                url: videoUrlInput.value.trim(),
                format_id: formatSelect.value 
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to download video');
        }
        
        currentDownloadedFile = data.filename;
        
        // Set video source and show player
        const streamUrl = `/api/video/stream/${data.filename}`;
        videoPlayer.src = streamUrl;
        
        showVideoPlayer();
        hideLoading();
        
    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'Failed to load video for playback');
        hideLoading();
    }
}

// Handle download confirmation
async function handleConfirmDownload() {
    if (!currentVideoInfo) return;
    
    showLoading();
    
    try {
        const response = await fetch('/api/video/download', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                url: videoUrlInput.value.trim(),
                format_id: formatSelect.value 
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to download video');
        }
        
        // Trigger download
        const downloadUrl = data.download_url;
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = data.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        hideLoading();
        showSuccess('Video downloaded successfully!');
        
    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'Failed to download video');
        hideLoading();
    }
}

// Display video information
function displayVideoInfo(info) {
    videoTitle.textContent = info.title;
    videoUploader.textContent = `By: ${info.uploader}`;
    videoDuration.textContent = formatDuration(info.duration);
    videoViews.textContent = formatViews(info.view_count);
    
    if (info.thumbnail) {
        videoThumbnail.src = info.thumbnail;
        videoThumbnail.alt = info.title;
    }
    
    // Populate format options
    formatSelect.innerHTML = '<option value="best">Best Quality</option>';
    if (info.formats && info.formats.length > 0) {
        info.formats.forEach(format => {
            if (format.quality && format.quality !== 'Unknown') {
                const option = document.createElement('option');
                option.value = format.format_id;
                option.textContent = `${format.quality}p (${format.ext.toUpperCase()})`;
                formatSelect.appendChild(option);
            }
        });
    }
    
    showVideoInfo();
}

// Utility functions
function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function formatDuration(seconds) {
    if (!seconds) return 'Unknown';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
}

function formatViews(views) {
    if (!views) return 'Unknown views';
    
    if (views >= 1000000) {
        return `${(views / 1000000).toFixed(1)}M views`;
    } else if (views >= 1000) {
        return `${(views / 1000).toFixed(1)}K views`;
    } else {
        return `${views} views`;
    }
}

// UI State Management
function showLoading() {
    loadingState.classList.remove('hidden');
}

function hideLoading() {
    loadingState.classList.add('hidden');
}

function showError(message) {
    errorMessage.textContent = message;
    errorState.classList.remove('hidden');
}

function hideError() {
    errorState.classList.add('hidden');
}

function showVideoInfo() {
    videoInfoSection.classList.remove('hidden');
}

function hideVideoInfo() {
    videoInfoSection.classList.add('hidden');
}

function showVideoPlayer() {
    videoPlayerSection.classList.remove('hidden');
    videoPlayer.scrollIntoView({ behavior: 'smooth' });
}

function hideVideoPlayer() {
    videoPlayerSection.classList.add('hidden');
    videoPlayer.pause();
    videoPlayer.src = '';
}

function closeVideoPlayer() {
    hideVideoPlayer();
}

function showSuccess(message) {
    // Create a temporary success message
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <p>${message}</p>
    `;
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(0, 255, 0, 0.1);
        border: 1px solid rgba(0, 255, 0, 0.3);
        border-radius: 10px;
        padding: 15px 20px;
        color: #00ff00;
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 10px;
    `;
    
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        document.body.removeChild(successDiv);
    }, 3000);
}

