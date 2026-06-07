/*
=========================================
TELEGRAM PORTFOLIO CMS
=========================================

Paste your Telegram Bot Token below.

Example:
123456789:AAExxxxxxxxxxxxxxxxxxxxxxxxxxx

=========================================
*/

const BOT_TOKEN = "8898471636:AAHd-XbWeEOQYYI2p1fZxj24eNeeUPT31bg";
const STORAGE_KEY_IMAGES = "telegramPortfolioImages";
const STORAGE_KEY_OFFSET = "telegramPortfolioLastUpdateId";

const gallery = document.getElementById("gallery");
const loginBtn = document.getElementById("loginBtn");
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.querySelector(".nav-links");
const loginNote = document.getElementById("loginNote");

const ADMIN_PASSWORD = "poster123";
let currentImages = [];

const fallbackImages = [
    {
        url: "https://placehold.co/600x400/111111/ffffff?text=Portfolio+Image+1",
        title: "Demo Poster 1"
    },
    {
        url: "https://placehold.co/600x400/1f1f1f/ffffff?text=Portfolio+Image+2",
        title: "Demo Poster 2"
    },
    {
        url: "https://placehold.co/600x400/282828/ffffff?text=Portfolio+Image+3",
        title: "Demo Poster 3"
    }
];

function isTelegramConfigured() {
    return BOT_TOKEN && BOT_TOKEN !== "PASTE_YOUR_BOT_TOKEN_HERE";
}

function loadStoredImages() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY_IMAGES);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.warn("Failed to load stored images", error);
        return [];
    }
}

function saveStoredImages(images) {
    try {
        localStorage.setItem(STORAGE_KEY_IMAGES, JSON.stringify(images));
    } catch (error) {
        console.warn("Failed to save stored images", error);
    }
}

function loadLastUpdateId() {
    try {
        return Number(localStorage.getItem(STORAGE_KEY_OFFSET)) || 0;
    } catch (error) {
        return 0;
    }
}

function saveLastUpdateId(updateId) {
    try {
        localStorage.setItem(STORAGE_KEY_OFFSET, String(updateId));
    } catch (error) {
        console.warn("Failed to save update offset", error);
    }
}

function normalizeText(text) {
    return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function handleDeleteCommand(text, storedMap) {
    if (!text) return false;

    const normalized = text.trim();
    const match = normalized.match(/^\/(delete|remove)(?:@\S+)?\s+(.+)$/i);
    if (!match) return false;

    let target = match[2].trim();
    target = target.replace(/^title[:=]\s*/i, "");
    const normalizedTarget = normalizeText(target);

    if (/^\d+$/.test(target)) {
        const deleted = storedMap.delete(String(target));
        if (!deleted) {
            console.info(`Delete command received: no poster with ID ${target}`);
        }
        return deleted;
    }

    for (const [id, item] of storedMap.entries()) {
        const title = item.title ? normalizeText(item.title) : "";
        if (title === normalizedTarget || title.includes(normalizedTarget)) {
            return storedMap.delete(id);
        }
    }

    console.info(`Delete command received: no poster matched '${target}'`);
    return false;
}

if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
        const headerEl = document.querySelector('.header');
        if (headerEl) {
            const rect = headerEl.getBoundingClientRect();
            navLinks.style.top = `${rect.bottom}px`;
            const avail = window.innerHeight - rect.bottom;
            navLinks.style.maxHeight = avail + 'px';
            navLinks.style.overflowY = 'auto';
        }

        const opening = !navLinks.classList.contains('active');
        navLinks.classList.toggle("active");
        // prevent background scroll when menu open
        document.body.style.overflow = opening ? 'hidden' : '';
        if (!opening) {
            // cleared when closing
            navLinks.style.maxHeight = '';
            navLinks.style.overflowY = '';
            navLinks.style.top = '';
        }
    });

    // close menu when a navigation link is tapped
    navLinks.addEventListener('click', (e) => {
        const anchor = e.target.closest('a');
        if (!anchor) return;
        navLinks.classList.remove('active');
        document.body.style.overflow = '';
        navLinks.style.maxHeight = '';
        navLinks.style.overflowY = '';
        navLinks.style.top = '';
    });

    // close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('active')) {
            navLinks.classList.remove('active');
            document.body.style.overflow = '';
            navLinks.style.maxHeight = '';
            navLinks.style.overflowY = '';
            navLinks.style.top = '';
        }
    });
}

function isLoggedIn() {
    return sessionStorage.getItem("posterLoggedIn") === "true";
}

function setLoggedIn(value) {
    sessionStorage.setItem("posterLoggedIn", value ? "true" : "false");
    updateLoginUi();
}

function updateLoginUi() {
    if (!loginBtn) return;
    const loggedIn = isLoggedIn();
    loginBtn.textContent = loggedIn ? "Logout" : "Login";
    if (loginNote) {
        loginNote.textContent = loggedIn
            ? "You are logged in and can delete posters."
            : "Log in to delete posters from the gallery.";
    }
}

if (loginBtn) {
    loginBtn.addEventListener("click", () => {
        if (isLoggedIn()) {
            setLoggedIn(false);
            renderGallery(currentImages);
            return;
        }

        const password = prompt("Enter admin password to log in:");
        if (password === ADMIN_PASSWORD) {
            setLoggedIn(true);
            renderGallery(currentImages);
        } else {
            alert("Incorrect password.");
        }
    });
}

