const jobList = document.getElementById("job-list");
const searchInput = document.getElementById("search");
const filterSelect = document.getElementById("filter");
const modal = document.getElementById("modal");
const modalContent = document.getElementById("modal-content");
const closeModalBtn = document.getElementById("closeModal");
const pagination = document.getElementById("pagination");
const savedBtn = document.getElementById('savedBtn');
const detailPanel = document.getElementById('detailPanel');
const detailContent = document.getElementById('detail-content');
const locationInput = document.getElementById('location');
const sortSelect = document.getElementById('sort');
const savedCountEl = document.getElementById('savedCount');

let jobs = [];
// Mock fallback jobs used when API fetch fails (small, realistic samples)
const mockJobs = [
  { id: 999001, title: "Frontend Engineer (Remote)", company_name: "Acme Web", candidate_required_location: "Worldwide", job_type: "Full Time", publication_date: new Date().toISOString(), description: "<p>Build beautiful user interfaces with modern JS frameworks.</p>", category: "Software Development" },
  { id: 999002, title: "Product Designer", company_name: "DesignCo", candidate_required_location: "Europe", job_type: "Part Time", publication_date: new Date().toISOString(), description: "<p>Work on product UX, prototypes, and design systems.</p>", category: "Design" },
  { id: 999003, title: "Backend Engineer", company_name: "DataWorks", candidate_required_location: "Cape Town, Western Cape, South Africa", job_type: "Full Time", publication_date: new Date(Date.now()-2*24*3600*1000).toISOString(), description: "<p>Work on scalable APIs and data pipelines.</p>", category: "Software Development" },
  { id: 999004, title: "DevOps Engineer", company_name: "CloudNine", candidate_required_location: "Johannesburg, Gauteng, South Africa", job_type: "Full Time", publication_date: new Date(Date.now()-5*24*3600*1000).toISOString(), description: "<p>Automate infrastructure and improve reliability.</p>", category: "Infrastructure" },
  { id: 999005, title: "QA Tester (Part-time)", company_name: "QualityFirst", candidate_required_location: "Durban, KwaZulu-Natal, South Africa", job_type: "Part Time", publication_date: new Date(Date.now()-10*24*3600*1000).toISOString(), description: "<p>Manual and automated testing of web apps.</p>", category: "Quality Assurance" },
  { id: 999006, title: "Full Stack Engineer", company_name: "StartupHub", candidate_required_location: "New York, NY, USA", job_type: "Full Time", publication_date: new Date(Date.now()-1*24*3600*1000).toISOString(), description: "<p>Build product features end-to-end.</p>", category: "Software Development" },
  { id: 999007, title: "Customer Support", company_name: "HelpDesk", candidate_required_location: "London, UK", job_type: "Part Time", publication_date: new Date(Date.now()-3*24*3600*1000).toISOString(), description: "<p>Provide support to our customers across channels.</p>", category: "Customer Support" },
  { id: 999008, title: "Data Scientist", company_name: "Insight Labs", candidate_required_location: "Berlin, Germany", job_type: "Full Time", publication_date: new Date(Date.now()-4*24*3600*1000).toISOString(), description: "<p>Analyze data and build models.</p>", category: "Data" },
  { id: 999009, title: "Mobile Developer (iOS)", company_name: "AppMakers", candidate_required_location: "Gauteng, South Africa", job_type: "Full Time", publication_date: new Date(Date.now()-7*24*3600*1000).toISOString(), description: "<p>Build native iOS applications.</p>", category: "Software Development" },
  { id: 999010, title: "Marketing Specialist", company_name: "BrightAds", candidate_required_location: "California, USA", job_type: "Part Time", publication_date: new Date(Date.now()-8*24*3600*1000).toISOString(), description: "<p>Run marketing campaigns and optimize channels.</p>", category: "Marketing" }
];
let appliedJobs = JSON.parse(localStorage.getItem("appliedJobs")) || [];
let savedJobs = JSON.parse(localStorage.getItem("savedJobs")) || [];
let currentPage = 1;
const jobsPerPage = 9;

