let mediaData = null;

async function loadJSON() {
  try {
    const response = await fetch('./metadata/media-sort.json');
    mediaData = await response.json();
    loadMediaData();
  } catch (error) {
    console.error('Failed to load media data:', error);
    if (container) {
      container.innerHTML = '<div class="loading">Error loading posts. Please refresh.</div>';
    }
  }
}

let mediaItems = [];
let currentId = '44293';
let isUnmuted = false;
let allVideos = [];
let hiddenIds = ['44300', '44304'];
let observer = null;

const container = document.getElementById('postsContainer');
const idDisplay = document.getElementById('idDisplay');

function getItemById(id) {
  return mediaItems.find(item => String(item.id) === String(id));
}

function loadLikes(id) {
  const key = `stem_likes_${id}`;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      const data = JSON.parse(stored);
      return { count: data.count || 0, liked: data.liked || false };
    } catch (e) {}
  }
  return { count: 0, liked: false };
}

function saveLikes(id, count, liked) {
  const key = `stem_likes_${id}`;
  localStorage.setItem(key, JSON.stringify({ count, liked }));
}

function updateAllVideosMute() {
  allVideos = document.querySelectorAll('.media-wrapper video');
  allVideos.forEach(video => {
    video.muted = !isUnmuted;
  });
}

// Shuffle function using Fisher-Yates algorithm
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

