function injectButton(){
  if (document.getElementById("custom-bg-button")) return;

  // We want to match with youtube's css classes so we will use ytd.
  const uploadButton = document.querySelector(
    "ytd-masthead #buttons ytd-button-render#create-button, " +
    "ytd-masthead #buttons ytd-topbar-menu-render#create-button, " +
    "ytd-masthead #buttons #create-button"
  );
  const container = document.querySelector(
    "ytd-masthead #buttons"
  );

  if (!container) return;

  const button = document.createElement("button");

  button.id = "custom-bg-button";
  button.textContent = "Custom Background";
  button.addEventListener("click", openModal);

  if (uploadButton){
    uploadButton.before(button)
  } else {
    container.prepend(button)
  }
}

// == MODAL == \\
function openModal(){
  if (document.getElementById("custom-bg-modal")) return;

  const modal = document.createElement("div");
  modal.id = "custom-bg-modal";
  
  modal.innerHTML = `
  <div class="custom-bg-content">
    <h2>Custom Background</h2>
    <p>Personalize your YouTube experience.</p>

    <label>Image URL</label>

    <input type="url" id="custom-bg-url" placeholder="Enter an image URL"/>

    <label>Or upload an image</label>

    <input type="file" id="custom-bg-file" accept="image/png,image/jpeg,image/webp"/>
    <p id="custom-bg-error"></p>

    <div class="custom-bg-actions">
      <button id="custom-bg-reset">Reset</button>
      <button id="custom-bg-close">Cancel</button>
      <button id="custom-bg-apply">Apply</button>
    </div>
  </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("custom-bg-close").onclick = () => {
    modal.remove();
  };
  document.getElementById("custom-bg-apply").onclick = async () => {
    const url = document.getElementById("custom-bg-url").value.trim();
    const file = document.getElementById("custom-bg-file").files[0];
    const error = document.getElementById("custom-bg-error");

    try{
      let background;

      if (file){
        if(file.size >= 5 * 1024 * 1024){
          throw new Error("Image must be under 5 MB.")
        }
        background = await readImage(file)
      } else if (url){
        const parsed = new URL(url);

        if (parsed.protocol !== "https:"){
          throw new Error("HTTPS image URL's are only valid.")
        }
        background = parsed.href;
      } else {
        throw new Error("Please select an image.");
      }

      await validateImage(background);
      await setBackground(background);

      modal.remove();
    } catch (err) {
      error.textContent = err.message;
    }
  };

  document.getElementById("custom-bg-reset").onclick = async () => {
    await chrome.storage.local.remove("background");

    document.documentElement.classList.remove("custom-bg-active");
    document.documentElement.style.removeProperty("--custom-bg-image");

    modal.remove();
  };
}

function readImage(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read image."));

    reader.readAsDataURL(file);
  });
}

function validateImage(source){
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = resolve;

    image.onerror = () => {
      reject(new Error("Unable to load image."));
    };

    image.src = source;
  });
}

async function setBackground(image){
  await chrome.storage.local.set({
    background: image
  });
  applyBackground(image);
}

function applyBackground(image){
  document.documentElement.style.setProperty(
    "--custom-bg-image",
    `url(${JSON.stringify(image)})`
  );
  document.documentElement.classList.add("custom-bg-active");
}

async function loadBackground(){
  const result = await chrome.storage.local.get("background");

  if (result.background){
    applyBackground(result.background);
  }
}

injectButton();
loadBackground();

let buttonInjectionScheduled = false;

function scheduleButtonInjection(){
  if (buttonInjectionScheduled) return;

  buttonInjectionScheduled = true;
  requestAnimationFrame(() => {
    buttonInjectionScheduled = false;
    injectButton();
  });
}

function isExtensionElement(node){
  return node.nodeType === Node.ELEMENT_NODE &&
    (node.id === "custom-bg-button" || node.id === "custom-bg-modal");
}

function isMastheadElement(node){
  return node.nodeType === Node.ELEMENT_NODE &&
    (node.matches("ytd-masthead, ytd-masthead #buttons") ||
      node.querySelector("ytd-masthead, ytd-masthead #buttons"));
}

const observer = new MutationObserver((records) => {
  const mastheadChanged = records.some((record) => {
    const changedNodes = [...record.addedNodes, ...record.removedNodes];

    // Ignore the extension's own DOM updates to avoid observer feedback.
    if (changedNodes.length && changedNodes.every(isExtensionElement)) return false;

    const target = record.target.nodeType === Node.ELEMENT_NODE
      ? record.target
      : record.target.parentElement;

    return Boolean(target?.closest("ytd-masthead #buttons")) ||
      changedNodes.some((node) => !isExtensionElement(node) && isMastheadElement(node));
  });

  if (mastheadChanged) scheduleButtonInjection();
});

observer.observe(document.body, { childList: true, subtree: true });

document.addEventListener("yt-nav-finish", scheduleButtonInjection);

// This part is important because this will sync the background across YouTube's tabs
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.background) return;

  const image = changes.background.newValue;

  if (image){
    applyBackground(image);
  } else {
    document.documentElement.classList.remove("custom-bg-active");
    document.documentElement.style.removeProperty("--custom-bg-image");
  }
});

// MESSAGE LOG \\

function extensionMessage() {
  console.log(
    "%cYouTube Background",
    [
      "font-size: 72px",
      "font-weight: 700",
      "color: #eb2c26",
      "text-shadow: -2px -3px 0 #e65550, 3px -3px 0 #e65550, -3px 3px 0 #4c1d95, 3px 3px 0 #e65550",
      "display: block",
      "padding: 12px 0",
    ].join(";")
  );
  console.log(
      "%cYouTube Background is a YouTube extension that allows you to set any image as your background here on YouTube.",
      "font-size: 16px; font-family: monospace;"
  );
  console.log(
      "%cThis was made by a solo developer over at Minehigh Studios. Make sure to check out more of our work ↪ https://minehigh.com/",
    "font-size: 16px; font-family: monospace;"
  );
}

extensionMessage();