// Remotive API
const API_URL = "https://remotive.com/api/remote-jobs";

// Use franc (if available) for language detection, otherwise fallback to a lightweight heuristic
function isLikelyEnglish(text) {
  if (!text) return false;
  try {
    if (typeof franc === 'function') {
      // franc returns ISO 639-3 codes like 'eng' for English
      const code = franc(text, {minLength: 20});
      if (code === 'eng') return true;
      // if franc identifies another language, consider it non-English
      if (code && code !== 'und') return false;
      // if 'und' (undetermined), fall through to heuristic
    }
  } catch (e) {
    // ignore and fall back
  }

  // Fallback heuristic: common English stopwords + Latin letter ratio
  const s = text.replace(/[^\p{L}\s]/gu, ' ').toLowerCase();
  const words = s.split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;
  const common = ['the','and','to','for','with','that','this','is','are','on','in','a','an','by','from'];
  let hits = 0;
  for (const w of words) {
    if (common.includes(w)) hits++;
    if (hits >= 2) break;
  }
  const letters = (text.match(/[A-Za-z]/g) || []).length;
  const totalLetters = (text.match(/\p{L}/gu) || []).length;
  const latinRatio = totalLetters === 0 ? 0 : letters / totalLetters;
  return hits >= 2 && latinRatio >= 0.55;
}

// Fetch jobs
async function fetchJobs() {
  // show skeletons while loading
  showSkeletons();
  try {
    const res = await fetch(API_URL);
    const data = await res.json();
    jobs = data.jobs;
    renderJobs();
    renderPagination();
  } catch (err) {
    console.error("Error fetching jobs:", err);
    // Use mock jobs as an offline fallback so the UI remains usable
    console.warn("Using mock jobs fallback due to fetch error.");
    jobs = mockJobs;
    const note = document.createElement('p');
    note.className = 'text-center text-yellow-600';
    note.innerText = 'Network unavailable — showing offline sample jobs.';
    jobList.innerHTML = '';
    jobList.appendChild(note);
    renderJobs();
    renderPagination();
  }
}

function showSkeletons(count = 8) {
  jobList.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const s = document.createElement('div');
    s.className = 'animate-pulse bg-white rounded-lg p-4 shadow';
    s.innerHTML = `
      <div class="h-10 bg-gray-200 rounded w-3/4 mb-3"></div>
      <div class="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
      <div class="h-3 bg-gray-200 rounded w-5/6 mb-4"></div>
      <div class="flex gap-2">
        <div class="h-8 bg-gray-200 rounded w-1/3"></div>
        <div class="h-8 bg-gray-200 rounded w-1/3"></div>
      </div>
    `;
    jobList.appendChild(s);
  }
}

