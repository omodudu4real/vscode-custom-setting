const styled = new WeakSet();
const frameListeners = new WeakSet();
const patched = new WeakSet();

const sheets = new WeakMap();
const sheetsByWindow = new WeakMap();

// Must live at document level: @property is ignored inside shadow roots
const docCss = /* css */ `
  @property --angle {
    syntax: '<angle>';
    initial-value: 0deg;
    inherits: false;
  }
`;

// Injected into every Shadow Root
const css = /* css */ `
  @keyframes animatedBorder {
    to {
      --angle: 360deg;
    }
  }

  gl-search-box::part(search),
  .filter-input,
  :host([variant='embedded']) .metadata-bar,
  .textarea,
  :host([focused]:not([aria-selected='true'])),
  .commit-btn-wrapper {
    box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border: 2px solid var(--primary) !important;
    border-radius: 0px 16px !important;
  }

  .control {
    box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border: 2px solid var(--primary) !important;
    border-radius: 0px 8px !important;
  }

  .input-container {
    border-radius: 0px 16px !important;
  }

  .associate-issue-action,
  span.mode-toggle__text,
  .monaco-pane-view .pane > .pane-header .description, .pro-strip__desc, .pro-strip__tab {
    color: var(--primary) !important;
    opacity: 0.6 !important;
  }

  /* icons */
  code-icon,
  code-icon::before,
  .added,
  span.stash-label, gl-button {
    color: var(--primary) !important;
  }

  div#popover.popover__body.scrollable {
    box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border: 2px solid var(--primary) !important;
    border-radius: 0px 20px !important;
    padding: 3px !important;
  }

  span.lead-image-body code-icon[icon='history'] em, .heading,
  strong {
    color: var(--primary) !important;
  }

  :host([icon]) .label,
  .mode-chip__label,
  .action-button__text,
  .feature__title {
    color: var(--primary) !important;
  }

  .strip {
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
  }

  .strip__chip {
    color: var(--primary) !important;
    border: 1px solid var(--primary) !important;
  }

  gl-commit-graph .gl-graph__avatar--initials,
  gl-commit-graph .gl-graph__date {
    color: var(--inverse_primary) !important;
  }

  .minimap-toggle-icon {
    margin-bottom: 2px !important;
  }

  .strip__cta, .learn-more {
    color: var(--inverse_primary) !important;
  }

  .strip__free,
  .feature__lede,
  section[slot='feature'] > p {
    font-family: var(--tagFont) !important;
    color: var(--inverse_primary) !important;
  }

  p.body{
     font-family: var(--tagFont) !important;
    color: var(--primary) !important;
  }

  .graph-details-header__branch-row,
  .graph-details-header__issues {
    font-family: var(--tagFont) !important;
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.41) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    padding: 2px !important;
  }

  .pro-strip__title{
    color: var(--primary) !important;
  }

  span.lead-image-body code,
  span.lead-image-body span,
  .strip__chip {
    font-family: var(--tagFont) !important;
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border-radius: 6px !important;
    padding: 2px !important;
  }

  :host([compact]) .item.overview,
  .file-tree-pane__title,
  span.date {
    color: var(--primary) !important;
    opacity: 0.71 !important;
  }

  span.badge{
        font-family: var(--tagFont) !important;
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    color: var(--inverse_primary) !important;
  }

  div.pro-strip{
        box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    padding: 10px !important;
  }

  .label--uncommitted,
  span.name,
  .checkbox-header__title {
    color: var(--primary) !important;
    opacity: 0.82 !important;
  }

  span.name,
  span.date,
  .checkbox-header__title {
    font-family: var(--tagFont) !important;
  }

  .file-tree-pane__title,
  .label--uncommitted {
    font-family: var(--tagFont) !important;
  }

  .graph-details-header__wip-title-text,
  .section__heading-labe {
    color: var(--primary) !important;
    opacity: 0.78 !important;
  }

  .section__heading-labe {
    font-family: var(--tagFont) !important;
  }

  .pill--outlined {
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.41) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border-radius: 0px 6px !important;
  }

  .details-header__modes {
    font-family: var(--tagFont) !important;
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.41) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border-radius: 0px 6px !important;
    padding: 2px !important;
    border: 1px solid var(--primary) !important;
  }

  gl-tree-item {
    color: var(--primary) !important;
  }

  :host([appearance='filled']) .badge {
    font-family: var(--tagFont) !important;
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border-radius: 0px 6px !important;
  }

  dialog,  .pro-strip__slide-in,  .pro-strip{
        border-radius: 0px 8px !important;
  } {
    font-family: var(--tagFont) !important;
    box-shadow: 0px 8px 28px rgba(0, 0, 0, 0.45) !important;
    background-image: linear-gradient(#3c3c50 0%, #2a2b38 100%) !important;
    border-radius: 0px 16px !important;
        padding: 2px !important;
  }

   .pro-strip__slide-in{
    margin-bottom: 3px !important;
   }

  p img,
  .feature__feature-icon, svg[alt='GitLens'], .pro-strip__slide-in {
    border: var(--bw, 4px) solid transparent !important;
    box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.45) !important;
    background:
      linear-gradient(#3c3c50 0%, #2a2b38 100%) padding-box,
      conic-gradient(from var(--angle), transparent 75%, var(--primary))
        border-box,
      conic-gradient(
          from calc(var(--angle) + 180deg),
          transparent 75%,
          var(--inverse_primary)
        )
        border-box !important;
    animation: 15s animatedBorder linear infinite !important;
  }

  p img,
  .feature__feature-icon {
    border-radius: 0px 8px !important;
    --bw: 3px !important;
  }


  svg[alt='GitLens'], .pro-strip__slide-in{
    border-radius: 0px 12px !important;
    padding: 7px !important;
  }

  div.pro-strip__copy.pro-strip__slide-in{
    color: var(--primary) !important;
  }




`;

