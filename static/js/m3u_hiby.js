/*
 * static/js/m3u_hiby.js (v3.22)
 * =================================
 * Lógica de la pestaña "M3U para Hiby".
 * 2 sub-pestañas: Generar | Editar
 */

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------
function $(id) { return document.getElementById(id); }
function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
async function getJSON(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
}
async function postJSON(url, body) {
    const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
    });
    return r.json();
}

let lastGeneratedM3U = '';
let editingTracks = [];
let editingFilePath = '';

// ------------------------------------------------------------------
// Init
// ------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    // Sub-pestañas
    document.querySelectorAll('[data-m3u-subtab]').forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            const target = tab.dataset.m3uSubtab;
            document.querySelectorAll('[data-m3u-subtab]').forEach(t => t.classList.toggle('active', t === tab));
            $('m3u-subtab-generate').classList.toggle('hidden', target !== 'generate');
            $('m3u-subtab-edit').classList.toggle('hidden', target !== 'edit');
            // v3.9: 3ª subpestaña "Desde PC"
            const fromPc = $('m3u-subtab-from-pc');
            if (fromPc) {
                fromPc.style.display = (target === 'from-pc') ? '' : 'none';
            }
            if (target === 'edit') {
                // Cargar playlists en el selector
                loadPlaylistsForSelect();
            }
            if (target === 'from-pc') {
                // v3.9: cargar playlists en el selector de "Desde PC"
                loadPlaylistsForPcSelect();
                // Auto-rellenar carpeta de música si está vacío y hay último escaneo
                autoFillPcMusicFolder();
            }
        });
    });

    // Generar
    $('btn-m3u-browse-hiby').addEventListener('click', () => browseFolder('m3u-hiby-folder'));
    $('btn-m3u-browse-save').addEventListener('click', () => browseFolder('m3u-save-folder'));
    $('btn-m3u-preview').addEventListener('click', generateM3U);
    $('btn-m3u-save').addEventListener('click', saveM3UFile);
    $('m3u-filename').addEventListener('input', updateSaveButton);
    $('m3u-save-folder').addEventListener('input', updateSaveButton);

    // v3.9: Sub-pestaña "Desde PC"
    const pcBrowseMusic = $('m3u-pc-browse-music');
    const pcBrowseOutput = $('m3u-pc-browse-output');
    const pcPreview = $('m3u-pc-preview');
    const pcSave = $('m3u-pc-save');
    const pcGenerateAll = $('m3u-pc-generate-all');
    if (pcBrowseMusic) pcBrowseMusic.addEventListener('click', () => browseFolder('m3u-pc-music-folder'));
    if (pcBrowseOutput) pcBrowseOutput.addEventListener('click', () => browseFolder('m3u-pc-output-folder'));
    if (pcPreview) pcPreview.addEventListener('click', previewM3uFromPc);
    if (pcSave) pcSave.addEventListener('click', saveM3uFromPc);
    if (pcGenerateAll) pcGenerateAll.addEventListener('click', generateAllM3uFromPc);

    // Cargar playlists en el selector
    loadPlaylistsForSelect();

    // Editar
    $('btn-m3u-edit-browse').addEventListener('click', () => browseFolder('m3u-edit-folder'));
    $('btn-m3u-edit-list').addEventListener('click', listM3UFiles);
    $('btn-m3u-add-track').addEventListener('click', () => $('m3u-add-track-modal').classList.remove('hidden'));
    $('m3u-add-cancel').addEventListener('click', () => $('m3u-add-track-modal').classList.add('hidden'));
    document.querySelector('#m3u-add-track-modal .modal-close').addEventListener('click', () => $('m3u-add-track-modal').classList.add('hidden'));
    $('m3u-add-confirm').addEventListener('click', confirmAddTrack);
    $('btn-m3u-save-edit').addEventListener('click', saveEditedM3U);
    $('btn-m3u-cancel-edit').addEventListener('click', () => {
        $('m3u-editor-container').classList.add('hidden');
        editingTracks = [];
        editingFilePath = '';
    });
});

async function browseFolder(inputId) {
    try {
        const data = await getJSON('/api/browse');
        if (data.folder) $(inputId).value = data.folder;
    } catch (e) {
        if (typeof showToast === 'function') showToast('Error: ' + e.message, 'error');
    }
}