// Render jobs with professional card layout
function renderJobs() {
  const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  const isAdminUser = currentUser && currentUser.role === 'admin';

  // If admin, show a small banner in the main area so admins know they're in admin view
  const mainBannerId = '__admin_banner__';
  let banner = document.getElementById(mainBannerId);
  if (isAdminUser) {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = mainBannerId;
      banner.className = 'bg-yellow-100 border-l-4 border-yellow-400 text-yellow-800 p-3 rounded mb-4';
      // Include preview toggle and quick links
      const preview = sessionStorage.getItem('previewAsUser') === 'true';
      banner.innerHTML = `<strong>Admin mode:</strong> You are signed in as an admin. <a href="admin.html" class="underline ml-2">Open Admin Dashboard</a>
        <button id="previewToggle" class="ml-4 px-2 py-1 text-sm border rounded">${preview ? 'Exit preview' : 'Preview as user'}</button>`;
      const mainEl = document.querySelector('main.container');
      // fallback: insert at top of main if container not found
      if (mainEl) mainEl.prepend(banner); else document.querySelector('main').prepend(banner);
    }
    // wire preview toggle
    const toggle = document.getElementById('previewToggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        const cur = sessionStorage.getItem('previewAsUser') === 'true';
        sessionStorage.setItem('previewAsUser', (!cur).toString());
        // re-render header and jobs to reflect preview change
        refreshUserArea();
        renderJobs();
      });
    }
    // render admin widgets (counts, export)
    renderAdminWidgets();
  } else {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
  }
  
  function renderAdminWidgets() {
    const widgetsId = '__admin_widgets__';
    let w = document.getElementById(widgetsId);
    const mainEl = document.querySelector('main');
    if (!isAdminUser) { if (w && w.parentNode) w.parentNode.removeChild(w); return; }
    if (!w) {
      w = document.createElement('div');
      w.id = widgetsId;
      w.className = 'mb-4 grid grid-cols-1 md:grid-cols-3 gap-4';
      const container = document.querySelector('main > .container') || mainEl || document.querySelector('main');
      // insert after banner
      if (container) container.prepend(w);
    }
    const localApps = JSON.parse(localStorage.getItem('applications') || '[]');
    const html = `
      <div class="bg-white p-4 rounded shadow">Local applications: <strong>${localApps.length}</strong></div>
      <div class="bg-white p-4 rounded shadow">Saved jobs: <strong>${(savedJobs||[]).length}</strong></div>
      <div class="bg-white p-4 rounded shadow flex items-center gap-2">
        <button id="adminOpenDashboard" class="px-3 py-1 bg-blue-600 text-white rounded">Open Dashboard</button>
        <button id="adminExportLocal" class="px-3 py-1 border rounded">Export Local CSV</button>
      </div>
    `;
    w.innerHTML = html;
    const openBtn = document.getElementById('adminOpenDashboard'); if (openBtn) openBtn.addEventListener('click', ()=> window.open('admin.html','_blank'));
    const exportBtn = document.getElementById('adminExportLocal'); if (exportBtn) exportBtn.addEventListener('click', ()=> {
      const apps = JSON.parse(localStorage.getItem('applications') || '[]');
      if (!apps.length) { alert('No local applications to export'); return; }
      const rows = [['jobId','name','email','resume','otherFiles','cover','appliedAt']].concat(apps.map(a=>[a.jobId,a.name,a.email,a.resume,(a.otherFiles||[]).join('|'),(a.cover||''),a.appliedAt]));
      const csv = rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], {type: 'text/csv'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'applications.csv'; a.click(); URL.revokeObjectURL(url);
    });
  }
  const searchTerm = searchInput.value.toLowerCase();
    const filterType = filterSelect.value; // 'all' | 'full' | 'part'

    // Helper: normalize various job.job_type strings to 'full', 'part', or 'other'
    function normalizeJobType(job) {
      if (!job || !job.job_type) return 'other';
      const jt = job.job_type.toLowerCase();
      if (jt.includes('full')) return 'full';
      if (jt.includes('part')) return 'part';
      // some APIs use hyphens or different words, check for common synonyms
      if (jt.includes('full-time')) return 'full';
      if (jt.includes('part-time')) return 'part';
      return 'other';
    }

    const locationVal = (locationInput && locationInput.value) ? locationInput.value.toLowerCase() : '';
    const sortVal = (sortSelect && sortSelect.value) ? sortSelect.value : 'newest';

    let filteredJobs = jobs.filter(job => {
      const matchesSearch = job.title.toLowerCase().includes(searchTerm);
      const matchesType = (filterType === 'all' || normalizeJobType(job) === filterType);
      const jobLocation = ((job.candidate_required_location || job.location || '') + '').toLowerCase();
      const matchesLocation = !locationVal || jobLocation.includes(locationVal);
      return matchesSearch && matchesType && matchesLocation;
    });

    // sort
    filteredJobs.sort((a,b) => {
      const da = a.publication_date ? new Date(a.publication_date).getTime() : 0;
      const db = b.publication_date ? new Date(b.publication_date).getTime() : 0;
      return sortVal === 'oldest' ? da - db : db - da;
    });

  const start = (currentPage - 1) * jobsPerPage;
  const end = start + jobsPerPage;
  const paginatedJobs = filteredJobs.slice(start, end);

  jobList.innerHTML = "";

  // Update results info (count and currently visible range)
  const resultsInfo = document.getElementById('results-info');
  if (resultsInfo) {
    const total = filteredJobs.length;
    const showingStart = filteredJobs.length === 0 ? 0 : start + 1;
    const showingEnd = Math.min(end, filteredJobs.length);
    resultsInfo.innerText = `${total} job${total === 1 ? '' : 's'} found. Showing ${showingStart}-${showingEnd}`;
  }

  // update saved count badge
  updateSavedCount();

  paginatedJobs.forEach(job => {
    const card = document.createElement('div');
    card.className = 'job-card bg-white rounded-lg p-4 shadow hover:shadow-lg transition';

    // logo fallback
    const logo = job.company_logo || job.company_logo_url || job.logo || '';
    const logoHtml = logo ? `<img src="${logo}" alt="${job.company_name} logo" class="w-12 h-12 object-contain rounded">` : `<div class="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-sm font-semibold">${(job.company_name || '').split(' ').map(w=>w[0]).slice(0,2).join('')}</div>`;

  const tags = job.category ? `<span class="inline-block bg-gray-100 text-xs text-gray-700 px-2 py-0.5 rounded-full">${job.category}</span>` : '';

  // Determine which actions to show based on user role
  const actionsHtml = (isAdminUser)
    ? `
      <div class="job-actions mt-4 flex gap-2">
        <button class="px-3 py-1 rounded-md text-sm border border-gray-200 text-gray-700" data-action="view">Preview</button>
        <button class="ml-auto bg-gray-800 text-white px-3 py-1 rounded-md text-sm" data-action="manage">Manage</button>
      </div>
      `
    : `
      <div class="job-actions mt-4 flex gap-2">
        <button class="px-3 py-1 rounded-md text-sm border border-gray-200 text-gray-700" data-action="view">Preview</button>
        <button class="ml-auto ${appliedJobs.includes(job.id) ? 'bg-green-500 text-white px-3 py-1 rounded-md font-semibold' : 'bg-blue-600 text-white px-3 py-1 rounded-md font-semibold'}" data-action="apply">${appliedJobs.includes(job.id) ? 'Applied' : 'Apply'}</button>
        <button class="px-3 py-1 rounded-md text-sm border border-gray-200 text-gray-700" data-action="save">${savedJobs.includes(job.id) ? 'Saved' : 'Save'}</button>
      </div>
      `;

    card.innerHTML = `
      <div class="flex gap-3">
        <div class="flex-shrink-0">${logoHtml}</div>
        <div class="flex-1">
          <h3 class="font-semibold text-gray-900">${job.title}</h3>
          <p class="text-sm text-gray-600">${job.company_name} • ${job.candidate_required_location}</p>
          <div class="job-meta mt-2 flex items-center gap-2">
            <span class="inline-block bg-gray-100 text-xs text-gray-700 px-2 py-0.5 rounded-full">${job.job_type}</span>
            ${tags}
            <span class="text-sm text-gray-500 ml-auto">${job.publication_date ? new Date(job.publication_date).toLocaleDateString() : ''}</span>
          </div>
        </div>
      </div>
      ${actionsHtml}
    `;

    // button actions
    card.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const action = btn.getAttribute('data-action');
        if (action === 'view') openDetailPanel(job);
        if (action === 'apply') {
          // open application form rather than immediate apply
          openApplyForm(job);
        }
        if (action === 'save') {
          if (savedJobs.includes(job.id)) {
            savedJobs = savedJobs.filter(id => id !== job.id);
          } else {
            savedJobs.push(job.id);
          }
          localStorage.setItem('savedJobs', JSON.stringify(savedJobs));
          renderJobs();
          updateSavedCount();
        }
        if (action === 'manage') {
          // quick admin shortcut: open admin dashboard in new tab
          window.open('admin.html', '_blank');
        }
      });
    });

    // click card to preview
    card.addEventListener('click', () => openDetailPanel(job));

    jobList.appendChild(card);
  });

  if (paginatedJobs.length === 0) {
    // show a friendly no-results message
    const no = document.createElement('p');
    no.className = 'text-center text-gray-600 col-span-full';
    no.innerText = 'No jobs found.';
    jobList.appendChild(no);
  }
}

