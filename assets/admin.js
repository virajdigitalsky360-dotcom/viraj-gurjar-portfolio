(() => {
  'use strict';
  const config = window.SUPABASE_CONFIG || {};
  const setup = document.getElementById('setup-message');
  const login = document.getElementById('login-view');
  const dashboard = document.getElementById('dashboard');
  if (!config.url || !config.anonKey || !window.supabase) {
    setup.hidden = false;
    return;
  }

  const db = window.supabase.createClient(config.url, config.anonKey);
  const $ = (selector, root = document) => root.querySelector(selector);
  const formError = (selector, message = '') => { $(selector).textContent = message; };
  const notify = (message) => {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    window.setTimeout(() => toast.classList.remove('show'), 3000);
  };
  let projects = [];
  let authCheckId = 0;

  function showLogin(message = '') {
    dashboard.hidden = true;
    login.hidden = false;
    formError('#login-error', message);
  }

  async function checkSession() {
    const checkId = ++authCheckId;
    showLogin('Checking account access…');
    const submit = $('#login-form button[type="submit"]');
    submit.disabled = true;
    try {
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) {
        showLogin();
        return;
      }
      const { data: userData, error: userError } = await db.auth.getUser();
      if (userError) throw userError;
      if (checkId !== authCheckId) return;
      if (userData.user?.app_metadata?.role !== 'admin' || userData.user?.email?.toLowerCase() !== 'viraj.digitalsky360@gmail.com') {
        await db.auth.signOut();
        showLogin('This account is not authorized for the portfolio admin panel.');
        return;
      }
      login.hidden = true;
      dashboard.hidden = false;
      await loadDashboard();
    } catch (error) {
      if (checkId === authCheckId) showLogin('Could not verify access. Check your connection and Supabase configuration, then try again.');
      console.error('Admin session verification failed:', error);
    } finally {
      submit.disabled = false;
    }
  }

  $('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type="submit"]');
    const fields = new FormData(event.currentTarget);
    button.disabled = true;
    formError('#login-error');
    try {
      const { error } = await db.auth.signInWithPassword({
        email: String(fields.get('email')).trim(),
        password: String(fields.get('password'))
      });
      if (error) throw error;
      await checkSession();
    } catch (error) {
      formError('#login-error', 'Sign-in failed. Check your email and password, and confirm this user has the admin role.');
      console.error('Admin sign-in failed:', error);
    } finally {
      button.disabled = false;
    }
  });

  // Do not perform asynchronous Supabase calls inside the auth callback; defer session checks.
  db.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      ++authCheckId;
      showLogin();
    } else if (['SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED'].includes(event) && dashboard.hidden) {
      window.setTimeout(() => checkSession(), 0);
    }
  });

  $('#logout-button').addEventListener('click', async () => {
    const button = $('#logout-button');
    button.disabled = true;
    const { error } = await db.auth.signOut();
    button.disabled = false;
    if (error) notify('Could not sign out. Please try again.');
  });

  async function loadDashboard() {
    $('#project-rows').innerHTML = '<tr><td colspan="4">Loading projects…</td></tr>';
    const { data, error } = await db.from('projects').select('*').order('sort_order').order('created_at', { ascending: false });
    if (error) {
      projects = [];
      $('#project-rows').innerHTML = '<tr><td colspan="4">Could not load projects. Check the projects table and admin RLS policies.</td></tr>';
      notify('Project list failed to load.');
      console.error('Project list query failed:', error);
      return;
    }
    projects = data || [];
    $('#stat-total').textContent = projects.length;
    $('#stat-published').textContent = projects.filter((project) => project.published).length;
    $('#stat-drafts').textContent = projects.filter((project) => !project.published).length;
    renderProjects();

    const { data: settingsRow, error: settingsError } = await db.from('portfolio_settings').select('content').eq('id', 'main').maybeSingle();
    if (settingsError) {
      formError('#settings-error', 'Projects loaded, but site settings could not be read. Check portfolio_settings RLS permissions.');
      console.error('Portfolio settings query failed:', settingsError);
      return;
    }
    fillSettings(settingsRow?.content || {});
  }

  function renderProjects() {
    const body = $('#project-rows');
    if (!projects.length) {
      body.innerHTML = '<tr><td colspan="4">No projects yet. Add your first project.</td></tr>';
      return;
    }
    body.innerHTML = projects.map((project) => {
      const id = encodeURIComponent(project.id);
      const title = String(project.title || 'Untitled project').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
      return `<tr><td title="${title}">${title}</td><td>${project.category}</td><td class="${project.published ? 'status-published' : 'status-draft'}">${project.published ? 'PUBLISHED' : 'DRAFT'}</td><td><div class="row-actions"><button type="button" data-edit="${id}">EDIT</button><button type="button" class="delete" data-delete="${id}">DELETE</button></div></td></tr>`;
    }).join('');
    body.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openEdit(decodeURIComponent(button.dataset.edit))));
    body.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', () => deleteProject(decodeURIComponent(button.dataset.delete))));
  }

  function showPhotoPreview(url) {
    const preview = $('#profile-photo-preview');
    preview.hidden = !url;
    if (url) preview.src = url;
  }

  function fillSettings(settings) {
    const form = $('#settings-form');
    form.elements.about.value = settings.about || '';
    form.elements.profile_image_url.value = settings.profile_image_url || '';
    showPhotoPreview(settings.profile_image_url);
    form.elements.skills.value = Array.isArray(settings.skills) ? settings.skills.join('\n') : '';
    form.elements.tools.value = Array.isArray(settings.tools) ? settings.tools.join('\n') : '';
    const lines = (items, fields) => (Array.isArray(items) ? items : []).map(item => fields.map(field => item[field] || '').join(' | ')).join('\n');
    form.elements.education.value = lines(settings.education, ['year', 'qualification', 'institution']);
    form.elements.experience.value = lines(settings.experience, ['period', 'role', 'company']);
    form.elements.languages.value = Array.isArray(settings.languages) ? settings.languages.join('\n') : '';
    for (const key of ['email', 'instagram', 'youtube', 'linkedin', 'location']) form.elements[key].value = settings[key] || '';
  }

  function validHttpsOrEmpty(value, label) {
    if (!value) return;
    let parsed;
    try { parsed = new URL(value); } catch { throw new Error(`${label} must be a valid HTTPS URL.`); }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error(`${label} must be a secure HTTPS URL.`);
  }

  $('#settings-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    formError('#settings-error');
    $('#settings-success').textContent = '';
    button.disabled = true;
    try {
      const splitLines = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean);
      const profileFile = form.elements.profile_photo.files[0];
      let profileImageUrl = form.elements.profile_image_url.value.trim();
      if (profileFile) { const uploadedPhoto = await uploadMedia(profileFile); if (!uploadedPhoto.isImage) throw new Error('Profile photo must be an image file.'); profileImageUrl = uploadedPhoto.url; }
      for (const name of ['instagram', 'youtube', 'linkedin']) validHttpsOrEmpty(form.elements[name].value.trim(), name);
      const content = {
        about: form.elements.about.value.trim(),
        profile_image_url: profileImageUrl,
        skills: splitLines(form.elements.skills.value),
        tools: splitLines(form.elements.tools.value),
        education: form.elements.education.value.split('\n').map(line => line.split('|').map(part => part.trim())).filter(parts => parts.some(Boolean)).map(([year, qualification, institution]) => ({ year: year || '', qualification: qualification || '', institution: institution || '' })),
        experience: form.elements.experience.value.split('\n').map(line => line.split('|').map(part => part.trim())).filter(parts => parts.some(Boolean)).map(([period, role, company]) => ({ period: period || '', role: role || '', company: company || '' })),
        languages: splitLines(form.elements.languages.value),
        email: form.elements.email.value.trim(),
        instagram: form.elements.instagram.value.trim(),
        youtube: form.elements.youtube.value.trim(),
        linkedin: form.elements.linkedin.value.trim(),
        location: form.elements.location.value.trim()
      };
      const { error } = await db.from('portfolio_settings').upsert({ id: 'main', content, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (error) throw error;
      form.elements.profile_image_url.value = profileImageUrl;
      form.elements.profile_photo.value = '';
      showPhotoPreview(profileImageUrl);
      $('#settings-success').textContent = 'Site content saved and published.';
      notify('Site content updated.');
    } catch (error) {
      formError('#settings-error', error.message?.includes('HTTPS') || error.message?.includes('Profile photo') || error.message?.includes('image') ? error.message : 'Could not save settings. Confirm your admin role and portfolio_settings RLS policies.');
      console.error('Portfolio settings save failed:', error);
    } finally {
      button.disabled = false;
    }
  });

  const dialog = $('#project-dialog');
  const projectForm = $('#project-form');
  function youtubeVideoId(value) {
    try {
      const url = new URL(value.trim());
      const host = url.hostname.toLowerCase().replace(/^www\./, '');
      let id = '';
      if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
      else if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] || '';
      }
      return /^[\w-]{11}$/.test(id) ? id : '';
    } catch { return ''; }
  }
  function youtubeCover(value) {
    const id = youtubeVideoId(value);
    return id ? 'https://img.youtube.com/vi/' + id + '/hqdefault.jpg' : '';
  }
  function updateThumbnailPreview() {
    const url = projectForm.elements.thumbnail_url.value.trim();
    const preview = $('#thumbnail-preview');
    if (!url) { preview.hidden = true; preview.removeAttribute('src'); preview.style.display = 'none'; return; }
    preview.onerror = () => {
      if (preview.dataset.fallbackTried !== 'yes') {
        preview.dataset.fallbackTried = 'yes';
        const id = youtubeVideoId(projectForm.elements.video_url.value);
        if (id && url.includes('/vi/' + id + '/')) {
          preview.src = 'https://img.youtube.com/vi/' + id + '/hqdefault.jpg';
          return;
        }
      }
      preview.hidden = true;
      preview.style.display = 'none';
    };
    preview.onload = () => { preview.hidden = false; preview.style.display = 'block'; };
    preview.dataset.fallbackTried = 'no';
    preview.src = url;
    preview.hidden = false;
    preview.style.display = 'block';
  }
  function syncYoutubeThumbnail() {
    const cover = youtubeCover(projectForm.elements.video_url.value);
    if (cover) projectForm.elements.thumbnail_url.value = cover;
    updateThumbnailPreview();
  }
  projectForm.elements.video_url.addEventListener('input', syncYoutubeThumbnail);
  projectForm.elements.video_url.addEventListener('change', syncYoutubeThumbnail);
  projectForm.elements.video_url.addEventListener('paste', () => setTimeout(syncYoutubeThumbnail, 0));
  projectForm.elements.thumbnail_url.addEventListener('input', updateThumbnailPreview);

  $('#add-project').addEventListener('click', openNew);
  $('.close-dialog').addEventListener('click', () => dialog.close());
  $('#cancel-project').addEventListener('click', () => dialog.close());

  function openNew() {
    projectForm.reset();
    projectForm.elements.id.value = '';
    projectForm.elements.sort_order.value = '0';
    updateThumbnailPreview();
    $('#dialog-title').textContent = 'Add a project';
    formError('#project-error');
    dialog.showModal();
  }

  function openEdit(id) {
    const project = projects.find((item) => item.id === id);
    if (!project) return;
    projectForm.reset();
    for (const key of ['id', 'title', 'description', 'category', 'sort_order', 'video_url', 'thumbnail_url', 'external_url']) {
      if (projectForm.elements[key]) projectForm.elements[key].value = project[key] ?? (key === 'sort_order' ? 0 : '');
    }
    projectForm.elements.published.checked = Boolean(project.published);
    updateThumbnailPreview();
    $('#dialog-title').textContent = 'Edit project';
    formError('#project-error');
    dialog.showModal();
  }

  async function inspectMedia(file) {
    if (file.size === 0 || file.size > 100 * 1024 * 1024) throw new Error('Choose a non-empty image/video file smaller than 100 MB.');
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const starts = (...signature) => signature.every((byte, index) => bytes[index] === byte);
    const isJpeg = starts(0xff, 0xd8, 0xff);
    const isPng = starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    const isWebp = starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    const isAvif = bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70 && String.fromCharCode(...bytes.slice(8, 12)).includes('avif');
    const isMp4 = bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    const isWebm = starts(0x1a, 0x45, 0xdf, 0xa3);
    const allowed = [
      [isJpeg, 'image/jpeg', 'jpg'], [isPng, 'image/png', 'png'], [isWebp, 'image/webp', 'webp'], [isAvif, 'image/avif', 'avif'],
      [isMp4, 'video/mp4', 'mp4'], [isWebm, 'video/webm', 'webm']
    ].find(([valid]) => valid);
    if (!allowed) throw new Error('Unsupported or invalid file. Use a JPEG, PNG, WebP, AVIF, MP4, or WebM file.');
    if (file.type && file.type !== allowed[1]) throw new Error('The selected file type does not match its contents. Choose a valid supported media file.');
    return { contentType: allowed[1], extension: allowed[2], isImage: allowed[1].startsWith('image/') };
  }

  async function uploadMedia(file) {
    const media = await inspectMedia(file);
    const path = `${crypto.randomUUID()}.${media.extension}`;
    const { error } = await db.storage.from('portfolio-media').upload(path, file, { upsert: false, contentType: media.contentType });
    if (error) throw new Error('Media upload failed. Verify the portfolio-media bucket and admin Storage RLS policies.');
    const { data } = db.storage.from('portfolio-media').getPublicUrl(path);
    return { url: data.publicUrl, isImage: media.isImage };
  }

  projectForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = projectForm.querySelector('button[type="submit"]');
    formError('#project-error');
    button.disabled = true;
    try {
      const file = projectForm.elements.media_file.files[0];
      let videoUrl = projectForm.elements.video_url.value.trim();
      let thumbnailUrl = projectForm.elements.thumbnail_url.value.trim();
      const externalUrl = projectForm.elements.external_url.value.trim();
      validHttpsOrEmpty(videoUrl, 'Video link');
      validHttpsOrEmpty(thumbnailUrl, 'Thumbnail URL');
      validHttpsOrEmpty(externalUrl, 'Project link');
      if (file) {
        const uploaded = await uploadMedia(file);
        if (uploaded.isImage) thumbnailUrl = uploaded.url;
        else videoUrl = uploaded.url;
      }
      const id = projectForm.elements.id.value;
      const item = {
        title: projectForm.elements.title.value.trim(),
        description: projectForm.elements.description.value.trim(),
        category: projectForm.elements.category.value,
        sort_order: Number(projectForm.elements.sort_order.value) || 0,
        video_url: videoUrl || null,
        thumbnail_url: thumbnailUrl || null,
        external_url: externalUrl || null,
        published: projectForm.elements.published.checked,
        updated_at: new Date().toISOString()
      };
      if (!item.title || item.title.length > 120 || item.description.length > 800) throw new Error('Check the title (1–120 characters) and description (up to 800 characters).');
      const result = id ? await db.from('projects').update(item).eq('id', id) : await db.from('projects').insert(item);
      if (result.error) throw new Error('Could not save this project. Check your admin role, database constraints, and project RLS policies.');
      dialog.close();
      notify(id ? 'Project updated.' : 'Project added.');
      await loadDashboard();
    } catch (error) {
      formError('#project-error', error.message || 'Something went wrong. Check the project and try again.');
      console.error('Project save/upload failed:', error);
    } finally {
      button.disabled = false;
    }
  });

  async function deleteProject(id) {
    const project = projects.find((item) => item.id === id);
    if (!project || !window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return;
    const { error } = await db.from('projects').delete().eq('id', id);
    if (error) {
      notify('Delete failed. Verify your admin role and database permissions.');
      console.error('Project delete failed:', error);
      return;
    }
    notify('Project deleted.');
    await loadDashboard();
  }

  checkSession();
})();
