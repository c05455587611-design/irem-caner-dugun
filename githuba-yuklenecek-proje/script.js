const pageConfig = document.body?.dataset || {};
const albumConfig = {
  folder: (pageConfig.albumFolder || "genel").split("/").pop(),
  albumName: pageConfig.albumName || "Albüm",
};

const uploadForm = document.getElementById("upload-form");
const fileInput = document.getElementById("file-input");
const fileList = document.getElementById("file-list");
const dropzone = document.getElementById("dropzone");
const submitButton = document.getElementById("submit-button");
const statusTitle = document.getElementById("status-title");
const statusText = document.getElementById("status-text");
const galleryGrid = document.getElementById("gallery-grid");
const galleryStatus = document.getElementById("gallery-status");

let selectedFiles = [];
let galleryItems = [];

const formatBytes = (bytes) => {
  if (!bytes) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const size = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** size).toFixed(size === 0 ? 0 : 1)} ${units[size]}`;
};

const createPreviewElement = (file) => {
  const wrapper = document.createElement("div");
  wrapper.className = "file-thumb";

  if (file.type.startsWith("image/")) {
    const image = document.createElement("img");
    image.src = URL.createObjectURL(file);
    image.alt = file.name;
    wrapper.appendChild(image);
    return wrapper;
  }

  if (file.type.startsWith("video/")) {
    const video = document.createElement("video");
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    wrapper.appendChild(video);
    return wrapper;
  }

  wrapper.textContent = file.name.slice(0, 1).toUpperCase();
  return wrapper;
};

const renderFileList = () => {
  fileList.innerHTML = "";

  if (!selectedFiles.length) {
    fileList.innerHTML = "";
    return;
  }

  selectedFiles.forEach((file, index) => {
    const row = document.createElement("div");
    row.className = "file-item";

    const meta = document.createElement("div");
    meta.className = "file-meta";
    meta.innerHTML = `<strong>${file.name}</strong><span>${formatBytes(file.size)}</span>`;

    const actions = document.createElement("div");
    actions.className = "file-actions";

    const state = document.createElement("div");
    state.className = "file-state";
    state.textContent = "Hazır";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "file-remove";
    removeButton.textContent = "Sil";
    removeButton.addEventListener("click", () => {
      selectedFiles.splice(index, 1);
      renderFileList();

      if (selectedFiles.length) {
        updateStatus(
          `${selectedFiles.length} dosya seçildi`,
          "Yüklemeyi başlattığınızda seçilen dosyalar doğrudan albüme kaydedilecek."
        );
      } else {
        updateStatus(
          "Yüklemeye hazır",
          "Seçtiğiniz dosyalar doğrudan site içindeki albüme kaydedilir."
        );
      }
    });

    actions.append(state, removeButton);

    row.append(createPreviewElement(file), meta, actions);
    fileList.appendChild(row);
  });
};

const updateStatus = (title, message) => {
  statusTitle.textContent = title;
  statusText.textContent = message;
};

const renderGallery = () => {
  if (!galleryGrid) {
    return;
  }

  galleryGrid.innerHTML = "";

  if (!galleryItems.length) {
    galleryGrid.innerHTML = "";
    return;
  }

  galleryItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "gallery-item";

    const media =
      item.type?.startsWith("video/")
        ? (() => {
            const video = document.createElement("video");
            video.src = item.url;
            video.controls = true;
            video.playsInline = true;
            return video;
          })()
        : (() => {
            const image = document.createElement("img");
            image.src = item.url;
            image.alt = item.name || `${albumConfig.albumName} hatırası`;
            image.loading = "lazy";
            return image;
          })();

    const meta = document.createElement("div");
    meta.className = "gallery-item__meta";
    meta.innerHTML = `
      <strong>${item.guest || "Bir misafir paylaştı"}</strong>
      <span>${item.note || `${albumConfig.albumName} albümüne eklenen bir anı.`}</span>
    `;

    card.append(media, meta);
    galleryGrid.appendChild(card);
  });
};

const normalizeGalleryItems = (items = []) =>
  items
    .filter((item) => item.url)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

const mergeGalleryItems = (...groups) => {
  const allItems = groups.flat();
  const seen = new Set();

  return normalizeGalleryItems(
    allItems.filter((item) => {
      const key = item.id || item.url;
      if (!key || seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
  );
};

const fetchGalleryList = async () => {
  const endpoint = `/api/gallery?album=${encodeURIComponent(albumConfig.folder)}`;
  const response = await fetch(endpoint);

  if (!response.ok) {
    throw new Error("Galeri listesi alınamadı.");
  }

  const payload = await response.json();
  return payload.items || [];
};

const loadGallery = async () => {
  if (!galleryGrid || !galleryStatus) {
    return;
  }

  try {
    galleryItems = mergeGalleryItems(await fetchGalleryList());

    galleryStatus.textContent = "";
    renderGallery();
  } catch (error) {
    galleryStatus.textContent = "";
    renderGallery();
  }
};

const mergeSelectedFiles = (incomingFiles) => {
  const newFiles = Array.from(incomingFiles || []);
  const seen = new Set(
    selectedFiles.map((file) => `${file.name}-${file.size}-${file.lastModified}`)
  );

  newFiles.forEach((file) => {
    const key = `${file.name}-${file.size}-${file.lastModified}`;
    if (!seen.has(key)) {
      selectedFiles.push(file);
      seen.add(key);
    }
  });

  renderFileList();

  if (selectedFiles.length) {
    updateStatus(
      `${selectedFiles.length} dosya seçildi`,
      "Yeni dosyalar ekleyebilir veya istemediklerinizi silebilirsiniz."
    );
  } else {
    updateStatus(
      "Yüklemeye hazır",
      "Seçtiğiniz dosyalar doğrudan site içindeki albüme kaydedilir."
    );
  }
};

fileInput.addEventListener("change", (event) => {
  mergeSelectedFiles(event.target.files);
  fileInput.value = "";
});

["dragenter", "dragover"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-dragging");
  });
});

dropzone.addEventListener("drop", (event) => {
  const files = event.dataTransfer?.files;
  if (files?.length) {
    mergeSelectedFiles(files);
  }
});

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`${file.name} okunamadı.`));
    reader.readAsDataURL(file);
  });

const uploadFiles = async (files, guestName, guestNote) => {
  const payload = {
    album: albumConfig.folder,
    guestName,
    guestNote,
    files: await Promise.all(
      files.map(async (file) => ({
        name: file.name,
        type: file.type,
        dataUrl: await fileToDataUrl(file),
      }))
    ),
  };

  const response = await fetch("/api/upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error("Yükleme başarısız oldu.");
  }

  const result = await response.json();
  return result.items || [];
};

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const guestName = document.getElementById("guest-name").value.trim();
  const guestNote = document.getElementById("guest-note").value.trim();

  if (!selectedFiles.length) {
    updateStatus("Dosya seçilmedi", "Devam etmeden önce en az bir fotoğraf veya video seçin.");
    return;
  }

  submitButton.disabled = true;
  updateStatus("Yükleniyor", "Dosyalarınız kaydediliyor. Büyük videolarda bu işlem biraz sürebilir.");

  try {
    const uploadedItems = await uploadFiles(selectedFiles, guestName, guestNote);

    galleryItems = mergeGalleryItems(uploadedItems, galleryItems);
    renderGallery();
    if (galleryStatus) {
      galleryStatus.textContent = "Yeni yüklenen içerikler galeriye eklendi.";
    }

    uploadForm.reset();
    selectedFiles = [];
    renderFileList();
    updateStatus(
      "Yükleme tamamlandı",
      "Harika. Anılarınız albüme kaydedildi. Dilerseniz yeni dosyalar da ekleyebilirsiniz."
    );
  } catch (error) {
    updateStatus("Bir sorun oluştu", error.message);
  } finally {
    submitButton.disabled = false;
  }
});

loadGallery();