// Job modal with CV upload and centered description
function showJobModal(job) {
  // Save element that had focus so we can restore it when closing
  lastFocusedElement = document.activeElement;
  const plainDescription = job.description ? job.description.replace(/<[^>]+>/g, '') : "No description available";
  const displayDescription = isLikelyEnglish(plainDescription) ? plainDescription : 'Description not available in English.';

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  const isAdminUser = currentUser && currentUser.role === 'admin';

  modalContent.innerHTML = `
    <div class="text-center">
      <h3 class="text-2xl font-bold text-blue-800 mb-4">${job.title}</h3>
      <p class="mb-1"><strong>Company:</strong> ${job.company_name}</p>
      <p class="mb-1"><strong>Location:</strong> ${job.candidate_required_location}</p>
      <p class="mb-1"><strong>Type:</strong> ${job.job_type}</p>
      <p class="mb-2 text-gray-600">${job.publication_date ? 'Posted: ' + new Date(job.publication_date).toLocaleDateString() : ''}</p>
  <p class="mb-4 text-gray-700 whitespace-pre-wrap border-l-4 border-blue-300 px-4 py-2 max-w-full mx-auto">${displayDescription}</p>
    </div>

    <hr class="my-4">

    ${isAdminUser ? `<div class="text-center text-gray-700">Admin users cannot apply. <a href="admin.html" class="text-blue-700 underline">Open Admin Dashboard</a></div>` : `
    <h4 class="text-center mt-4 font-semibold text-lg">Apply for this job</h4>
    <form id="applyForm" class="flex flex-col gap-3 items-center">
      <input type="text" id="name" placeholder="Full Name" class="p-2 border rounded w-full max-w-md focus:outline-none focus:ring-2 focus:ring-blue-400" required>
      <input type="email" id="email" placeholder="Email" class="p-2 border rounded w-full max-w-md focus:outline-none focus:ring-2 focus:ring-blue-400" required>
      <input type="file" id="cv" accept=".pdf,.doc,.docx" class="p-2 border rounded w-full max-w-md focus:outline-none focus:ring-2 focus:ring-blue-400" required>
      <button type="submit" class="bg-blue-800 text-white px-6 py-2 rounded hover:bg-blue-900 transition">Submit Application</button>
    </form>
    `}
  `;

  const applyFormEl = document.getElementById("applyForm");
  if (applyFormEl) {
    applyFormEl.addEventListener("submit", e => {
      e.preventDefault();

      const cvFile = document.getElementById("cv").files[0];
      if (!cvFile) {
        alert("Please upload your CV to apply.");
        return;
      }

      alert(`Application submitted!\nName: ${document.getElementById("name").value}\nEmail: ${document.getElementById("email").value}\nCV: ${cvFile.name}`);
      closeModal();
    });
  }

  // Ensure the modal is visible (remove Tailwind's hidden and play fade-in)
  modal.classList.remove("hidden");
  modal.classList.add("show");
  modal.classList.remove("hide");

  // Accessibility: focus management
  // Move focus to the first input in the modal
  const firstInput = document.getElementById('name');
  if (firstInput) firstInput.focus();

  // Activate focus trap while modal is open
  document.addEventListener('keydown', trapFocus);
}