// Style a Shadow Root, then every Shadow Root already inside it
const injectAll = (root, sheet) => {
  if (root.host && !styled.has(root)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    styled.add(root);
  }

  for (const element of root.querySelectorAll('*')) {
    if (element.shadowRoot) {
      injectAll(element.shadowRoot, sheet);
    }
  }
};

// Style every Shadow Root created from now on (patched once per window)
const hookAttachShadow = win => {
  const prototype = win.Element.prototype;

  if (patched.has(prototype)) {
    return;
  }

  patched.add(prototype);

  const original = prototype.attachShadow;

  prototype.attachShadow = function (options) {
    const shadow = original.call(this, options);

    // Microtask: runs after Lit has set its own adoptedStyleSheets
    win.queueMicrotask(() => {
      // Look up the current sheet when the root is created
      const sheet = sheetsByWindow.get(win);

      if (sheet) {
        injectAll(shadow, sheet);
      }
    });

    return shadow;
  };
};

const watchFrame = frame => {
  const connectDocument = () => {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;

    if (!doc || !win) {
      return;
    }

    let sheet = sheets.get(doc);

    if (!sheet) {
      sheet = new win.CSSStyleSheet();
      sheet.replaceSync(css);
      sheets.set(doc, sheet);

      const docSheet = new win.CSSStyleSheet();
      docSheet.replaceSync(docCss);

      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, docSheet];
    }

    // Keep the current stylesheet associated with this iframe window
    sheetsByWindow.set(win, sheet);

    // Handle future Shadow Roots
    hookAttachShadow(win);

    // Handle existing Shadow Roots
    injectAll(doc, sheet);

    console.log('custom.js: Shadow Root styling initialized');
  };

  // Listen for iframe reloads only once
  if (!frameListeners.has(frame)) {
    frameListeners.add(frame);
    frame.addEventListener('load', connectDocument);
  }

  // Handle an already-loaded iframe
  connectDocument();
};

// Observe the outer document for the iframe becoming active
const rootObserver = new MutationObserver(() => {
  const frame = document.getElementById('active-frame');

  if (frame instanceof HTMLIFrameElement) {
    watchFrame(frame);
  }
});

rootObserver.observe(document, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['id']
});

// Handle an iframe that already exists
const existingFrame = document.getElementById('active-frame');

if (existingFrame instanceof HTMLIFrameElement) {
  watchFrame(existingFrame);
}
