(() => {
  'use strict';
  const config = window.SUPABASE_CONFIG || {};
  const db = config.url && config.anonKey && window.supabase ? window.supabase.createClient(config.url, config.anonKey) : null;
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const httpsUrl = (value) => {
    if (!value) return '';
    try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; } catch { return ''; }
  };
  const defaults = {
    about: 'I’m Viraj Gurjar, a video editor who believes the best edits don’t call attention to themselves — they make you forget you’re watching an edit at all. I work across social, YouTube and brand storytelling, bringing a thoughtful eye to every frame.',
    skills: ['Story-driven editing', 'Short-form & social', 'Color grading', 'Sound design'],
    tools: ['PREMIERE PRO', 'AFTER EFFECTS', 'DAVINCI RESOLVE'], email: '', instagram: '', youtube: '', linkedin: '', location: 'Ahmedabad, India', education: [], experience: [], languages: []
  };
  let hasUploadedPhoto = false;
  const showPhoto = (src) => {
    $('#profile-photo').src = src;
    const about = $('#about-photo');
    if (!about) return;
    about.onload = () => { about.hidden = false; about.previousElementSibling.hidden = true; };
    about.src = src;
  };
  $('#year').textContent = new Date().getFullYear();
  const menu = $('.menu-toggle');
  menu.addEventListener('click', () => {
    const isOpen = $('.main-nav').classList.toggle('open');
    menu.setAttribute('aria-expanded', String(isOpen));
    menu.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });
  document.querySelectorAll('.main-nav a').forEach((link) => link.addEventListener('click', () => {
    $('.main-nav').classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open navigation');
  }));
  const toast = (message) => {
    const node = $('#site-toast'); node.textContent = message; node.classList.add('show');
    window.setTimeout(() => node.classList.remove('show'), 3200);
  };

  function youtubeThumbnail(value) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase().replace(/^www\./, '');
      let id = '';
      if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
      else if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] || '';
      }
      return /^[\w-]{11}$/.test(id) ? 'https://img.youtube.com/vi/' + id + '/hqdefault.jpg' : '';
    } catch { return ''; }
  }

  function instagramEmbed(value) {
    try {
      const url = new URL(value);
      if (!['instagram.com', 'www.instagram.com', 'm.instagram.com'].includes(url.hostname.toLowerCase())) return '';
      const code = url.pathname.match(/\/(?:p|reel|tv)\/([\w-]+)/)?.[1];
      return code ? 'https://www.instagram.com/p/' + code + '/embed/' : '';
    } catch { return ''; }
  }

  function projectCard(project) {
    const imageUrl = httpsUrl(project.thumbnail_url) || youtubeThumbnail(project.video_url || '');
    const embed = imageUrl ? '' : instagramEmbed(project.video_url || '');
    const image = embed
      ? `<iframe class="ig-thumb" src="${escapeHtml(embed)}" title="${escapeHtml(project.title)} Instagram preview" loading="lazy" scrolling="no" tabindex="-1"></iframe>`
      : imageUrl
      ? `<img loading="lazy" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(project.title)} project preview" onerror="this.onerror=null;this.src='https://img.youtube.com/vi/${youtubeThumbnail(project.video_url || '').split('/').slice(-2,-1)[0] || ''}/mqdefault.jpg';">`
      : '<div class="thumb-fallback" aria-hidden="true"></div>';
    const type = ({ reel: 'REEL · 9:16', youtube: 'YOUTUBE · 16:9', client: 'CLIENT FILM', featured: 'FEATURED' })[project.category] || 'PROJECT';
    return `<a class="project-card" href="project.html?id=${encodeURIComponent(project.id)}"><div class="project-thumb">${image}<span class="project-type">${type}</span><span class="project-play" aria-hidden="true">↗</span></div><div class="project-info"><div><h3>${escapeHtml(project.title)}</h3><p>${escapeHtml(project.description || 'A story shaped with intention.')}</p></div><span class="project-arrow" aria-hidden="true">↗</span></div></a>`;
  }
  function categoryLink(project) {
    return `<a class="format-project-link" href="project.html?id=${encodeURIComponent(project.id)}"><span>${escapeHtml(project.title)}</span><span aria-hidden="true">↗</span></a>`;
  }
  function renderProjects(rows) {
    const published = rows.filter((project) => project.published);
    const featured = published.filter((project) => ['featured', 'client', 'youtube'].includes(project.category) || (project.category === 'reel' && (httpsUrl(project.thumbnail_url) || instagramEmbed(project.video_url || ''))));
    $('#featured-projects').innerHTML = featured.map(projectCard).join('');
    $('#project-empty').hidden = featured.length > 0;
    const reels = published.filter((project) => project.category === 'reel');
    const youtube = published.filter((project) => project.category === 'youtube');
    const clients = published.filter((project) => project.category === 'client');
    $('#reels-list').innerHTML = reels.length ? reels.map(categoryLink).join('') : '<span class="format-empty">New reels coming soon.</span>';
    $('#youtube-list').innerHTML = youtube.length ? youtube.map(categoryLink).join('') : '<span class="format-empty">New videos coming soon.</span>';
    $('#client-list').innerHTML = clients.length ? clients.map(categoryLink).join('') : '<a class="format-project-link" href="#contact"><span>Let’s make your next film.</span><span aria-hidden="true">↗</span></a>';
  }
  function renderSettings(settings) {
    const data = { ...defaults, ...(settings || {}) };
    $('#about-text').textContent = data.about || defaults.about;
    const portrait = $('#profile-photo');
    const profileImageUrl = httpsUrl(data.profile_image_url);
    if (portrait && profileImageUrl) { hasUploadedPhoto = true; showPhoto(profileImageUrl); }
    const email = String(data.email || '').trim();
    const emailLink = $('#contact-email');
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      emailLink.href = `mailto:${encodeURIComponent(email)}`;
      emailLink.textContent = 'START A CONVERSATION';
      emailLink.onclick = null;
    } else {
      emailLink.href = '#contact';
      emailLink.textContent = 'GET IN TOUCH';
      emailLink.onclick = (event) => { event.preventDefault(); toast('Contact details are being updated. Please check back soon.'); };
    }
    const socialLinks = [['INSTAGRAM', data.instagram], ['YOUTUBE', data.youtube], ['LINKEDIN', data.linkedin]]
      .map(([label, url]) => [label, httpsUrl(url)]).filter(([, url]) => url);
    $('#social-links').innerHTML = socialLinks.length
      ? socialLinks.map(([label, url]) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')
      : '<span class="social-placeholder">SOCIAL LINKS COMING SOON</span>';
    if (Array.isArray(data.skills) && data.skills.length) {
      $('#skill-list').innerHTML = data.skills.map((skill, index) => `<div class="skill-row"><span>${String(index + 1).padStart(2, '0')}</span><b>${escapeHtml(skill)}</b><i aria-hidden="true">↗</i></div>`).join('');
    }
    if (Array.isArray(data.tools) && data.tools.length) {
      $('#tools-list').innerHTML = data.tools.map((tool, index) => `${index ? '<i aria-hidden="true">✳</i>' : ''}<span>${escapeHtml(tool)}</span>`).join('');
    }
    const education = Array.isArray(data.education) ? data.education : [];
    $('#education-list').innerHTML = education.length ? education.map(item => `<article class="journey-item"><span>${escapeHtml(item.year || '')}</span><div><h3>${escapeHtml(item.qualification || '')}</h3><p>${escapeHtml(item.institution || '')}</p></div></article>`).join('') : '<p class="journey-empty">Education details coming soon.</p>';
    const experience = Array.isArray(data.experience) ? data.experience : [];
    $('#experience-list').innerHTML = experience.length ? experience.map(item => `<article class="journey-item"><span>${escapeHtml(item.period || '')}</span><div><h3>${escapeHtml(item.role || '')}</h3><p>${escapeHtml(item.company || '')}</p></div></article>`).join('') : '<p class="journey-empty">Experience details coming soon.</p>';
    const languages = Array.isArray(data.languages) ? data.languages : [];
    $('#language-list').innerHTML = languages.length ? languages.map(language => `<span>${escapeHtml(language)}</span>`).join('') : '<span>Languages to be added</span>';
    if (data.location) $('.hero-topline .eyebrow:last-child').textContent = `${String(data.location).toUpperCase()} · AVAILABLE WORLDWIDE`;
  }

  const profilePhoto = $('#profile-photo');
  if (profilePhoto) {
    fetch('assets/viraj-profile.jpg.b64').then(response => { if (!response.ok) throw new Error('Profile image could not be loaded'); return response.text(); }).then(encoded => { const clean = encoded.trim(); if (/^[A-Za-z0-9+/=]+$/.test(clean)) if (!hasUploadedPhoto) showPhoto('data:image/jpeg;base64,' + clean); }).catch(error => console.error('Profile image load failed:', error));
  }

  renderSettings(null);
  renderProjects([]);
  if (!db) {
    $('#project-empty').hidden = false;
    $('#project-empty p').textContent = 'Portfolio database is not configured.';
    $('#project-empty > span:last-child').textContent = 'ADD THE SUPABASE URL AND PUBLISHABLE KEY TO ASSETS/CONFIG.JS.';
    return;
  }
  Promise.all([
    db.from('portfolio_settings').select('content').eq('id', 'main').maybeSingle(),
    db.from('projects').select('id,title,description,category,video_url,thumbnail_url,published,sort_order,created_at').eq('published', true).order('sort_order').order('created_at', { ascending: false })
  ]).then(([settingsResult, projectResult]) => {
    if (settingsResult.error) console.error('Public portfolio settings could not be loaded:', settingsResult.error);
    else if (settingsResult.data) renderSettings(settingsResult.data.content);
    if (projectResult.error) {
      console.error('Published projects could not be loaded:', projectResult.error);
      $('#project-empty').hidden = false;
      $('#project-empty p').textContent = 'Projects could not be loaded right now.';
      $('#project-empty > span:last-child').textContent = 'PLEASE TRY AGAIN LATER.';
      return;
    }
    renderProjects(projectResult.data || []);
  }).catch((error) => {
    console.error('Portfolio data request failed:', error);
    $('#project-empty').hidden = false;
    $('#project-empty p').textContent = 'Portfolio data is temporarily unavailable.';
    $('#project-empty > span:last-child').textContent = 'PLEASE TRY AGAIN LATER.';
  });
})();
