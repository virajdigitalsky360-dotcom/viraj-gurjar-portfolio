(() => {
  'use strict';
  const root = document.getElementById('project-detail');
  document.getElementById('year').textContent = new Date().getFullYear();
  const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const safeHttps = (value) => {
    try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url : null; } catch { return null; }
  };
  const config = window.SUPABASE_CONFIG || {};
  if (!config.url || !config.anonKey || !window.supabase) {
    root.innerHTML = '<div class="not-found">Portfolio database is not configured yet.</div>';
    return;
  }
  const db = window.supabase.createClient(config.url, config.anonKey);
  const id = new URLSearchParams(location.search).get('id');
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    root.innerHTML = '<div class="not-found">Project not found. <a href="index.html#work">Return to the portfolio ↗</a></div>';
    return;
  }
  function projectMedia(project) {
    const mediaUrl = safeHttps(project.video_url || '');
    if (mediaUrl) {
      const host = mediaUrl.hostname.toLowerCase();
      let videoId = '';
      if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) {
        videoId = mediaUrl.searchParams.get('v') || mediaUrl.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/)?.[1] || '';
      } else if (host === 'youtu.be') videoId = mediaUrl.pathname.slice(1).split('/')[0];
      if (/^[\w-]{11}$/.test(videoId)) {
        return `<iframe src="https://www.youtube-nocookie.com/embed/${videoId}" title="${escapeHtml(project.title)} video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
      }
      if (['instagram.com', 'www.instagram.com', 'm.instagram.com'].includes(host)) {
        const thumb = safeHttps(project.thumbnail_url || '');
        const code = mediaUrl.pathname.match(/\/(?:p|reel|tv)\/([\w-]+)/)?.[1];
        if (!thumb && code) return `<iframe class="ig-full" src="https://www.instagram.com/p/${code}/embed/" title="${escapeHtml(project.title)} Instagram video" allow="encrypted-media" allowfullscreen></iframe>`;
        return `<a class="external-video" href="${escapeHtml(mediaUrl.href)}" target="_blank" rel="noopener noreferrer">${thumb ? `<img src="${escapeHtml(thumb.href)}" alt="${escapeHtml(project.title)} preview">` : ''}<span>OPEN INSTAGRAM VIDEO ↗</span></a>`;
      }
      if (/\.(mp4|webm|ogg)$/i.test(mediaUrl.pathname)) {
        const poster = safeHttps(project.thumbnail_url || '');
        return `<video src="${escapeHtml(mediaUrl.href)}"${poster ? ` poster="${escapeHtml(poster.href)}"` : ''} controls playsinline preload="metadata">Your browser does not support video playback.</video>`;
      }
      return `<a class="external-video" href="${escapeHtml(mediaUrl.href)}" target="_blank" rel="noopener noreferrer"><span>WATCH PROJECT ↗</span></a>`;
    }
    const thumbnail = safeHttps(project.thumbnail_url || '');
    return thumbnail ? `<img src="${escapeHtml(thumbnail.href)}" alt="${escapeHtml(project.title)} preview">` : '<div class="not-found">A video preview will be added soon.</div>';
  }

  db.from('projects').select('id,title,description,category,video_url,thumbnail_url,external_url,published').eq('id', id).eq('published', true).maybeSingle().then(({ data, error }) => {
    if (error || !data) {
      root.innerHTML = '<div class="not-found">This project is unavailable. <a href="index.html#work">Browse all work ↗</a></div>';
      if (error) console.error('Project detail request failed:', error);
      return;
    }
    document.title = `${data.title} — Viraj Gurjar`;
    const category = ({ reel: 'INSTAGRAM REEL', youtube: 'YOUTUBE', client: 'CLIENT PROJECT', featured: 'FEATURED' })[data.category] || 'PROJECT';
    const external = safeHttps(data.external_url || '');
    root.innerHTML = `<div class="detail-heading"><span class="eyebrow">${category} / PROJECT</span><h1>${escapeHtml(data.title)}</h1><p>${escapeHtml(data.description || '')}</p></div><div class="detail-media">${projectMedia(data)}</div><div class="detail-meta"><span>${category}</span><span>VIRAJ GURJAR · VIDEO EDITOR</span></div>${data.description ? `<p class="detail-description">${escapeHtml(data.description)}</p>` : ''}${external ? `<p><a class="nav-cta" href="${escapeHtml(external.href)}" target="_blank" rel="noopener noreferrer">VIEW ORIGINAL ↗</a></p>` : ''}`;
  }).catch((error) => {
    root.innerHTML = '<div class="not-found">Project details could not be loaded. <a href="index.html#work">Return to the portfolio ↗</a></div>';
    console.error('Project detail request failed:', error);
  });
})();