// ------------------------------------------------------------------
// Sub-pestaña 1: Generar M3U
// ------------------------------------------------------------------
async function loadPlaylistsForSelect() {
    try {
        const data = await getJSON('/api/saved-playlists?sort_by=name');
        const select = $('m3u-playlist-select');
        const current = select.value;
        select.innerHTML = '<option value="">Selecciona una playlist guardada...</option>';
        (data.playlists || []).forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            const platformLabel = p.platform === 'youtube' ? 'YT Music' : 'Spotify';
            opt.textContent = `${p.name} | ${p.track_count} canciones | ${platformLabel}`;
            select.appendChild(opt);
        });
        if (current) select.value = current;
    } catch (e) {
        console.error('Error cargando playlists:', e);
    }
}

async function generateM3U() {
    const playlistId = $('m3u-playlist-select').value;
    const hibyFolder = $('m3u-hiby-folder').value.trim();
    if (!playlistId) { showToast('Selecciona una playlist.', 'error'); return; }
    if (!hibyFolder) { showToast('Indica la carpeta raíz del Hiby.', 'error'); return; }

    $('btn-m3u-preview').disabled = true;
    $('btn-m3u-preview').textContent = 'Generando...';

    try {
        const data = await postJSON('/api/m3u/preview', {
            playlist_id: playlistId,
            hiby_folder: hibyFolder,
            music_folder: 'Musica',
        });
        if (data.error) {
            showToast('Error: ' + data.error, 'error', 6000);
            return;
        }
        lastGeneratedM3U = data.m3u_content;
        // Stats
        $('m3u-total').textContent = data.total;
        $('m3u-matched').textContent = data.matched;
        $('m3u-missing').textContent = data.missing;
        $('m3u-stats').classList.remove('hidden');
        // Preview
        $('m3u-preview-content').value = data.m3u_content;
        $('m3u-preview-container').classList.remove('hidden');
        $('m3u-empty').classList.add('hidden');
        // Sugerir nombre de archivo
        const plName = $('m3u-playlist-select').options[$('m3u-playlist-select').selectedIndex].text.split(' |')[0];
        if (!$('m3u-filename').value) {
            $('m3u-filename').value = plName + '.m3u';
        }
        // Sugerir carpeta de guardado
        if (!$('m3u-save-folder').value) {
            $('m3u-save-folder').value = hibyFolder.replace(/\\$/, '') + '\\playlist_data\\';
        }
        updateSaveButton();
        // Faltantes
        renderMissingTracks(data.missing_tracks || []);
        showToast(`M3U generado: ${data.matched}/${data.total} encontradas en el Hiby.`, 'success');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    } finally {
        $('btn-m3u-preview').disabled = false;
        $('btn-m3u-preview').textContent = '🔍 Generar M3U';
    }
}

