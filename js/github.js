// GitHub REST API Client & Safe Local Storage
import { CONFIG } from './config.js';

export function storageGet(k, fb = '') {
  try { return localStorage.getItem(k) ?? fb; } catch { return fb; }
}
export function storageSet(k, v) {
  try { localStorage.setItem(k, v); } catch {}
}
export function storageRemove(k) {
  try { localStorage.removeItem(k); } catch {}
}

export async function ghFetch(path, token, options = {}) {
  const headers = { 'Accept': 'application/vnd.github+json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com${path}`, { ...options, headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function loadRepoAndIssues(token) {
  const [repoInfo, issues] = await Promise.all([
    ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}`, token),
    ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/issues?state=open&per_page=100&sort=created&direction=desc`, token)
  ]);
  return {
    description: repoInfo && repoInfo.description ? repoInfo.description : '',
    notes: issues.filter((it) => !it.pull_request)
  };
}

export function loadIssueComments(noteNum, token) {
  return ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/issues/${noteNum}/comments?per_page=100`, token);
}

export function createNoteIssue(payload, token) {
  return ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/issues`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export function updateNoteIssue(noteNum, payload, token) {
  return ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/issues/${noteNum}`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export function addIssueComment(noteNum, body, token) {
  return ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/issues/${noteNum}/comments`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body })
  });
}

export function updateRepoDescription(description, token) {
  return ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description })
  });
}

export async function uploadImageToRepo(file, token) {
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const ext = (file.name && file.name.includes('.')) ? file.name.split('.').pop().toLowerCase() : 'png';
  const filename = `assets/${Date.now()}.${ext}`;
  await ghFetch(`/repos/${CONFIG.owner}/${CONFIG.repo}/contents/${filename}`, token, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: `upload ${filename}`, content: base64 })
  });
  return `https://raw.githubusercontent.com/${CONFIG.owner}/${CONFIG.repo}/main/${filename}`;
}

export async function verifyGithubToken(token) {
  const res = await fetch('https://api.github.com/user', {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' }
  });
  if (!res.ok) throw new Error('Invalid token');
  return res.json();
}
