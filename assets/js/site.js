(function () {
    const scriptEl = document.currentScript;
    const baseUrl = scriptEl
        ? new URL('../../', scriptEl.src).href
        : '/wsd3.mrhs.njrotc/';

    window.UNIT_BASE_URL = baseUrl;
    window.galleryAlbums = [];
    window.pendingDeleteAlbumId = null;

    window.assetUrl = function (fileName) {
        return new URL(fileName, baseUrl).href;
    };

    window.routeUrl = function (routePath) {
        const clean = String(routePath || '').replace(/^\/+/, '');
        return new URL(clean, baseUrl).href;
    };

    window.getFallbackSvg = function (label) {
        const safeLabel = String(label || 'UNIT ASSET')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        return `
            <div class="img-fallback" role="img" aria-label="${safeLabel}">
                <svg viewBox="0 0 96 96" class="fallback-crest" aria-hidden="true">
                    <polygon points="48,6 86,22 86,56 48,90 10,56 10,22" fill="none" stroke="currentColor" stroke-width="3" />
                    <line x1="48" y1="22" x2="48" y2="70" stroke="currentColor" stroke-width="3" />
                    <line x1="34" y1="32" x2="62" y2="32" stroke="currentColor" stroke-width="3" />
                    <polyline points="26,52 48,72 70,52" fill="none" stroke="currentColor" stroke-width="3" />
                </svg>
                <span>${safeLabel}</span>
            </div>
        `;
    };

    window.handleImgError = function (imgElement, name) {
        if (!imgElement || !imgElement.parentElement) return;
        imgElement.parentElement.innerHTML = window.getFallbackSvg(name);
    };

    window.handleCocImgError = function (imgElement, primaryAlt, name) {
        if (!imgElement) return;
        const upperSrc = imgElement.getAttribute('data-upper-src');
        if (upperSrc && !imgElement.dataset.triedUpper) {
            imgElement.dataset.triedUpper = 'true';
            imgElement.src = upperSrc;
            return;
        }
        window.handleImgError(imgElement, name || primaryAlt || 'BILLET');
    };

    window.openDrawer = function () {
        document.getElementById('mobileDrawer')?.classList.add('open');
        document.getElementById('drawerOverlay')?.classList.add('open');
    };

    window.closeDrawer = function () {
        document.getElementById('mobileDrawer')?.classList.remove('open');
        document.getElementById('drawerOverlay')?.classList.remove('open');
    };

    window.showToast = function (msg) {
        let toast = document.getElementById('grizzlyToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'grizzlyToast';
            toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#071628;color:#ffffff;border:2px solid #fbbf24;padding:14px 20px;z-index:20000;font-weight:600;font-size:0.9rem;box-shadow:0 8px 24px rgba(7,22,40,0.35);';
            document.body.appendChild(toast);
        }
        toast.innerText = msg;
        toast.style.display = 'block';
        clearTimeout(window.toastTimeout);
        window.toastTimeout = setTimeout(() => { toast.style.display = 'none'; }, 4000);
    };

    window.renderGallery = function () {
        const container = document.getElementById('galleryAlbumsContainer');
        if (!container) return;

        const albums = window.galleryAlbums || [];
        if (albums.length === 0) {
            container.innerHTML = `
                <div class="gallery-empty-state">
                    <i class="fa-solid fa-folder-open"></i>
                    <p class="empty-title">No Gallery Folders Uploaded Yet</p>
                    <p class="empty-sub">Ops Officers can click <strong>Ops File Drop</strong> above or in the footer to upload media folders.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="grid-3">
                ${albums.map((album, albumIndex) => {
                    const count = album.images ? album.images.length : (album.photoCount || 0);
                    const previewImg = (album.images && album.images.length > 0) ? album.images[0] : '';
                    const albumKey = album.id || String(albumIndex);
                    return `
                        <div class="album-card" onclick="openAlbumModal('${albumKey}')">
                            <div class="album-cover">
                                ${previewImg
                                    ? `<img src="${previewImg}" alt="${album.name}">`
                                    : `<i class="fa-solid fa-folder"></i>`
                                }
                                <div class="album-count-badge">
                                    <i class="fa-solid fa-images"></i> ${count} photos
                                </div>
                            </div>
                            <div class="album-body">
                                <h3><i class="fa-solid fa-folder"></i> ${album.name}</h3>
                                <p>Click to open folder</p>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    };

    window.openAlbumModal = function (albumIdOrIndex) {
        const album = window.galleryAlbums.find(a => a.id === albumIdOrIndex) || window.galleryAlbums[albumIdOrIndex];
        if (!album) return;
        document.getElementById('modalAlbumTitle').innerText = album.name;
        document.getElementById('modalAlbumPhotoCount').innerText = `(${album.images ? album.images.length : 0} photos)`;
        const grid = document.getElementById('modalAlbumPhotosGrid');
        grid.innerHTML = (album.images || []).map((imgData, idx) => `
            <div class="gallery-item">
                <img src="${imgData}" alt="Album Photo ${idx + 1}" onerror="handleImgError(this, 'Photo')">
            </div>
        `).join('');
        const modal = document.getElementById('albumViewModal');
        modal.setAttribute('data-target-id', album.id || albumIdOrIndex);
        modal.style.display = 'block';
    };

    window.closeAlbumModal = function () {
        const modal = document.getElementById('albumViewModal');
        if (modal) modal.style.display = 'none';
    };

    window.openKeycodeModal = function (mode, targetId) {
        const modal = document.getElementById('opsKeycodeModal');
        const input = document.getElementById('opsKeycodeInput');
        const errorEl = document.getElementById('opsKeycodeError');
        const titleEl = document.getElementById('opsKeycodeTitle');
        const descEl = document.getElementById('opsKeycodeDesc');
        modal.dataset.mode = mode;
        modal.dataset.targetId = targetId || '';
        if (errorEl) { errorEl.style.display = 'none'; errorEl.innerText = ''; }
        if (titleEl) titleEl.innerText = mode === 'delete' ? 'Confirm Folder Deletion' : 'Operations Department Authorization';
        if (descEl) {
            descEl.innerText = mode === 'delete'
                ? 'Enter the Operations Key Code to permanently remove this folder across all devices.'
                : 'Enter the Operations Key Code to unlock the media folder upload dropzone.';
        }
        if (input) {
            input.value = '';
            modal.style.display = 'block';
            setTimeout(() => input.focus(), 40);
        }
    };

    window.closeKeycodeModal = function () {
        const modal = document.getElementById('opsKeycodeModal');
        if (modal) modal.style.display = 'none';
    };

    window.submitKeycodeModal = function (event) {
        if (event) event.preventDefault();
        const modal = document.getElementById('opsKeycodeModal');
        const input = document.getElementById('opsKeycodeInput');
        const errorEl = document.getElementById('opsKeycodeError');
        const mode = modal.dataset.mode || 'drop';
        const targetId = modal.dataset.targetId || '';
        const passcode = (input ? input.value : '').trim();

        if (passcode !== '1317') {
            if (errorEl) { errorEl.innerText = 'Incorrect Key Code. Access Denied.'; errorEl.style.display = 'block'; }
            return;
        }
        window.closeKeycodeModal();

        if (mode === 'delete') {
            if (typeof targetId === 'string' && targetId.startsWith('album_')) {
                if (window.deleteAlbumFromCloud) window.deleteAlbumFromCloud(targetId);
                window.galleryAlbums = window.galleryAlbums.filter(a => a.id !== targetId);
            } else {
                const idx = Number(targetId);
                if (!Number.isNaN(idx)) window.galleryAlbums.splice(idx, 1);
            }
            window.closeAlbumModal();
            window.renderGallery();
            window.showToast('Folder deleted across all devices.');
        } else {
            document.getElementById('opsDropModal').style.display = 'block';
        }
    };

    window.unlockOpsDrop = function () { window.openKeycodeModal('drop', ''); };
    window.deleteCurrentOpenAlbum = function () {
        const targetId = document.getElementById('albumViewModal')?.getAttribute('data-target-id');
        if (targetId) window.openKeycodeModal('delete', targetId);
    };
    window.closeOpsModal = function () {
        const modal = document.getElementById('opsDropModal');
        if (modal) modal.style.display = 'none';
    };

    function compressImage(file, maxWidth, maxHeight, quality, callback) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = new Image();
            img.onload = function () {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                if (width > height && width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                } else if (height >= width && height > maxHeight) {
                    width = Math.round((width * maxHeight) / height);
                    height = maxHeight;
                }
                canvas.width = width;
                canvas.height = height;
                canvas.getContext('2d').drawImage(img, 0, 0, width, height);
                callback(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    window.handleFolderUpload = function (files) {
        if (!files || files.length === 0) return;
        let folderName = 'Uploaded Album (' + new Date().toLocaleDateString() + ')';
        const imageFiles = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (file.type.startsWith('image/')) {
                imageFiles.push(file);
                if (file.webkitRelativePath) {
                    const parts = file.webkitRelativePath.split('/');
                    if (parts.length > 1) folderName = parts[0];
                }
            }
        }
        if (imageFiles.length === 0) {
            window.showToast('No valid image files found in the dropped selection.');
            return;
        }
        const imageDataArray = new Array(imageFiles.length);
        window.showToast(`Uploading ${imageFiles.length} photos for "${folderName}"...`);
        let index = 0;

        function processNext() {
            if (index >= imageFiles.length) {
                const newAlbum = {
                    id: 'album_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                    name: folderName,
                    images: imageDataArray,
                    photoCount: imageDataArray.length,
                    createdAt: Date.now()
                };
                window.galleryAlbums.unshift(newAlbum);
                window.renderGallery();
                window.closeOpsModal();
                if (window.saveAlbumToCloud) {
                    window.saveAlbumToCloud(newAlbum, imageDataArray).then(() => {
                        window.showToast(`Published "${folderName}" (${imageDataArray.length} photos) to all devices!`);
                    });
                }
                return;
            }
            const currentIndex = index;
            compressImage(imageFiles[index], 450, 450, 0.45, function (compressedData) {
                imageDataArray[currentIndex] = compressedData;
                index++;
                setTimeout(processNext, 5);
            });
        }
        processNext();
    };

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('img[data-asset]').forEach((img) => {
            img.src = window.assetUrl(img.getAttribute('data-asset'));
        });
        document.querySelectorAll('a[data-route]').forEach((a) => {
            a.href = window.routeUrl(a.getAttribute('data-route'));
        });
        window.renderGallery();
    });
})();
