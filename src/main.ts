function customizeYouTube(): void{
  const header = document.querySelector('#masthead');

  if (header){
    header.classList.add("future-head");
  }
}

// Since YouTube dynamically changes pages we have to use this
const observer = new MutationObserver(() =>{
  customizeYouTube();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

// Call
customizeYouTube();