window.downloadMedia = function(path) {
  const link = document.createElement('a');
  link.href = path;
  link.download = path.split('/').pop();
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

window.sharePost = function(id) {
  const url = `${window.location.origin}${window.location.pathname}?view=${String(id).padStart(5, '0')}`;
  if (navigator.share) {
    navigator.share({ title: 'WSS Robotics Club', url: url });
  } else {
    navigator.clipboard.writeText(url).then(() => {
      const btn = document.querySelector(`.post[data-id="${id}"] .share`);
      if (btn) {
        const originalText = btn.textContent;
        btn.textContent = '✓ Copied!';
        setTimeout(() => btn.textContent = originalText, 2000);
      }
    }).catch(() => {
      prompt('Copy this URL:', url);
    });
  }
};

window.toggleUnmute = function() {
  isUnmuted = !isUnmuted;
  updateAllVideosMute();
  document.querySelectorAll('.unmute-btn').forEach(btn => {
    btn.classList.toggle('unmuted', isUnmuted);
    const svg = btn.querySelector('svg');
    if (isUnmuted) {
      btn.innerHTML = `
        <svg viewBox="0 0 24 24">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/>
          <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
        </svg>
        Unmuted
      `;
    } else {
      btn.innerHTML = `
        <svg viewBox="0 0 24 24">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/>
          <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
          <line x1="3" y1="3" x2="21" y2="21"/>
        </svg>
        Unmute
      `;
    }
  });
  if (isUnmuted) {
    const activePost = document.querySelector(`.post[data-id="${currentId}"]`);
    if (activePost) {
      const video = activePost.querySelector('video');
      if (video) {
        video.play().catch(() => {});
      }
    }
  }
};

function updateUrl(id) {
  const newUrl = `${window.location.origin}${window.location.pathname}?view=${String(id).padStart(5, '0')}`;
  window.history.pushState({ id: String(id) }, '', newUrl);
  if (idDisplay) {
    idDisplay.textContent = `#${String(id).padStart(5, '0')}`;
  }
}

function createPostHTML(item) {
  const path = item.path || '';
  const isVideo = path.endsWith('.mp4') || path.endsWith('.MP4');
  const isImage = path.endsWith('.jpg') || path.endsWith('.png') || path.endsWith('.jpeg') || path.endsWith('.JPG') || path.endsWith('.PNG');
  const displayId = String(item.id || '00000').padStart(5, '0');
  const iconPath = item.icon || '';
  const state = loadLikes(item.id);

  let mediaHTML = '';
  if (isVideo) {
    mediaHTML = `
      <video playsinline preload="metadata" muted="${!isUnmuted}" style="width:100%;max-height:80vh;object-fit:contain;background:#000;">
        <source src="${path}" type="video/mp4">
      </video>
    `;
  } else if (isImage) {
    mediaHTML = `<img src="${path}" alt="${item.title || 'Media'}" style="width:100%;max-height:80vh;object-fit:contain;background:#000000;" loading="lazy">`;
  } else {
    mediaHTML = `<div class="loading" style="padding:40px;">📁 ${path}</div>`;
  }

  const iconHTML = iconPath ? `<img src="${iconPath}" class="icon-badge" alt="icon">` : '';

  return `
    <div class="post" data-id="${item.id}" data-path="${path}" data-video="${isVideo}">
      <div class="post-header">
        <div class="user-info">
          <div class="avatar">${iconPath ? `<img src="${iconPath}" alt="icon" style="width:100%;height:100%;object-fit:contain;border-radius:50%;">` : '⚡'}</div>
          <span class="username">WSS Robotics Club</span>
        </div>
        <span class="post-id">#${displayId}</span>
      </div>

      <div class="media-wrapper">
        ${mediaHTML}
      </div>

      <div class="post-actions">
        <button class="like-btn ${state.liked ? 'liked' : ''}" data-id="${item.id}">
          <svg viewBox="0 0 24 24">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span class="like-count">${state.count}</span>
        </button>

        <button class="action-btn download" onclick="downloadMedia('${path}')">
          <svg viewBox="0 0 24 24">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download
        </button>

        <button class="action-btn share" onclick="sharePost('${item.id}')">
          <svg viewBox="0 0 24 24">
            <circle cx="18" cy="5" r="3"/>
            <circle cx="6" cy="12" r="3"/>
            <circle cx="18" cy="19" r="3"/>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
          </svg>
          Share
        </button>
      </div>

      <div class="unmute-section">
        <button class="unmute-btn ${isUnmuted ? 'unmuted' : ''}" onclick="toggleUnmute()">
          <svg viewBox="0 0 24 24">
            ${isUnmuted ? 
              '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>' :
              '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/><line x1="3" y1="3" x2="21" y2="21"/>'
            }
          </svg>
          ${isUnmuted ? 'Unmuted' : 'Unmute'}
        </button>
      </div>

      <div class="post-body">
        <div class="post-title">${item.title || 'Untitled'}</div>
        <div class="post-desc">${item.description || 'No description'}</div>
      </div>

      <div class="post-meta">
        ${iconHTML}
        <span>#${displayId}</span>
      </div>
    </div>
  `;
}

function renderPosts() {
  if (mediaItems.length === 0) {
    container.innerHTML = '<div class="loading">No posts available</div>';
    return;
  }

  let html = '';
  mediaItems.forEach(item => {
    html += createPostHTML(item);
  });

  container.innerHTML = html;
  if (idDisplay) {
    idDisplay.textContent = `#${String(currentId).padStart(5, '0')}`;
  }

  allVideos = document.querySelectorAll('.media-wrapper video');
  updateAllVideosMute();

  document.querySelectorAll('.like-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = this.dataset.id;
      const state = loadLikes(id);
      const newLiked = !state.liked;
      let newCount = state.count;
      if (newLiked) {
        newCount += 1;
      } else {
        newCount = Math.max(0, newCount - 1);
      }
      saveLikes(id, newCount, newLiked);
      const countSpan = this.querySelector('.like-count');
      countSpan.textContent = newCount;
      if (newLiked) {
        this.classList.add('liked');
      } else {
        this.classList.remove('liked');
      }
    });
  });

  document.querySelectorAll('.media-wrapper video').forEach(video => {
    video.addEventListener('error', function() {
      this.style.display = 'none';
      const wrapper = this.parentElement;
      const errorDiv = document.createElement('div');
      errorDiv.className = 'loading';
      errorDiv.style.padding = '40px';
      errorDiv.textContent = '⚠️ Video unavailable';
      wrapper.appendChild(errorDiv);
    });
  });

  setTimeout(() => {
    const activePost = document.querySelector(`.post[data-id="${currentId}"]`);
    if (activePost) {
      const video = activePost.querySelector('video');
      if (video) {
        video.play().catch(() => {});
      }
    }
  }, 300);

  if (observer) {
    document.querySelectorAll('.post').forEach(post => {
      observer.observe(post);
    });
  }
}