function renderMissingTracks(tracks) {
    const tbody = $('m3u-missing-tbody');
    if (tracks.length === 0) {
        $('m3u-missing-container').classList.add('hidden');
        return;
    }
    $('m3u-missing-container').classList.remove('hidden');
    tbody.innerHTML = '';
    tracks.forEach((t, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${i + 1}</td>
            <td><strong>${escapeHtml(t.title)}</strong></td>
            <td>${escapeHtml(t.artist)}</td>
        `;
        tbody.appendChild(tr);
    });
}

function updateSaveButton() {
    const has = lastGeneratedM3U && $('m3u-save-folder').value.trim() && $('m3u-filename').value.trim();
    $('btn-m3u-save').disabled = !has;
}

async function saveM3UFile() {
    const folder = $('m3u-save-folder').value.trim();
    const filename = $('m3u-filename').value.trim();
    if (!folder || !filename) { showToast('Indica carpeta y nombre de archivo.', 'error'); return; }
    if (!lastGeneratedM3U) { showToast('Genera el M3U primero.', 'error'); return; }

    try {
        const data = await postJSON('/api/m3u/save', {
            content: lastGeneratedM3U,
            folder: folder,
            filename: filename,
        });
        if (data.success) {
            showToast(`M3U guardado en: ${data.file_path}`, 'success', 5000);
        } else {
            showToast('Error: ' + (data.error || 'desconocido'), 'error', 6000);
        }
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// ------------------------------------------------------------------
// Sub-pestaña 2: Editar M3U
// ------------------------------------------------------------------
async function listM3UFiles() {
    const folder = $('m3u-edit-folder').value.trim();
    if (!folder) { showToast('Indica la carpeta de M3U.', 'error'); return; }
    try {
        const data = await postJSON('/api/m3u/list', { folder });
        if (data.error) { showToast('Error: ' + data.error, 'error'); return; }
        renderM3UList(data.files || []);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function renderM3UList(files) {
    const tbody = $('m3u-edit-tbody');
    if (files.length === 0) {
        $('m3u-edit-list-container').classList.remove('hidden');
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:16px; color:var(--text-muted);">No hay archivos M3U en esa carpeta.</td></tr>';
        return;
    }
    $('m3u-edit-list-container').classList.remove('hidden');
    tbody.innerHTML = '';
    files.forEach(f => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHtml(f.filename)}</strong></td>
            <td>${f.track_count}</td>
            <td>${escapeHtml(f.modified)}</td>
            <td></td>
        `;
        const actionsCell = tr.children[3];
        const editBtn = document.createElement('button');
        editBtn.className = 'btn btn-secondary btn-sm';
        editBtn.textContent = '✎ Editar';
        editBtn.addEventListener('click', () => loadM3UForEdit(f.path));
        actionsCell.appendChild(editBtn);

        const delBtn = document.createElement('button');
        delBtn.className = 'btn btn-ghost btn-sm';
        delBtn.textContent = '🗑';
        delBtn.title = 'Eliminar';
        delBtn.style.marginLeft = '4px';
        delBtn.addEventListener('click', () => deleteM3U(f.path, f.filename));
        actionsCell.appendChild(delBtn);

        tbody.appendChild(tr);
    });
}