// Pagination
function renderPagination() {
  pagination.innerHTML = "";
  const filteredJobs = jobs.filter(job =>
    job.title.toLowerCase().includes(searchInput.value.toLowerCase()) &&
    (filterSelect.value === 'all' || (function(j){
      if (!j || !j.job_type) return 'other';
      const jt = j.job_type.toLowerCase();
      if (jt.includes('full')) return 'full';
      if (jt.includes('part')) return 'part';
      return 'other';
    })(job) === filterSelect.value)
  );
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);

  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement("button");
    btn.innerText = i;
    btn.className = `px-3 py-1 rounded ${i === currentPage ? 'bg-blue-800 text-white' : 'bg-gray-200 text-gray-700'} hover:bg-blue-700 hover:text-white transition`;
    btn.addEventListener("click", () => {
      currentPage = i;
      renderJobs();
      renderPagination();
    });
    pagination.appendChild(btn);
  }
}

// Event listeners
function closeModal() {
  modal.classList.remove("show");
  modal.classList.add("hide");
  // after fade-out, hide with Tailwind's hidden
  setTimeout(() => modal.classList.add("hidden"), 300);
  // Restore focus to the element that opened the modal
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
  // Remove focus trap
  document.removeEventListener('keydown', trapFocus);
}

closeModalBtn.addEventListener("click", closeModal);