function deletePosterById(messageId) {
    const storedItems = loadStoredImages();
    const remainingItems = storedItems.filter(
        item => String(item.message_id) !== String(messageId)
    );
    saveStoredImages(remainingItems);
    renderGallery(remainingItems);
}

gallery.addEventListener("click", event => {
    const button = event.target.closest(".poster-delete-btn");
    if (!button) return;
    const messageId = button.dataset.messageId;
    if (messageId) {
        deletePosterById(messageId);
    }
});

/*
=========================================
Get Telegram File URL
=========================================
*/

async function getTelegramFileURL(fileId) {
    try {
        // Use CORS proxy for Netlify compatibility
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(
            `https://api.telegram.org/bot${BOT_TOKEN}/getFile?file_id=${fileId}`
        )}`;

        const response = await fetch(proxyUrl);
        const data = await response.json();
        
        if (!data.contents) return null;
        
        const telegramData = JSON.parse(data.contents);
        if (!telegramData.ok) return null;

        const filePath = telegramData.result.file_path;
        return `https://api.telegram.org/file/bot${BOT_TOKEN}/${filePath}`;

    } catch (error) {
        console.error("File URL Error:", error);
        return null;
    }
}

/*
=========================================
Load Images From Telegram
=========================================
*/

async function loadPortfolioImages() {

    try {

        gallery.innerHTML = `
            <div class="loading-card">
                Loading Telegram Images...
            </div>
        `;

        if (!isTelegramConfigured()) {
            gallery.innerHTML = `
                <div class="loading-card">
                    Telegram bot token not configured. Showing demo images.
                </div>
            `;

            renderGallery(fallbackImages);
            return;
        }

        const lastOffset = loadLastUpdateId() || 0;
        
        // Use CORS proxy for Netlify compatibility
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(
            `https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${lastOffset + 1}`
        )}`;
        
        const response = await fetch(proxyUrl);
        const proxyData = await response.json();
        
        if (!proxyData.contents) {
            throw new Error("CORS proxy error");
        }
        
        const data = JSON.parse(proxyData.contents);

        if (!data.ok) {
            throw new Error("Telegram API Error");
        }

        const updates = data.result;
        const storedItems = loadStoredImages();
        const storedMap = new Map(storedItems.map(item => [String(item.message_id), item]));
        let maxUpdateId = lastOffset;

        for (const update of updates) {
            if (update.update_id > maxUpdateId) {
                maxUpdateId = update.update_id;
            }

            const message = update.message || update.edited_message;
            if (!message) continue;

            if (message.text && handleDeleteCommand(message.text, storedMap)) {
                continue;
            }

            let fileId = null;

            if (message.photo) {
                const photos = message.photo;
                const highestResolutionPhoto = photos[photos.length - 1];
                fileId = highestResolutionPhoto.file_id;
            } else if (
                message.document &&
                message.document.mime_type &&
                message.document.mime_type.startsWith("image/")
            ) {
                fileId = message.document.file_id;
            }

            if (!fileId) continue;

            const imageUrl = await getTelegramFileURL(fileId);

            if (imageUrl) {
                storedMap.set(String(message.message_id), {
                    message_id: message.message_id,
                    url: imageUrl,
                    title: message.caption || `Project ${message.message_id}`
                });
            }
        }

        const imageItems = Array.from(storedMap.values());
        saveStoredImages(imageItems);
        saveLastUpdateId(maxUpdateId);

        if (imageItems.length > 0) {
            renderGallery(imageItems);
        } else {
            gallery.innerHTML = `
                <div class="loading-card">
                    No images found in Telegram Bot.
                </div>
            `;
        }

    } catch (error) {

        console.error(error);

        const existingImages = loadStoredImages();

        if (existingImages.length > 0) {
            gallery.innerHTML = `
                <div class="loading-card">
                    Failed to load Telegram updates. Showing saved posters.
                </div>
            `;
            renderGallery(existingImages);
        } else {
            gallery.innerHTML = `
                <div class="loading-card">
                    Failed to load images.
                    Showing demo images instead.
                </div>
            `;
            renderGallery(fallbackImages);
        }
    }
}

/*
=========================================
Render Gallery
=========================================
*/

function renderGallery(images) {

    gallery.innerHTML = "";

    if (images.length === 0) {

        gallery.innerHTML = `
            <div class="loading-card">
                No images found in Telegram Bot.
            </div>
        `;

        return;
    }

    images.reverse();

    images.forEach((item, index) => {

        const card = document.createElement("div");

        card.className = "portfolio-card";

        const title = item.title || `Project ${index + 1}`;
        const deleteButton = isLoggedIn() && item.message_id ? `<button type="button" class="poster-delete-btn" data-message-id="${item.message_id}">Delete</button>` : "";

        card.innerHTML = `
            <img src="${item.url}" alt="${title}">

            <div class="overlay">
                <h3>${title}</h3>
                ${deleteButton}
            </div>
        `;

        gallery.appendChild(card);
    });
}

/*
=========================================
Auto Refresh Every 30 Seconds
=========================================
*/

loadPortfolioImages();

setInterval(() => {
    loadPortfolioImages();
}, 30000);