async function loadM3UForEdit(filePath) {
    try {
        const data = await postJSON('/api/m3u/read', { file_path: filePath });
        if (data.error) { showToast('Error: ' + data.error, 'error'); return; }
        editingTracks = data.tracks || [];
        editingFilePath = filePath;
        $('m3u-editor-title').textContent = `Editando: ${data.filename}`;
        $('m3u-editor-container').classList.remove('hidden');
        renderEditTracks();
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function renderEditTracks() {
    const tbody = $('m3u-edit-tracks-tbody');
    tbody.innerHTML = '';
    if (editingTracks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:16px; color:var(--text-muted);">El M3U está vacío.</td></tr>';
        return;
    }
    editingTracks.forEach((t, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${i + 1}</td>
            <td><input type="text" value="${escapeHtml(t.path)}" style="width:100%; background:var(--bg-elevated); border:1px solid var(--border); border-radius:3px; padding:2px 4px; color:var(--text-primary); font-family:var(--font-mono); font-size:11px;" data-idx="${i}" data-field="path"></td>
            <td><input type="text" value="${escapeHtml(t.title)}" style="width:100%; background:var(--bg-elevated); border:1px solid var(--border); border-radius:3px; padding:2px 4px; color:var(--text-primary); font-size:11px;" data-idx="${i}" data-field="title"></td>
            <td><input type="text" value="${escapeHtml(t.artist)}" style="width:100%; background:var(--bg-elevated); border:1px solid var(--border); border-radius:3px; padding:2px 4px; color:var(--text-primary); font-size:11px;" data-idx="${i}" data-field="artist"></td>
            <td><button class="btn btn-ghost btn-sm" data-del-idx="${i}" title="Quitar">✕</button></td>
        `;
        tbody.appendChild(tr);
    });

    // Event listeners para inputs
    tbody.querySelectorAll('input[data-idx]').forEach(inp => {
        inp.addEventListener('change', () => {
            const idx = parseInt(inp.dataset.idx);
            const field = inp.dataset.field;
            if (editingTracks[idx]) editingTracks[idx][field] = inp.value;
        });
    });
    // Botones eliminar
    tbody.querySelectorAll('button[data-del-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.dataset.delIdx);
            editingTracks.splice(idx, 1);
            renderEditTracks();
        });
    });
}

function confirmAddTrack() {
    const path = $('m3u-add-path').value.trim();
    if (!path) { showToast('La ruta es obligatoria.', 'error'); return; }
    editingTracks.push({
        path: path,
        title: $('m3u-add-title').value.trim(),
        artist: $('m3u-add-artist').value.trim(),
        duration: 0,
    });
    $('m3u-add-path').value = '';
    $('m3u-add-title').value = '';
    $('m3u-add-artist').value = '';
    $('m3u-add-track-modal').classList.add('hidden');
    renderEditTracks();
}

async function saveEditedM3U() {
    if (!editingFilePath) { showToast('No hay M3U cargado.', 'error'); return; }
    // Reconstruir contenido
    let lines = ['#EXTM3U'];
    editingTracks.forEach(t => {
        if (!t.path) return;
        let extinf = `#EXTINF:${t.duration || 0}`;
        if (t.title) extinf += `,${t.title}`;
        if (t.artist) extinf += ` - ${t.artist}`;
        lines.push(extinf);
        lines.push(t.path);
    });
    const content = lines.join('\n') + '\n';
    try {
        const data = await postJSON('/api/m3u/save', {
            content: content,
            file_path: editingFilePath,
        });
        if (data.success) {
            showToast('M3U guardado correctamente.', 'success');
        } else {
            showToast('Error: ' + (data.error || 'desconocido'), 'error');
        }
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

async function deleteM3U(filePath, filename) {
    if (!confirm(`¿Eliminar "${filename}"?\nEsto borra el archivo del disco.`)) return;
    try {
        const data = await postJSON('/api/m3u/delete', { file_path: filePath });
        if (data.success) {
            showToast('M3U eliminado.', 'success');
            listM3UFiles();
        } else {
            showToast('Error: ' + (data.error || 'desconocido'), 'error');
        }
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}


// ======================================================================
// v3.9: SUB-PESTAÑA "DESDE PC"
// Genera M3U usando la música del PC, sin necesidad del Hiby.
// ======================================================================

async function loadPlaylistsForPcSelect() {
    const select = $('m3u-pc-playlist');
    if (!select) return;
    try {
        const data = await getJSON('/api/saved-playlists');
        const playlists = data.playlists || [];
        select.innerHTML = '<option value="">— Elegir playlist —</option>';
        playlists.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = `${p.name} (${p.platform === 'youtube' ? 'YT' : 'SP'}) — ${p.track_count || 0} canciones`;
            select.appendChild(opt);
        });
    } catch (e) {
        select.innerHTML = '<option value="">Error al cargar playlists</option>';
    }
}

async function autoFillPcMusicFolder() {
    const input = $('m3u-pc-music-folder');
    if (!input || input.value.trim()) return;
    try {
        const data = await getJSON('/api/last-scan');
        if (data && data.folder) {
            input.value = data.folder;
        }
    } catch (e) {
        // Sin último escaneo, no rellenar
    }
}

async function previewM3uFromPc() {
    const playlistId = $('m3u-pc-playlist').value;
    const musicFolder = $('m3u-pc-music-folder').value.trim();
    const outputFolder = $('m3u-pc-output-folder').value.trim();

    if (!playlistId) {
        showToast('Elegí una playlist primero.', 'error');
        return;
    }
    if (!musicFolder) {
        showToast('Indicá la carpeta de música del PC.', 'error');
        return;
    }

    const btn = $('m3u-pc-preview');
    btn.disabled = true;
    btn.textContent = 'Generando...';
    try {
        const body = { playlist_id: playlistId, music_folder: musicFolder };
        if (outputFolder) body.output_folder = outputFolder;
        const result = await postJSON('/api/m3u/from-folder/preview', body);
        if (result.error) {
            showToast(result.error, 'error', 5000);
            return;
        }
        // Stats
        $('m3u-pc-stat-total').textContent = result.total;
        $('m3u-pc-stat-matched').textContent = result.matched;
        $('m3u-pc-stat-missing').textContent = result.missing;
        $('m3u-pc-stats').classList.remove('hidden');
        // Preview
        $('m3u-pc-filename').textContent = `(${result.m3u_filename})`;
        $('m3u-pc-preview-content').value = result.m3u_content;
        $('m3u-pc-preview-section').classList.remove('hidden');
        // Guardar el estado para el botón "Guardar"
        window._m3uPcLastPreview = { playlist_id: playlistId, music_folder: musicFolder, output_folder: outputFolder };
    } catch (e) {
        showToast('Error: ' + e.message, 'error', 5000);
    } finally {
        btn.disabled = false;
        btn.textContent = '👁 Previsualizar';
    }
}

async function saveM3uFromPc() {
    const playlistId = $('m3u-pc-playlist').value;
    const musicFolder = $('m3u-pc-music-folder').value.trim();
    const outputFolder = $('m3u-pc-output-folder').value.trim();

    if (!playlistId) {
        showToast('Elegí una playlist primero.', 'error');
        return;
    }
    if (!musicFolder) {
        showToast('Indicá la carpeta de música del PC.', 'error');
        return;
    }

    const btn = $('m3u-pc-save');
    btn.disabled = true;
    btn.textContent = 'Guardando...';
    try {
        const body = { playlist_id: playlistId, music_folder: musicFolder };
        if (outputFolder) body.output_folder = outputFolder;
        const result = await postJSON('/api/m3u/from-folder/save', body);
        if (result.error) {
            showToast(result.error, 'error', 5000);
            return;
        }
        showToast(`✓ M3U guardado: ${result.m3u_filename} (${result.matched}/${result.total} canciones)`, 'success', 5000);
        // Actualizar stats también
        $('m3u-pc-stat-total').textContent = result.total;
        $('m3u-pc-stat-matched').textContent = result.matched;
        $('m3u-pc-stat-missing').textContent = result.missing;
        $('m3u-pc-stats').classList.remove('hidden');
    } catch (e) {
        showToast('Error: ' + e.message, 'error', 5000);
    } finally {
        btn.disabled = false;
        btn.textContent = '💾 Guardar M3U';
    }
}

async function generateAllM3uFromPc() {
    const musicFolder = $('m3u-pc-music-folder').value.trim();
    const outputFolder = $('m3u-pc-output-folder').value.trim();

    if (!musicFolder) {
        showToast('Indicá la carpeta de música del PC.', 'error');
        return;
    }

    if (!confirm(`¿Generar M3U para TODAS las playlists guardadas usando ${musicFolder}?`)) {
        return;
    }

    const btn = $('m3u-pc-generate-all');
    btn.disabled = true;
    btn.textContent = 'Generando...';
    try {
        const body = { music_folder: musicFolder };
        if (outputFolder) body.output_folder = outputFolder;
        const result = await postJSON('/api/m3u/from-folder/generate-all', body);
        if (result.error) {
            showToast(result.error, 'error', 5000);
            return;
        }
        // Mostrar resultado detallado
        const content = $('m3u-pc-result-content');
        let html = `<p>✓ ${result.generated} M3U generados.</p>`;
        if (result.errors && result.errors.length > 0) {
            html += `<p style="color:var(--danger);">⚠ ${result.errors.length} errores.</p>`;
        }
        if (result.details && result.details.length > 0) {
            html += '<div class="table-container"><table class="music-table"><thead><tr>';
            html += '<th>Playlist</th><th>Archivo</th><th>Encontradas</th><th>Faltantes</th><th>Total</th><th>Estado</th>';
            html += '</tr></thead><tbody>';
            result.details.forEach(d => {
                const status = d.error
                    ? `<span style="color:var(--danger);">✗ ${escapeHtml(d.error)}</span>`
                    : `<span style="color:var(--accent);">✓ OK</span>`;
                html += `<tr>
                    <td>${escapeHtml(d.name)}</td>
                    <td style="font-family:var(--font-mono,monospace); font-size:11px;">${escapeHtml(d.filename || d.m3u_path || '—')}</td>
                    <td style="color:var(--accent);">${d.matched || 0}</td>
                    <td style="color:var(--danger);">${d.missing || 0}</td>
                    <td>${d.total || 0}</td>
                    <td>${status}</td>
                </tr>`;
            });
            html += '</tbody></table></div>';
        }
        content.innerHTML = html;
        $('m3u-pc-result-section').classList.remove('hidden');
        showToast(`✓ ${result.generated} M3U generados`, 'success', 4000);
    } catch (e) {
        showToast('Error: ' + e.message, 'error', 5000);
    } finally {
        btn.disabled = false;
        btn.textContent = '💾 Generar todas';
    }
}