// Close modal when clicking on backdrop (outside the content)
modal.addEventListener("click", e => {
  if (e.target === modal) closeModal();
});

// Close on Escape
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (!modal.classList.contains("hidden")) closeModal();
  }
});

// Detail panel focus management
let detailLastFocused = null;
function trapDetailFocus(e) {
  const panel = detailPanel;
  if (!panel || panel.classList.contains('hidden')) return;
  if (e.key === 'Escape') { closeDetailPanel(); return; }
  if (e.key !== 'Tab') return;
  const focusableSelectors = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const focusable = Array.from(panel.querySelectorAll(focusableSelectors)).filter(el => el.offsetParent !== null);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey) {
    if (document.activeElement === first) { e.preventDefault(); last.focus(); }
  } else {
    if (document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}

// Focus trap helper (keeps focus inside modal while it's open)
let lastFocusedElement = null;
function trapFocus(e) {
  if (e.key !== 'Tab') return;
  // find focusable elements inside modal
  const focusableSelectors = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const focusable = Array.from(modal.querySelectorAll(focusableSelectors)).filter(el => el.offsetParent !== null);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (e.shiftKey) { // shift + tab
    if (document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
  } else { // tab
    if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

searchInput.addEventListener("input", () => { currentPage = 1; renderJobs(); renderPagination(); });
filterSelect.addEventListener("change", () => { currentPage = 1; renderJobs(); renderPagination(); });
if (locationInput) locationInput.addEventListener('input', () => { currentPage = 1; renderJobs(); renderPagination(); });
if (sortSelect) sortSelect.addEventListener('change', () => { currentPage = 1; renderJobs(); renderPagination(); });

// Initial fetch
fetchJobs();

// Update header user area: show username and logout when logged in
function refreshUserArea() {
  const ua = document.getElementById('userArea');
  if (!ua) return;
  const current = JSON.parse(localStorage.getItem('currentUser') || 'null');
  if (!current) {
    ua.innerHTML = `<a id="loginLink" href="login.html" class="text-white underline">Log in</a>`;
    return;
  }
  // Show different UI for admin vs client
  let html = `<span class="text-white">${current.name}</span>`;
  if (current.role === 'admin') {
    html += ` <a href="admin.html" class="ml-2 inline-block bg-white text-blue-700 px-2 py-1 rounded">Admin Dashboard</a>`;
  }
  html += ` <button id="logoutBtn" class="ml-2 bg-white text-blue-700 px-2 py-1 rounded">Logout</button>`;
  ua.innerHTML = html;
  document.getElementById('logoutBtn').addEventListener('click', () => { localStorage.removeItem('currentUser'); refreshUserArea(); });

  // Toggle visibility of client-only controls for admins (respect preview-as-user)
  const savedBtnEl = document.getElementById('savedBtn');
  const preview = sessionStorage.getItem('previewAsUser') === 'true';
  if (savedBtnEl) {
    savedBtnEl.style.display = (current.role === 'admin' && !preview) ? 'none' : 'inline-flex';
  }
}

refreshUserArea();

function updateSavedCount() {
  if (!savedCountEl) return;
  const n = savedJobs.length || 0;
  savedCountEl.innerText = n;
  savedCountEl.setAttribute('aria-label', `${n} saved jobs`);
}

// enhance open/close of detail panel with focus trap and ARIA
const mainContainer = document.querySelector('main');
function openDetailPanel(job) {
  // save focus and mark main as inert-ish
  detailLastFocused = document.activeElement;
  if (mainContainer) mainContainer.setAttribute('aria-hidden', 'true');
  detailPanel.setAttribute('role', 'dialog');
  detailPanel.setAttribute('aria-modal', 'true');

  if (detailPanel.classList.contains('hidden')) detailPanel.classList.remove('hidden');
  detailPanel.classList.remove('slide-out');
  detailPanel.classList.add('slide-in');

  // existing content filling
  const plainDescription = job.description ? job.description.replace(/<[^>]+>/g, '') : 'No description available';
  const displayDescription = isLikelyEnglish(plainDescription) ? plainDescription : 'Description not available in English.';

  const logo = job.company_logo || job.company_logo_url || job.logo || '';
  const logoHtml = logo ? `<img src="${logo}" alt="${job.company_name} logo" class="w-16 h-16 object-contain rounded">` : `<div class="w-16 h-16 bg-gray-100 rounded flex items-center justify-center text-lg font-semibold">${(job.company_name || '').split(' ').map(w=>w[0]).slice(0,2).join('')}</div>`;

  const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
  const isAdminUser = currentUser && currentUser.role === 'admin';

  detailContent.innerHTML = `
    <div class="flex items-start justify-between gap-4">
      <div class="flex items-center gap-4">
        ${logoHtml}
        <div>
          <h2 class="text-xl font-bold">${job.title}</h2>
          <p class="text-sm text-gray-600">${job.company_name}</p>
        </div>
      </div>
      <button id="closeDetail" class="text-gray-500">Close</button>
    </div>
    <div class="mt-4 text-sm text-gray-700">${displayDescription}</div>
    <div class="mt-4">
      ${isAdminUser ? `<button id="manageDetail" class="w-full bg-gray-800 text-white py-2 rounded">Open Admin Tools</button>` : `<button id="applyDetail" class="w-full bg-blue-600 text-white py-2 rounded">Apply</button><button id="saveDetail" class="w-full mt-2 border border-gray-200 py-2 rounded">${savedJobs.includes(job.id) ? 'Saved' : 'Save'}</button>`}
    </div>
  `;

  const closeBtn = document.getElementById('closeDetail');
  if (closeBtn) closeBtn.focus();
  document.addEventListener('keydown', trapDetailFocus);
  document.getElementById('closeDetail').addEventListener('click', closeDetailPanel);
  // admin manage vs client apply/save
  if (isAdminUser) {
    const m = document.getElementById('manageDetail');
    if (m) m.addEventListener('click', () => window.open('admin.html', '_blank'));
  } else {
    const applyBtn = document.getElementById('applyDetail');
    if (applyBtn) applyBtn.addEventListener('click', () => openApplyForm(job));
    const saveBtn = document.getElementById('saveDetail');
    if (saveBtn) saveBtn.addEventListener('click', (e) => {
      if (savedJobs.includes(job.id)) {
        savedJobs = savedJobs.filter(id => id !== job.id);
      } else {
        savedJobs.push(job.id);
      }
      localStorage.setItem('savedJobs', JSON.stringify(savedJobs));
      renderJobs();
      e.target.innerText = savedJobs.includes(job.id) ? 'Saved' : 'Save';
      updateSavedCount();
    });
  }
}

function closeDetailPanel() {
  // remove aria-hidden
  if (mainContainer) mainContainer.removeAttribute('aria-hidden');
  document.removeEventListener('keydown', trapDetailFocus);
  detailPanel.classList.remove('slide-in');
  detailPanel.classList.add('slide-out');
  setTimeout(() => {
    if (window.innerWidth < 1024) {
      detailPanel.classList.add('hidden');
    } else {
      detailContent.innerHTML = '';
    }
  }, 240);
  if (detailLastFocused && typeof detailLastFocused.focus === 'function') detailLastFocused.focus();
}

// init saved count
updateSavedCount();

// Detail panel and saved jobs interactions (handled above with accessibility and animations)

function renderSavedList() {
  if (detailPanel.classList.contains('hidden')) detailPanel.classList.remove('hidden');
  const savedList = jobs.filter(j => savedJobs.includes(j.id));
  if (savedList.length === 0) {
    detailContent.innerHTML = '<p class="text-gray-600">No saved jobs yet.</p>';
    return;
  }
  detailContent.innerHTML = '<h3 class="font-semibold mb-3">Saved Jobs</h3>' + savedList.map(j=>`<div class="mb-3 p-2 border rounded cursor-pointer" data-id="${j.id}"><strong>${j.title}</strong><div class="text-sm text-gray-600">${j.company_name}</div></div>`).join('');
  detailContent.querySelectorAll('[data-id]').forEach(el => {
    el.addEventListener('click', () => {
      const id = Number(el.getAttribute('data-id'));
      const job = jobs.find(x=>x.id === id);
      if (job) openDetailPanel(job);
    });
  });
}

/*
  Application flow: open a form that requires resume upload (other docs optional).
  We store a lightweight applications array in localStorage with metadata and the resume filename.
*/
function openApplyForm(job) {
  if (detailPanel.classList.contains('hidden')) detailPanel.classList.remove('hidden');
  detailPanel.classList.remove('slide-out');
  detailPanel.classList.add('slide-in');

  detailContent.innerHTML = `
    <h3 class="text-lg font-semibold mb-3">Apply: ${job.title}</h3>
    <form id="applyJobForm" class="flex flex-col gap-3">
      <label class="text-sm">Full name <input id="app_name" class="w-full border p-2 rounded" required></label>
      <label class="text-sm">Email <input id="app_email" type="email" class="w-full border p-2 rounded" required></label>
      <label class="text-sm">Resume (required) <input id="app_resume" type="file" accept=".pdf,.doc,.docx" class="w-full" required></label>
      <label class="text-sm">Cover letter (optional) <textarea id="app_cover" class="w-full border p-2 rounded" rows="4"></textarea></label>
      <label class="text-sm">Additional documents (optional) <input id="app_others" type="file" accept=".pdf,.doc,.docx" multiple class="w-full"></label>
      <div class="flex gap-2 mt-2">
        <button type="submit" class="bg-blue-600 text-white px-4 py-2 rounded">Submit Application</button>
        <button type="button" id="cancelApply" class="border px-4 py-2 rounded">Cancel</button>
      </div>
    </form>
  `;

  const form = document.getElementById('applyJobForm');
  const cancel = document.getElementById('cancelApply');
  cancel.addEventListener('click', () => closeDetailPanel());

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('app_name').value.trim();
    const email = document.getElementById('app_email').value.trim();
    const resumeInput = document.getElementById('app_resume');
    if (!resumeInput || !resumeInput.files || resumeInput.files.length === 0) {
      alert('Please upload your resume (required) to apply.');
      return;
    }
    const resumeFile = resumeInput.files[0];
    const cover = document.getElementById('app_cover').value.trim();
    const othersInput = document.getElementById('app_others');
    const otherFiles = [];
    if (othersInput && othersInput.files) {
      for (let i=0;i<othersInput.files.length;i++) otherFiles.push(othersInput.files[i].name);
    }

    // record application metadata locally (file contents are not uploaded in this demo)
    const applications = JSON.parse(localStorage.getItem('applications') || '[]');
    applications.push({ jobId: job.id, name, email, resume: resumeFile.name, otherFiles, cover, appliedAt: new Date().toISOString() });
    localStorage.setItem('applications', JSON.stringify(applications));

    if (!appliedJobs.includes(job.id)) {
      appliedJobs.push(job.id);
      localStorage.setItem('appliedJobs', JSON.stringify(appliedJobs));
    }

    renderJobs();
    updateSavedCount();

    detailContent.innerHTML = `<div class="text-center p-4"><h4 class="font-semibold">Application submitted</h4><p class="text-sm text-gray-600">Thank you, ${name}. Your application for <strong>${job.title}</strong> was recorded (resume: ${resumeFile.name}).</p></div>`;
    setTimeout(() => closeDetailPanel(), 1800);
  });
}

// hook saved button
savedBtn.addEventListener('click', () => renderSavedList());