function loadMediaData() {
  mediaItems = mediaData.media || [];
  mediaItems = mediaItems.filter(item => !hiddenIds.includes(String(item.id)));

  // Shuffle the media items for random order
  mediaItems = shuffleArray(mediaItems);

  if (mediaItems.length === 0) {
    if (container) {
      container.innerHTML = '<div class="loading">No posts found</div>';
    }
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const viewParam = urlParams.get('view');
  let startId = viewParam ? viewParam.padStart(5, '0') : '44293';

  if (hiddenIds.includes(startId)) {
    startId = String(mediaItems[0].id);
  }

  let startItem = getItemById(startId);
  if (!startItem && mediaItems.length > 0) {
    startItem = mediaItems[0];
    startId = String(startItem.id);
  }

  if (startItem) {
    currentId = String(startItem.id);
    renderPosts();
    updateUrl(currentId);
  }
}

if ('IntersectionObserver' in window) {
  observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const post = entry.target;
      const postId = post.dataset.id;
      if (!postId) return;

      const video = post.querySelector('video');

      if (entry.isIntersecting) {
        if (video) {
          video.play().catch(() => {});
        }
        if (String(postId) !== String(currentId)) {
          currentId = String(postId);
          updateUrl(currentId);
        }
      } else {
        if (video) {
          video.pause();
        }
      }
    });
  }, {
    threshold: 0.6,
    rootMargin: '0px'
  });
}

let touchStartX = 0;
let touchStartY = 0;
let isSwiping = false;

document.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
  isSwiping = true;
}, { passive: true });

document.addEventListener('touchmove', (e) => {
  if (!isSwiping) return;
  const touchEndX = e.changedTouches[0].screenX;
  const touchEndY = e.changedTouches[0].screenY;
  const diffX = touchStartX - touchEndX;
  const diffY = touchStartY - touchEndY;

  if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
    e.preventDefault();
    const currentIndex = mediaItems.findIndex(i => String(i.id) === currentId);
    if (diffX > 0 && currentIndex < mediaItems.length - 1) {
      const nextItem = mediaItems[currentIndex + 1];
      if (nextItem) {
        currentId = String(nextItem.id);
        const nextPost = document.querySelector(`.post[data-id="${currentId}"]`);
        if (nextPost) {
          nextPost.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    } else if (diffX < 0 && currentIndex > 0) {
      const prevItem = mediaItems[currentIndex - 1];
      if (prevItem) {
        currentId = String(prevItem.id);
        const prevPost = document.querySelector(`.post[data-id="${currentId}"]`);
        if (prevPost) {
          prevPost.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }
    isSwiping = false;
  }
}, { passive: false });

document.addEventListener('touchend', () => {
  isSwiping = false;
}, { passive: true });

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault();
    const currentIndex = mediaItems.findIndex(i => String(i.id) === currentId);
    if (currentIndex < mediaItems.length - 1) {
      const nextItem = mediaItems[currentIndex + 1];
      if (nextItem) {
        currentId = String(nextItem.id);
        const nextPost = document.querySelector(`.post[data-id="${currentId}"]`);
        if (nextPost) {
          nextPost.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const currentIndex = mediaItems.findIndex(i => String(i.id) === currentId);
    if (currentIndex > 0) {
      const prevItem = mediaItems[currentIndex - 1];
      if (prevItem) {
        currentId = String(prevItem.id);
        const prevPost = document.querySelector(`.post[data-id="${currentId}"]`);
        if (prevPost) {
          prevPost.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }
  }
});

window.addEventListener('popstate', (event) => {
  const state = event.state;
  if (state && state.id) {
    const targetId = String(state.id);
    if (!hiddenIds.includes(targetId)) {
      const targetItem = getItemById(targetId);
      if (targetItem) {
        currentId = targetId;
        const targetPost = document.querySelector(`.post[data-id="${currentId}"]`);
        if (targetPost) {
          targetPost.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
      }
    }
  }
});

loadJSON();